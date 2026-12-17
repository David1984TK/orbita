//! Fondo de Protección: fondo de contingencia del protocolo, único y global.
//!
//! Cubre parcialmente una cuota incumplida cuando la garantía no alcanzó:
//! hasta el 70% del faltante y como máximo dos eventos por círculo. No es un
//! seguro y no debe describirse así.
//!
//! Cualquiera puede aportarle (comisión y rendimiento de garantías). **No
//! existe ninguna función para retirar el saldo**: ni Órbita ni el
//! administrador pueden sacarlo. Solo sale para cubrir incumplimientos, a
//! pedido de un contrato autorizado (el `circulo`).
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Env,
};

/// Porcentaje del faltante que cubre el fondo, en puntos base (7000 = 70%).
pub const COBERTURA_BPS: i128 = 7_000;
/// Eventos de cobertura permitidos por círculo.
pub const MAX_EVENTOS_POR_CIRCULO: u32 = 2;

const DIA_EN_LEDGERS: u32 = 17_280;
const TTL_UMBRAL: u32 = 30 * DIA_EN_LEDGERS;
const TTL_EXTENDER_A: u32 = 120 * DIA_EN_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NoAutorizado = 1,
    MontoInvalido = 2,
    LimiteDeEventos = 3,
    /// Ya hay un contrato autorizado: la autorización se da una sola vez.
    YaAutorizado = 4,
}

#[contracttype]
#[derive(Clone)]
enum Clave {
    Admin,
    /// Se marca al autorizar al primer contrato. Después nadie más entra.
    Sellado,
    Cubridor(Address),
    /// Saldo por token: el fondo puede guardar pesos (MXNe) y dólares (USDC).
    Saldo(Address),
    /// Eventos usados por (contrato que pidió, id del círculo).
    Eventos(Address, u32),
}

#[contractevent(topics = ["fondo", "aporte"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AporteAlFondo {
    #[topic]
    pub token: Address,
    pub de: Address,
    pub monto: i128,
}

#[contractevent(topics = ["fondo", "cobertura"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Cobertura {
    #[topic]
    pub circulo_id: u32,
    pub token: Address,
    pub faltante: i128,
    pub pagado: i128,
}

#[contract]
pub struct Fondo;

#[contractimpl]
impl Fondo {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&Clave::Admin, &admin);
    }

    /// Autoriza a un contrato (el `circulo`) a pedir coberturas. Solo se puede una vez:
    /// después ningún otro contrato puede entrar.
    pub fn autorizar_cubridor(env: Env, cubridor: Address) {
        let admin: Address = env.storage().instance().get(&Clave::Admin).unwrap();
        admin.require_auth();
        if env.storage().instance().has(&Clave::Sellado) {
            panic_with_error!(&env, Error::YaAutorizado);
        }
        env.storage().instance().set(&Clave::Sellado, &true);
        env.storage()
            .instance()
            .set(&Clave::Cubridor(cubridor), &true);
        extender_instancia(&env);
    }

    /// Cualquiera puede aportar al fondo.
    pub fn aportar(env: Env, de: Address, token: Address, monto: i128) {
        de.require_auth();
        if monto <= 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        token::Client::new(&env, &token).transfer(&de, env.current_contract_address(), &monto);
        let saldo = saldo_de(&env, &token) + monto;
        guardar_saldo(&env, &token, saldo);
        AporteAlFondo { token, de, monto }.publish(&env);
    }

    /// Cubre hasta el 70% de `faltante` con lo que haya en el fondo y lo envía
    /// a `destino`. Devuelve lo que pagó (puede ser menos si el fondo no
    /// alcanza, o 0 si está vacío).
    pub fn cubrir(
        env: Env,
        cubridor: Address,
        circulo_id: u32,
        token: Address,
        faltante: i128,
        destino: Address,
    ) -> i128 {
        cubridor.require_auth();
        if !env
            .storage()
            .instance()
            .has(&Clave::Cubridor(cubridor.clone()))
        {
            panic_with_error!(&env, Error::NoAutorizado);
        }
        if faltante <= 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        let clave_eventos = Clave::Eventos(cubridor, circulo_id);
        let eventos: u32 = env.storage().persistent().get(&clave_eventos).unwrap_or(0);
        if eventos >= MAX_EVENTOS_POR_CIRCULO {
            panic_with_error!(&env, Error::LimiteDeEventos);
        }

        let saldo = saldo_de(&env, &token);
        let pagado = (faltante * COBERTURA_BPS / 10_000).min(saldo);

        // Un intento con el fondo vacío no gasta uno de los dos eventos.
        if pagado > 0 {
            env.storage()
                .persistent()
                .set(&clave_eventos, &(eventos + 1));
            env.storage()
                .persistent()
                .extend_ttl(&clave_eventos, TTL_UMBRAL, TTL_EXTENDER_A);
            guardar_saldo(&env, &token, saldo - pagado);
            token::Client::new(&env, &token).transfer(
                &env.current_contract_address(),
                &destino,
                &pagado,
            );
        }
        Cobertura {
            circulo_id,
            token,
            faltante,
            pagado,
        }
        .publish(&env);
        pagado
    }

    pub fn saldo(env: Env, token: Address) -> i128 {
        saldo_de(&env, &token)
    }

    pub fn eventos(env: Env, cubridor: Address, circulo_id: u32) -> u32 {
        env.storage()
            .persistent()
            .get(&Clave::Eventos(cubridor, circulo_id))
            .unwrap_or(0)
    }
}

fn saldo_de(env: &Env, token: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&Clave::Saldo(token.clone()))
        .unwrap_or(0)
}

fn guardar_saldo(env: &Env, token: &Address, saldo: i128) {
    let clave = Clave::Saldo(token.clone());
    env.storage().persistent().set(&clave, &saldo);
    env.storage()
        .persistent()
        .extend_ttl(&clave, TTL_UMBRAL, TTL_EXTENDER_A);
    extender_instancia(env);
}

fn extender_instancia(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_UMBRAL, TTL_EXTENDER_A);
}

mod test;
