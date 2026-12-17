#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::token::{StellarAssetClient, TokenClient};

const CUOTA: i128 = 600;

struct Escena {
    env: Env,
    garantia: GarantiaClient<'static>,
    token: Address,
    operador: Address,
    ana: Address,
}

fn preparar() -> Escena {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let id = env.register(Garantia, (admin.clone(),));
    let garantia = GarantiaClient::new(&env, &id);
    let token = env.register_stellar_asset_contract_v2(admin).address();
    let ana = Address::generate(&env);
    StellarAssetClient::new(&env, &token).mint(&ana, &10_000);
    let operador = Address::generate(&env);
    garantia.autorizar_operador(&operador);
    Escena {
        env,
        garantia,
        token,
        operador,
        ana,
    }
}

#[test]
fn limites_por_nivel() {
    let e = preparar();
    assert_eq!(e.garantia.limite_exposicion(&0, &CUOTA), 300);
    assert_eq!(e.garantia.limite_exposicion(&200, &CUOTA), 1_200);
    assert_eq!(e.garantia.limite_exposicion(&500, &CUOTA), 2_400);
    assert_eq!(e.garantia.limite_exposicion(&1000, &CUOTA), 4_200);
}

#[test]
fn sin_historial_cobrar_al_ultimo_no_pide_garantia() {
    let e = preparar();
    assert_eq!(e.garantia.garantia_requerida(&0, &CUOTA, &10, &9), 0);
}

#[test]
fn sin_historial_cobrar_primero_pide_garantia() {
    let e = preparar();
    // 9 cuotas pendientes menos media cuota de límite.
    assert_eq!(
        e.garantia.garantia_requerida(&0, &CUOTA, &10, &0),
        9 * CUOTA - 300
    );
}

#[test]
fn con_historial_pleno_se_cobra_temprano_con_menos_garantia() {
    let e = preparar();
    // Posición 3 de 10: 6 cuotas pendientes, límite de 7 cuotas.
    assert_eq!(e.garantia.garantia_requerida(&800, &CUOTA, &10, &3), 0);
    assert!(
        e.garantia.garantia_requerida(&800, &CUOTA, &10, &0)
            < e.garantia.garantia_requerida(&0, &CUOTA, &10, &0)
    );
}

#[test]
fn la_regla_se_cumple_en_todas_las_posiciones() {
    let e = preparar();
    for &n in &[5u32, 10, 15] {
        for &score in &[0u32, 250, 600, 900] {
            for p in 0..n {
                let g = e.garantia.garantia_requerida(&score, &CUOTA, &n, &p);
                let recibido = n as i128 * CUOTA;
                let aportado = (p as i128 + 1) * CUOTA;
                let exposicion = e.garantia.exposicion_neta(&recibido, &aportado, &g);
                assert!(exposicion <= e.garantia.limite_exposicion(&score, &CUOTA));
                assert!(g >= 0);
            }
        }
    }
}

#[test]
fn posicion_fuera_del_circulo_falla() {
    let e = preparar();
    assert_eq!(
        e.garantia.try_garantia_requerida(&0, &CUOTA, &5, &5),
        Err(Ok(Error::PosicionInvalida.into()))
    );
}

#[test]
fn bloquear_ejecutar_y_liberar() {
    let e = preparar();
    let tk = TokenClient::new(&e.env, &e.token);
    e.garantia
        .bloquear(&e.operador, &1, &e.ana, &e.token, &1_000);
    assert_eq!(tk.balance(&e.ana), 9_000);
    assert_eq!(e.garantia.deposito(&e.operador, &1, &e.ana), 1_000);

    let destino = Address::generate(&e.env);
    assert_eq!(
        e.garantia
            .ejecutar(&e.operador, &1, &e.ana, &CUOTA, &destino),
        CUOTA
    );
    assert_eq!(tk.balance(&destino), CUOTA);

    // Pide más de lo que queda: toma solo lo que hay.
    assert_eq!(
        e.garantia
            .ejecutar(&e.operador, &1, &e.ana, &CUOTA, &destino),
        400
    );
    assert_eq!(e.garantia.liberar(&e.operador, &1, &e.ana), 0);
}

#[test]
fn la_garantia_vuelve_integra() {
    let e = preparar();
    e.garantia
        .bloquear(&e.operador, &1, &e.ana, &e.token, &1_500);
    assert_eq!(e.garantia.liberar(&e.operador, &1, &e.ana), 1_500);
    assert_eq!(TokenClient::new(&e.env, &e.token).balance(&e.ana), 10_000);
}

#[test]
fn quien_no_es_operador_no_toca_garantias() {
    let e = preparar();
    e.garantia
        .bloquear(&e.operador, &1, &e.ana, &e.token, &1_000);
    let intruso = Address::generate(&e.env);
    assert_eq!(
        e.garantia
            .try_ejecutar(&intruso, &1, &e.ana, &CUOTA, &intruso),
        Err(Ok(Error::NoAutorizado.into()))
    );
    assert_eq!(
        e.garantia.try_liberar(&intruso, &1, &e.ana),
        Err(Ok(Error::NoAutorizado.into()))
    );
}

#[test]
fn el_administrador_autoriza_una_sola_vez() {
    let e = preparar();
    let otro = Address::generate(&e.env);
    assert_eq!(
        e.garantia.try_autorizar_operador(&otro),
        Err(Ok(Error::YaAutorizado.into()))
    );
}
