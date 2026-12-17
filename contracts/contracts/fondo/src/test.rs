#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::token::{StellarAssetClient, TokenClient};

struct Escena {
    env: Env,
    fondo: FondoClient<'static>,
    token: Address,
    cubridor: Address,
    donante: Address,
}

fn preparar(saldo_inicial: i128) -> Escena {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let id = env.register(Fondo, (admin.clone(),));
    let fondo = FondoClient::new(&env, &id);

    let token = env.register_stellar_asset_contract_v2(admin).address();
    let donante = Address::generate(&env);
    StellarAssetClient::new(&env, &token).mint(&donante, &1_000_000);

    let cubridor = Address::generate(&env);
    fondo.autorizar_cubridor(&cubridor);
    if saldo_inicial > 0 {
        fondo.aportar(&donante, &token, &saldo_inicial);
    }
    Escena {
        env,
        fondo,
        token,
        cubridor,
        donante,
    }
}

#[test]
fn cubre_el_70_por_ciento_del_faltante() {
    let e = preparar(10_000);
    let destino = Address::generate(&e.env);
    let pagado = e.fondo.cubrir(&e.cubridor, &1, &e.token, &600, &destino);
    assert_eq!(pagado, 420);
    assert_eq!(e.fondo.saldo(&e.token), 10_000 - 420);
    assert_eq!(TokenClient::new(&e.env, &e.token).balance(&destino), 420);
}

#[test]
fn maximo_dos_eventos_por_circulo() {
    let e = preparar(10_000);
    let destino = Address::generate(&e.env);
    e.fondo.cubrir(&e.cubridor, &7, &e.token, &600, &destino);
    e.fondo.cubrir(&e.cubridor, &7, &e.token, &600, &destino);
    assert_eq!(
        e.fondo
            .try_cubrir(&e.cubridor, &7, &e.token, &600, &destino),
        Err(Ok(Error::LimiteDeEventos.into()))
    );
    // Otro círculo tiene sus propios dos eventos.
    assert_eq!(
        e.fondo.cubrir(&e.cubridor, &8, &e.token, &600, &destino),
        420
    );
}

#[test]
fn si_no_alcanza_paga_lo_que_tiene() {
    let e = preparar(100);
    let destino = Address::generate(&e.env);
    assert_eq!(
        e.fondo.cubrir(&e.cubridor, &1, &e.token, &600, &destino),
        100
    );
    assert_eq!(e.fondo.saldo(&e.token), 0);
}

#[test]
fn fondo_vacio_paga_cero() {
    let e = preparar(0);
    let destino = Address::generate(&e.env);
    assert_eq!(e.fondo.cubrir(&e.cubridor, &1, &e.token, &600, &destino), 0);
    assert_eq!(e.fondo.eventos(&e.cubridor, &1), 0);
}

#[test]
fn quien_no_esta_autorizado_no_puede_pedir_cobertura() {
    let e = preparar(10_000);
    let intruso = Address::generate(&e.env);
    assert_eq!(
        e.fondo.try_cubrir(&intruso, &1, &e.token, &600, &intruso),
        Err(Ok(Error::NoAutorizado.into()))
    );
    assert_eq!(e.fondo.saldo(&e.token), 10_000);
}

#[test]
fn aportar_mueve_el_dinero_al_fondo() {
    let e = preparar(0);
    e.fondo.aportar(&e.donante, &e.token, &250);
    assert_eq!(e.fondo.saldo(&e.token), 250);
    assert_eq!(
        TokenClient::new(&e.env, &e.token).balance(&e.fondo.address),
        250
    );
}

#[test]
fn el_administrador_autoriza_una_sola_vez() {
    // Un segundo contrato autorizado podría pedir coberturas con ids de
    // círculo inventados y vaciar el fondo.
    let e = preparar(10_000);
    let otro = Address::generate(&e.env);
    assert_eq!(
        e.fondo.try_autorizar_cubridor(&otro),
        Err(Ok(Error::YaAutorizado.into()))
    );
    let destino = Address::generate(&e.env);
    assert_eq!(
        e.fondo.try_cubrir(&otro, &1, &e.token, &600, &destino),
        Err(Ok(Error::NoAutorizado.into()))
    );
}
