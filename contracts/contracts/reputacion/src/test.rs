#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;

fn preparar() -> (Env, ReputacionClient<'static>, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let id = env.register(Reputacion, (admin,));
    let cliente = ReputacionClient::new(&env, &id);
    let escritor = Address::generate(&env);
    cliente.autorizar_escritor(&escritor);
    (env, cliente, escritor)
}

#[test]
fn una_direccion_nueva_empieza_en_cero() {
    let (env, cliente, _) = preparar();
    let alguien = Address::generate(&env);
    assert_eq!(cliente.score(&alguien), 0);
    assert_eq!(cliente.historial(&alguien), Historial::default());
}

#[test]
fn aporte_a_tiempo_suma_y_tarde_congela() {
    let (env, cliente, escritor) = preparar();
    let ana = Address::generate(&env);
    cliente.registrar_aporte(&escritor, &ana, &true);
    cliente.registrar_aporte(&escritor, &ana, &false);
    let h = cliente.historial(&ana);
    assert_eq!(h.score, PUNTOS_APORTE_A_TIEMPO);
    assert_eq!(h.aportes_a_tiempo, 1);
    assert_eq!(h.aportes_tarde, 1);
}

#[test]
fn completar_circulo_suma_y_el_score_tiene_tope() {
    let (env, cliente, escritor) = preparar();
    let ana = Address::generate(&env);
    for _ in 0..30 {
        cliente.registrar_circulo_completado(&escritor, &ana);
    }
    assert_eq!(cliente.score(&ana), SCORE_MAXIMO);
}

#[test]
fn incumplimiento_resta_sin_bajar_de_cero_y_suma_deuda() {
    let (env, cliente, escritor) = preparar();
    let ana = Address::generate(&env);
    cliente.registrar_circulo_completado(&escritor, &ana); // 50
    cliente.registrar_incumplimiento(&escritor, &ana, &300);
    let h = cliente.historial(&ana);
    assert_eq!(h.score, 0);
    assert_eq!(h.incumplimientos, 1);
    assert_eq!(h.deuda, 300);

    cliente.saldar_deuda(&escritor, &ana, &100);
    assert_eq!(cliente.historial(&ana).deuda, 200);
}

#[test]
fn no_se_puede_saldar_mas_de_lo_que_se_debe() {
    let (env, cliente, escritor) = preparar();
    let ana = Address::generate(&env);
    cliente.registrar_incumplimiento(&escritor, &ana, &100);
    assert_eq!(
        cliente.try_saldar_deuda(&escritor, &ana, &101),
        Err(Ok(Error::DeudaInsuficiente.into()))
    );
}

#[test]
fn quien_no_esta_autorizado_no_escribe() {
    let (env, cliente, _) = preparar();
    let intruso = Address::generate(&env);
    let ana = Address::generate(&env);
    assert_eq!(
        cliente.try_registrar_aporte(&intruso, &ana, &true),
        Err(Ok(Error::NoAutorizado.into()))
    );
    assert_eq!(
        cliente.try_registrar_incumplimiento(&intruso, &ana, &0),
        Err(Ok(Error::NoAutorizado.into()))
    );
}

#[test]
fn el_administrador_autoriza_una_sola_vez() {
    let (env, cliente, _) = preparar();
    let otro = Address::generate(&env);
    assert_eq!(
        cliente.try_autorizar_escritor(&otro),
        Err(Ok(Error::YaAutorizado.into()))
    );
}
