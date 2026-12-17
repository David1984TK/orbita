//! Reputación: score on-chain que pertenece a una dirección y no se puede
//! transferir, reiniciar ni borrar.
//!
//! Solo escriben los contratos autorizados (el contrato `circulo`). El
//! administrador únicamente decide quién escribe; no puede tocar scores.
//!
//! Escala de 0 a 1000. Los niveles salen del plan de negocio:
//!
//! | Nivel  | Score    |
//! |--------|----------|
//! | Nuevo  | 0–199    |
//! | Básico | 200–499  |
//! | Sólido | 500–749  |
//! | Pleno  | 750–1000 |
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, Address,
    Env,
};

/// Score máximo.
pub const SCORE_MAXIMO: u32 = 1000;
/// Puntos por un aporte a tiempo (hasta el día 3 después del vencimiento).
pub const PUNTOS_APORTE_A_TIEMPO: u32 = 10;
/// Puntos por terminar un círculo completo.
pub const PUNTOS_CIRCULO_COMPLETADO: u32 = 50;
/// Puntos que se pierden por cada incumplimiento.
pub const PENALIZACION_INCUMPLIMIENTO: u32 = 150;

const DIA_EN_LEDGERS: u32 = 17_280;
const TTL_UMBRAL: u32 = 30 * DIA_EN_LEDGERS;
const TTL_EXTENDER_A: u32 = 120 * DIA_EN_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NoAutorizado = 1,
    MontoInvalido = 2,
    DeudaInsuficiente = 3,
    /// Ya hay un contrato autorizado: la autorización se da una sola vez.
    YaAutorizado = 4,
}

/// Historial de una dirección. El score se deriva de estos eventos y se guarda
/// junto a ellos.
#[contracttype]
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Historial {
    pub score: u32,
    pub aportes_a_tiempo: u32,
    pub aportes_tarde: u32,
    pub incumplimientos: u32,
    pub circulos_completados: u32,
    /// Lo que la dirección debe a la red, en la unidad mínima del token.
    pub deuda: i128,
}

#[contracttype]
#[derive(Clone)]
enum Clave {
    Admin,
    /// Se marca al autorizar al primer contrato. Después nadie más entra.
    Sellado,
    Escritor(Address),
    Historial(Address),
}

#[contractevent(topics = ["reputacion", "cambio"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CambioDeScore {
    #[topic]
    pub integrante: Address,
    pub score: u32,
    pub deuda: i128,
}

#[contract]
pub struct Reputacion;

#[contractimpl]
impl Reputacion {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&Clave::Admin, &admin);
    }

    /// Autoriza a un contrato (el `circulo`) a registrar eventos. Solo se puede una vez:
    /// después ningún otro contrato puede entrar.
    pub fn autorizar_escritor(env: Env, escritor: Address) {
        admin(&env).require_auth();
        if env.storage().instance().has(&Clave::Sellado) {
            panic_with_error!(&env, Error::YaAutorizado);
        }
        env.storage().instance().set(&Clave::Sellado, &true);
        env.storage()
            .instance()
            .set(&Clave::Escritor(escritor), &true);
        extender_instancia(&env);
    }

    pub fn registrar_aporte(env: Env, escritor: Address, integrante: Address, a_tiempo: bool) {
        exigir_escritor(&env, &escritor);
        let mut h = leer(&env, &integrante);
        if a_tiempo {
            h.aportes_a_tiempo += 1;
            h.score = (h.score + PUNTOS_APORTE_A_TIEMPO).min(SCORE_MAXIMO);
        } else {
            // Días 4 a 7: el score se congela. No suma ni resta.
            h.aportes_tarde += 1;
        }
        guardar(&env, &integrante, &h);
    }

    pub fn registrar_circulo_completado(env: Env, escritor: Address, integrante: Address) {
        exigir_escritor(&env, &escritor);
        let mut h = leer(&env, &integrante);
        h.circulos_completados += 1;
        h.score = (h.score + PUNTOS_CIRCULO_COMPLETADO).min(SCORE_MAXIMO);
        guardar(&env, &integrante, &h);
    }

    /// Registra un incumplimiento y la deuda que deja (puede ser 0 si la
    /// garantía alcanzó).
    pub fn registrar_incumplimiento(env: Env, escritor: Address, integrante: Address, deuda: i128) {
        exigir_escritor(&env, &escritor);
        if deuda < 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        let mut h = leer(&env, &integrante);
        h.incumplimientos += 1;
        h.deuda += deuda;
        h.score = h.score.saturating_sub(PENALIZACION_INCUMPLIMIENTO);
        guardar(&env, &integrante, &h);
    }

    /// Descuenta deuda pagada.
    pub fn saldar_deuda(env: Env, escritor: Address, integrante: Address, monto: i128) {
        exigir_escritor(&env, &escritor);
        if monto <= 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        let mut h = leer(&env, &integrante);
        if monto > h.deuda {
            panic_with_error!(&env, Error::DeudaInsuficiente);
        }
        h.deuda -= monto;
        guardar(&env, &integrante, &h);
    }

    pub fn score(env: Env, integrante: Address) -> u32 {
        leer(&env, &integrante).score
    }

    pub fn historial(env: Env, integrante: Address) -> Historial {
        leer(&env, &integrante)
    }

    pub fn es_escritor(env: Env, escritor: Address) -> bool {
        env.storage().instance().has(&Clave::Escritor(escritor))
    }
}

fn admin(env: &Env) -> Address {
    env.storage().instance().get(&Clave::Admin).unwrap()
}

fn exigir_escritor(env: &Env, escritor: &Address) {
    escritor.require_auth();
    if !env
        .storage()
        .instance()
        .has(&Clave::Escritor(escritor.clone()))
    {
        panic_with_error!(env, Error::NoAutorizado);
    }
}

fn leer(env: &Env, integrante: &Address) -> Historial {
    env.storage()
        .persistent()
        .get(&Clave::Historial(integrante.clone()))
        .unwrap_or_default()
}

fn guardar(env: &Env, integrante: &Address, h: &Historial) {
    let clave = Clave::Historial(integrante.clone());
    env.storage().persistent().set(&clave, h);
    env.storage()
        .persistent()
        .extend_ttl(&clave, TTL_UMBRAL, TTL_EXTENDER_A);
    extender_instancia(env);
    CambioDeScore {
        integrante: integrante.clone(),
        score: h.score,
        deuda: h.deuda,
    }
    .publish(env);
}

fn extender_instancia(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_UMBRAL, TTL_EXTENDER_A);
}

mod test;
