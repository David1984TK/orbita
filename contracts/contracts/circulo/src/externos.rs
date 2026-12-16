//! Interfaces de los otros tres contratos, tal como los llama `circulo`.
//! Deben coincidir con las funciones públicas de cada contrato.

use soroban_sdk::{contractclient, contracttype, Address, Env};

#[contracttype]
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Historial {
    pub score: u32,
    pub aportes_a_tiempo: u32,
    pub aportes_tarde: u32,
    pub incumplimientos: u32,
    pub circulos_completados: u32,
    pub deuda: i128,
}

#[allow(dead_code)]
#[contractclient(name = "ReputacionClient")]
pub trait ReputacionInterfaz {
    fn registrar_aporte(env: Env, escritor: Address, integrante: Address, a_tiempo: bool);
    fn registrar_circulo_completado(env: Env, escritor: Address, integrante: Address);
    fn registrar_incumplimiento(env: Env, escritor: Address, integrante: Address, deuda: i128);
    fn saldar_deuda(env: Env, escritor: Address, integrante: Address, monto: i128);
    fn historial(env: Env, integrante: Address) -> Historial;
}

#[allow(dead_code)]
#[contractclient(name = "GarantiaClient")]
pub trait GarantiaInterfaz {
    fn garantia_requerida(
        env: Env,
        score: u32,
        cuota: i128,
        integrantes: u32,
        posicion: u32,
    ) -> i128;
    fn bloquear(
        env: Env,
        operador: Address,
        circulo_id: u32,
        integrante: Address,
        token: Address,
        monto: i128,
    );
    fn ejecutar(
        env: Env,
        operador: Address,
        circulo_id: u32,
        integrante: Address,
        maximo: i128,
        destino: Address,
    ) -> i128;
    fn liberar(env: Env, operador: Address, circulo_id: u32, integrante: Address) -> i128;
}

#[allow(dead_code)]
#[contractclient(name = "FondoClient")]
pub trait FondoInterfaz {
    fn aportar(env: Env, de: Address, token: Address, monto: i128);
    fn cubrir(
        env: Env,
        cubridor: Address,
        circulo_id: u32,
        token: Address,
        faltante: i128,
        destino: Address,
    ) -> i128;
}
