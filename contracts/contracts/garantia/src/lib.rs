//! Garantía: guarda el colateral de cada integrante y calcula cuánto hace
//! falta para que se cumpla la regla de riesgo del círculo:
//!
//! ```text
//! exposición neta = recibido − aportado − garantía
//! regla:           exposición neta ≤ límite(score)
//! ```
//!
//! El peor momento para el grupo es justo cuando alguien cobra su turno: ya
//! recibió el bote completo y todavía le faltan cuotas por aportar. Para la
//! posición `p` (contando desde 0) en un círculo de `n` integrantes, en ese
//! momento lleva `p + 1` cuotas aportadas y recibió `n` cuotas, así que:
//!
//! ```text
//! garantía requerida = max(0, (n − p − 1) × cuota − límite(score))
//! ```
//!
//! La garantía se devuelve íntegra al terminar el círculo. **Nunca se paga
//! rendimiento a quien la depositó.** (El rendimiento con Blend, que irá al
//! Fondo de Protección, es una etapa posterior.)
//!
//! Solo un contrato autorizado (el `circulo`) puede bloquear, ejecutar o
//! liberar garantías.
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Env,
};

const DIA_EN_LEDGERS: u32 = 17_280;
const TTL_UMBRAL: u32 = 30 * DIA_EN_LEDGERS;
const TTL_EXTENDER_A: u32 = 120 * DIA_EN_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NoAutorizado = 1,
    MontoInvalido = 2,
    TokenDistinto = 3,
    PosicionInvalida = 4,
    /// Ya hay un contrato autorizado: la autorización se da una sola vez.
    YaAutorizado = 5,
}

/// Lo que una persona tiene bloqueado en un círculo.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Deposito {
    pub token: Address,
    pub monto: i128,
}

#[contracttype]
#[derive(Clone)]
enum Clave {
    Admin,
    /// Se marca al autorizar al primer contrato. Después nadie más entra.
    Sellado,
    Operador(Address),
    /// (contrato operador, id del círculo, integrante)
    Deposito(Address, u32, Address),
}

#[contractevent(topics = ["garantia", "bloqueo"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GarantiaBloqueada {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub monto: i128,
}

#[contractevent(topics = ["garantia", "ejecucion"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GarantiaEjecutada {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub monto: i128,
}

#[contractevent(topics = ["garantia", "liberacion"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GarantiaLiberada {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub monto: i128,
}

/// Límite de exposición neta según el score, en puntos base de una cuota
/// (10 000 = una cuota). Niveles del plan de negocio.
pub fn limite_bps(score: u32) -> i128 {
    match score {
        0..=199 => 5_000,    // Nuevo: media cuota
        200..=499 => 20_000, // Básico: 2 cuotas
        500..=749 => 40_000, // Sólido: 4 cuotas
        _ => 70_000,         // Pleno: 7 cuotas
    }
}

#[contract]
pub struct Garantia;

#[contractimpl]
impl Garantia {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&Clave::Admin, &admin);
    }

    /// Autoriza a un contrato (el `circulo`) a operar garantías. Solo se puede una vez:
    /// después ningún otro contrato puede entrar.
    pub fn autorizar_operador(env: Env, operador: Address) {
        let admin: Address = env.storage().instance().get(&Clave::Admin).unwrap();
        admin.require_auth();
        if env.storage().instance().has(&Clave::Sellado) {
            panic_with_error!(&env, Error::YaAutorizado);
        }
        env.storage().instance().set(&Clave::Sellado, &true);
        env.storage()
            .instance()
            .set(&Clave::Operador(operador), &true);
        extender_instancia(&env);
    }

    /// Exposición neta máxima permitida para un score, en unidades del token.
    pub fn limite_exposicion(_env: Env, score: u32, cuota: i128) -> i128 {
        cuota * limite_bps(score) / 10_000
    }

    /// Garantía mínima para que alguien con `score` tome la `posicion`
    /// (desde 0) en un círculo de `integrantes`.
    pub fn garantia_requerida(
        env: Env,
        score: u32,
        cuota: i128,
        integrantes: u32,
        posicion: u32,
    ) -> i128 {
        if posicion >= integrantes || cuota <= 0 {
            panic_with_error!(&env, Error::PosicionInvalida);
        }
        let cuotas_pendientes = (integrantes - posicion - 1) as i128;
        let exposicion = cuotas_pendientes * cuota;
        let limite = cuota * limite_bps(score) / 10_000;
        (exposicion - limite).max(0)
    }

    /// Exposición neta en un momento dado.
    pub fn exposicion_neta(_env: Env, recibido: i128, aportado: i128, garantia: i128) -> i128 {
        recibido - aportado - garantia
    }

    /// Mueve `monto` del integrante a este contrato y lo deja bloqueado para
    /// el círculo. El integrante firma.
    pub fn bloquear(
        env: Env,
        operador: Address,
        circulo_id: u32,
        integrante: Address,
        token: Address,
        monto: i128,
    ) {
        exigir_operador(&env, &operador);
        integrante.require_auth();
        if monto <= 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        let clave = Clave::Deposito(operador, circulo_id, integrante.clone());
        let mut deposito: Deposito = env.storage().persistent().get(&clave).unwrap_or(Deposito {
            token: token.clone(),
            monto: 0,
        });
        if deposito.token != token {
            panic_with_error!(&env, Error::TokenDistinto);
        }
        token::Client::new(&env, &token).transfer(
            &integrante,
            env.current_contract_address(),
            &monto,
        );
        deposito.monto += monto;
        guardar(&env, &clave, &deposito);
        GarantiaBloqueada {
            circulo_id,
            integrante,
            monto,
        }
        .publish(&env);
    }

    /// Toma hasta `maximo` de la garantía para cubrir una cuota incumplida y
    /// lo envía a `destino`. Devuelve lo que tomó.
    pub fn ejecutar(
        env: Env,
        operador: Address,
        circulo_id: u32,
        integrante: Address,
        maximo: i128,
        destino: Address,
    ) -> i128 {
        exigir_operador(&env, &operador);
        if maximo <= 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        let clave = Clave::Deposito(operador, circulo_id, integrante.clone());
        let Some(mut deposito) = env.storage().persistent().get::<_, Deposito>(&clave) else {
            return 0;
        };
        let tomado = deposito.monto.min(maximo);
        if tomado == 0 {
            return 0;
        }
        deposito.monto -= tomado;
        guardar(&env, &clave, &deposito);
        token::Client::new(&env, &deposito.token).transfer(
            &env.current_contract_address(),
            &destino,
            &tomado,
        );
        GarantiaEjecutada {
            circulo_id,
            integrante,
            monto: tomado,
        }
        .publish(&env);
        tomado
    }

    /// Devuelve íntegro lo que quede bloqueado al integrante. Devuelve el
    /// monto liberado.
    pub fn liberar(env: Env, operador: Address, circulo_id: u32, integrante: Address) -> i128 {
        exigir_operador(&env, &operador);
        let clave = Clave::Deposito(operador, circulo_id, integrante.clone());
        let Some(deposito) = env.storage().persistent().get::<_, Deposito>(&clave) else {
            return 0;
        };
        env.storage().persistent().remove(&clave);
        if deposito.monto > 0 {
            token::Client::new(&env, &deposito.token).transfer(
                &env.current_contract_address(),
                &integrante,
                &deposito.monto,
            );
        }
        GarantiaLiberada {
            circulo_id,
            integrante,
            monto: deposito.monto,
        }
        .publish(&env);
        deposito.monto
    }

    pub fn deposito(env: Env, operador: Address, circulo_id: u32, integrante: Address) -> i128 {
        env.storage()
            .persistent()
            .get::<_, Deposito>(&Clave::Deposito(operador, circulo_id, integrante))
            .map(|d| d.monto)
            .unwrap_or(0)
    }
}

fn exigir_operador(env: &Env, operador: &Address) {
    operador.require_auth();
    if !env
        .storage()
        .instance()
        .has(&Clave::Operador(operador.clone()))
    {
        panic_with_error!(env, Error::NoAutorizado);
    }
}

fn guardar(env: &Env, clave: &Clave, deposito: &Deposito) {
    env.storage().persistent().set(clave, deposito);
    env.storage()
        .persistent()
        .extend_ttl(clave, TTL_UMBRAL, TTL_EXTENDER_A);
    extender_instancia(env);
}

fn extender_instancia(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_UMBRAL, TTL_EXTENDER_A);
}

mod test;
