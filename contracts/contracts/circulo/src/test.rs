#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};
use soroban_sdk::token::{StellarAssetClient, TokenClient};

const CUOTA: i128 = 600;
const SALDO_INICIAL: i128 = 100_000;
const SALDO_FONDO: i128 = 10_000;
const INICIO: u64 = 1_800_000_000;
const CUOTA_MAXIMA: i128 = 5_000;

struct Escena {
    env: Env,
    circulo: CirculoContratoClient<'static>,
    reputacion: ::reputacion::ReputacionClient<'static>,
    garantia: ::garantia::GarantiaClient<'static>,
    fondo: ::fondo::FondoClient<'static>,
    token: TokenClient<'static>,
    tesoreria: Address,
    personas: std::vec::Vec<Address>,
}

impl Escena {
    fn nueva(personas: usize) -> Escena {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().with_mut(|l| l.timestamp = INICIO);
        let admin = Address::generate(&env);

        let rep_id = env.register(::reputacion::Reputacion, (admin.clone(),));
        let gar_id = env.register(::garantia::Garantia, (admin.clone(),));
        let fon_id = env.register(::fondo::Fondo, (admin.clone(),));
        let token_id = env
            .register_stellar_asset_contract_v2(admin.clone())
            .address();
        let tesoreria = Address::generate(&env);

        let circ_id = env.register(
            CirculoContrato,
            (
                admin.clone(),
                rep_id.clone(),
                gar_id.clone(),
                fon_id.clone(),
                tesoreria.clone(),
                100i128,   // 1% de comisión
                2_000i128, // 20% de la comisión al fondo
                CUOTA_MAXIMA,
            ),
        );

        let reputacion = ::reputacion::ReputacionClient::new(&env, &rep_id);
        let garantia = ::garantia::GarantiaClient::new(&env, &gar_id);
        let fondo = ::fondo::FondoClient::new(&env, &fon_id);
        reputacion.autorizar_escritor(&circ_id);
        garantia.autorizar_operador(&circ_id);
        fondo.autorizar_cubridor(&circ_id);

        let minter = StellarAssetClient::new(&env, &token_id);
        let donante = Address::generate(&env);
        minter.mint(&donante, &SALDO_FONDO);
        fondo.aportar(&donante, &token_id, &SALDO_FONDO);

        let mut lista = std::vec::Vec::new();
        for _ in 0..personas {
            let p = Address::generate(&env);
            minter.mint(&p, &SALDO_INICIAL);
            lista.push(p);
        }

        Escena {
            circulo: CirculoContratoClient::new(&env, &circ_id),
            token: TokenClient::new(&env, &token_id),
            env,
            reputacion,
            garantia,
            fondo,
            tesoreria,
            personas: lista,
        }
    }

    /// Crea un círculo con todas las personas; la persona `i` toma la posición `i`.
    fn circulo_lleno(&self) -> u32 {
        let n = self.personas.len() as u32;
        let id = self
            .circulo
            .crear_circulo(&self.personas[0], &self.token.address, &CUOTA, &n, &0);
        for (i, p) in self.personas.iter().enumerate().skip(1) {
            self.circulo.unirse(&id, p, &(i as u32));
        }
        id
    }

    fn ir_a(&self, momento: u64) {
        self.env.ledger().with_mut(|l| l.timestamp = momento);
    }

    fn todos_aportan_menos(&self, id: u32, excepto: Option<usize>) {
        for (i, p) in self.personas.iter().enumerate() {
            if Some(i) != excepto {
                self.circulo.aportar(&id, p);
            }
        }
    }

    fn cerrar_todos(&self, id: u32) {
        for p in &self.personas {
            self.circulo.cerrar_integrante(&id, p);
        }
    }

    fn garantia_de(&self, id: u32, p: &Address) -> i128 {
        self.garantia.deposito(&self.circulo.address, &id, p)
    }
}

// ---------- Ciclo completo ----------

fn ciclo_completo_sin_incumplimientos(n: usize) {
    let e = Escena::nueva(n);
    let id = e.circulo_lleno();
    assert_eq!(e.circulo.circulo(&id).estado, Estado::Activo);

    for _ in 0..n {
        e.todos_aportan_menos(id, None);
        e.circulo.cobrar_turno(&id);
    }

    let c = e.circulo.circulo(&id);
    assert_eq!(c.estado, Estado::Completado);
    e.cerrar_todos(id);

    let bote = CUOTA * n as i128;
    let comision = bote / 100;
    for p in &e.personas {
        // Cada quien aportó n cuotas y cobró un bote menos 1%; su garantía volvió íntegra.
        assert_eq!(e.token.balance(p), SALDO_INICIAL - comision);
        assert_eq!(e.garantia_de(id, p), 0);
        let h = e.reputacion.historial(p);
        assert_eq!(h.aportes_a_tiempo, n as u32);
        assert_eq!(h.circulos_completados, 1);
        assert_eq!(h.deuda, 0);
    }
    let parte_fondo = comision * 20 / 100;
    assert_eq!(
        e.token.balance(&e.tesoreria),
        (comision - parte_fondo) * n as i128
    );
    assert_eq!(
        e.fondo.saldo(&e.token.address),
        SALDO_FONDO + parte_fondo * n as i128
    );
    // El contrato del círculo no se queda con nada.
    assert_eq!(e.token.balance(&e.circulo.address), 0);
}

#[test]
fn ciclo_completo_de_5() {
    ciclo_completo_sin_incumplimientos(5);
}

#[test]
fn ciclo_completo_de_15() {
    ciclo_completo_sin_incumplimientos(15);
}

// ---------- Formación ----------

#[test]
fn tamano_cuota_y_posiciones_invalidas() {
    let e = Escena::nueva(6);
    let tk = e.token.address.clone();
    let p = &e.personas[0];
    assert_eq!(
        e.circulo.try_crear_circulo(p, &tk, &CUOTA, &4, &0),
        Err(Ok(Error::TamanoInvalido.into()))
    );
    assert_eq!(
        e.circulo.try_crear_circulo(p, &tk, &CUOTA, &16, &0),
        Err(Ok(Error::TamanoInvalido.into()))
    );
    assert_eq!(
        e.circulo.try_crear_circulo(p, &tk, &0, &5, &0),
        Err(Ok(Error::CuotaInvalida.into()))
    );
    let id = e.circulo.crear_circulo(p, &tk, &CUOTA, &5, &4);
    assert_eq!(
        e.circulo.try_unirse(&id, &e.personas[1], &4),
        Err(Ok(Error::PosicionOcupada.into()))
    );
    assert_eq!(
        e.circulo.try_unirse(&id, &e.personas[1], &5),
        Err(Ok(Error::PosicionInvalida.into()))
    );
    assert_eq!(
        e.circulo.try_unirse(&id, p, &1),
        Err(Ok(Error::YaEsIntegrante.into()))
    );
}

#[test]
fn sin_historial_cobrar_primero_pide_garantia_y_al_final_no() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    // Posición 0 de 5: 4 cuotas pendientes menos media cuota.
    assert_eq!(e.garantia_de(id, &e.personas[0]), 4 * CUOTA - CUOTA / 2);
    assert_eq!(e.garantia_de(id, &e.personas[4]), 0);
    assert_eq!(
        e.token.balance(&e.personas[0]),
        SALDO_INICIAL - (4 * CUOTA - CUOTA / 2)
    );
}

#[test]
fn salir_antes_de_empezar_devuelve_la_garantia_y_libera_el_lugar() {
    let e = Escena::nueva(5);
    let tk = e.token.address.clone();
    let id = e.circulo.crear_circulo(&e.personas[0], &tk, &CUOTA, &5, &4);
    e.circulo.unirse(&id, &e.personas[1], &0);
    assert!(e.garantia_de(id, &e.personas[1]) > 0);

    e.circulo.salir(&id, &e.personas[1]);
    assert_eq!(e.token.balance(&e.personas[1]), SALDO_INICIAL);
    e.circulo.unirse(&id, &e.personas[2], &0);
    assert_eq!(
        e.circulo.circulo(&id).posiciones.get(0),
        Some(e.personas[2].clone())
    );
}

#[test]
fn no_se_puede_aportar_antes_de_que_empiece() {
    let e = Escena::nueva(5);
    let id = e
        .circulo
        .crear_circulo(&e.personas[0], &e.token.address, &CUOTA, &5, &0);
    assert_eq!(
        e.circulo.try_aportar(&id, &e.personas[0]),
        Err(Ok(Error::NoEstaActivo.into()))
    );
}

// ---------- Rondas ----------

#[test]
fn la_cuota_no_pasa_del_tope_fijado_al_desplegar() {
    let e = Escena::nueva(5);
    let tk = e.token.address.clone();
    assert_eq!(e.circulo.config().cuota_maxima, CUOTA_MAXIMA);
    assert_eq!(
        e.circulo
            .try_crear_circulo(&e.personas[0], &tk, &(CUOTA_MAXIMA + 1), &5, &0),
        Err(Ok(Error::CuotaInvalida.into()))
    );
    assert_eq!(
        e.circulo
            .try_crear_circulo(&e.personas[0], &tk, &-1, &5, &0),
        Err(Ok(Error::CuotaInvalida.into()))
    );
    // Justo en el tope sí se puede.
    let id = e
        .circulo
        .crear_circulo(&e.personas[0], &tk, &CUOTA_MAXIMA, &5, &4);
    assert_eq!(e.circulo.circulo(&id).cuota, CUOTA_MAXIMA);
}

#[test]
fn el_aporte_mueve_exactamente_la_cuota() {
    // `aportar` no recibe un monto: siempre transfiere la cuota del círculo,
    // así que no hay forma de aportar de más ni de menos.
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let p = &e.personas[2];
    let antes = e.token.balance(p);
    e.circulo.aportar(&id, p);
    assert_eq!(e.token.balance(p), antes - CUOTA);
    assert_eq!(e.token.balance(&e.circulo.address), CUOTA);
}

#[test]
fn nadie_mas_queda_autorizado_en_los_otros_contratos() {
    // El administrador autoriza al círculo una sola vez. Si pudiera autorizar
    // otro contrato, ese contrato podría vaciar el Fondo de Protección.
    let e = Escena::nueva(5);
    let otro = Address::generate(&e.env);
    assert!(e.fondo.try_autorizar_cubridor(&otro).is_err());
    assert!(e.garantia.try_autorizar_operador(&otro).is_err());
    assert!(e.reputacion.try_autorizar_escritor(&otro).is_err());
}

#[test]
fn no_se_aporta_dos_veces_ni_se_cobra_con_aportes_pendientes() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    e.circulo.aportar(&id, &e.personas[0]);
    assert_eq!(
        e.circulo.try_aportar(&id, &e.personas[0]),
        Err(Ok(Error::YaAporto.into()))
    );
    assert_eq!(
        e.circulo.try_cobrar_turno(&id),
        Err(Ok(Error::FaltanAportes.into()))
    );
    assert_eq!(e.circulo.pendientes(&id).len(), 4);
}

#[test]
fn quien_no_es_integrante_no_aporta() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let extrano = Address::generate(&e.env);
    assert_eq!(
        e.circulo.try_aportar(&id, &extrano),
        Err(Ok(Error::NoEsIntegrante.into()))
    );
}

#[test]
fn el_bote_va_solo_a_quien_le_toca() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let antes: std::vec::Vec<i128> = e.personas.iter().map(|p| e.token.balance(p)).collect();
    e.todos_aportan_menos(id, None);
    e.circulo.cobrar_turno(&id);
    // Posición 0 recibe 3000 − 1%; las demás solo pagaron su cuota.
    assert_eq!(e.token.balance(&e.personas[0]), antes[0] - CUOTA + 2_970);
    for i in 1..5 {
        assert_eq!(e.token.balance(&e.personas[i]), antes[i] - CUOTA);
    }
    assert_eq!(e.circulo.circulo(&id).ronda, 1);
}

#[test]
fn aporte_hasta_el_dia_3_es_a_tiempo_y_despues_tarde() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let vence = e.circulo.vencimiento(&id);
    e.ir_a(vence + 3 * DIA);
    e.circulo.aportar(&id, &e.personas[0]);
    e.ir_a(vence + 4 * DIA);
    e.circulo.aportar(&id, &e.personas[1]);
    assert_eq!(e.circulo.pago(&id, &0, &e.personas[0]), Some(Pago::ATiempo));
    assert_eq!(e.circulo.pago(&id, &0, &e.personas[1]), Some(Pago::Tarde));
    // Tarde: el score se congela.
    assert_eq!(e.reputacion.score(&e.personas[1]), 0);
    assert_eq!(e.reputacion.score(&e.personas[0]), 10);
}

// ---------- Incumplimientos ----------

#[test]
fn antes_del_dia_8_no_se_puede_cubrir() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    e.todos_aportan_menos(id, Some(2));
    let vence = e.circulo.vencimiento(&id);
    e.ir_a(vence + 7 * DIA);
    assert_eq!(
        e.circulo.try_cubrir_incumplimiento(&id, &e.personas[2]),
        Err(Ok(Error::TodaviaNoVence.into()))
    );
}

#[test]
fn la_garantia_cubre_el_incumplimiento_despues_de_cobrar() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let ana = e.personas[0].clone(); // posición 0, con garantía de 2100
    let garantia_inicial = e.garantia_de(id, &ana);

    // Ronda 0: todos pagan y Ana cobra.
    e.todos_aportan_menos(id, None);
    e.circulo.cobrar_turno(&id);

    // Ronda 1: Ana no paga.
    e.todos_aportan_menos(id, Some(0));
    let vence = e.circulo.vencimiento(&id);
    e.ir_a(vence + 8 * DIA);
    e.circulo.cubrir_incumplimiento(&id, &ana);

    assert_eq!(e.circulo.pago(&id, &1, &ana), Some(Pago::Cubierto));
    assert_eq!(e.garantia_de(id, &ana), garantia_inicial - CUOTA);
    let datos = e.circulo.integrante(&id, &ana);
    assert_eq!(datos.deuda, 0);
    assert!(datos.incumplio);
    assert_eq!(e.reputacion.historial(&ana).incumplimientos, 1);

    // El bote de la ronda 1 está completo.
    let b = e.personas[1].clone();
    let antes = e.token.balance(&b);
    e.circulo.cobrar_turno(&id);
    assert_eq!(e.token.balance(&b), antes + 2_970);

    // Se termina el círculo con Ana pagando el resto.
    for _ in 2..5 {
        e.todos_aportan_menos(id, None);
        e.circulo.cobrar_turno(&id);
    }
    e.cerrar_todos(id);
    // Lo que quedó de su garantía vuelve; no recibe el bono por completar.
    assert_eq!(e.garantia_de(id, &ana), 0);
    assert_eq!(e.reputacion.historial(&ana).circulos_completados, 0);
    assert_eq!(e.reputacion.historial(&b).circulos_completados, 1);
}

#[test]
fn sin_garantia_entra_el_fondo_el_dia_15_y_la_deuda_se_descuenta_al_cobrar() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let eva = e.personas[4].clone(); // posición 4, sin garantía
    assert_eq!(e.garantia_de(id, &eva), 0);

    // Ronda 0: Eva no paga.
    e.todos_aportan_menos(id, Some(4));
    let vence = e.circulo.vencimiento(&id);

    // Día 8: la garantía no tiene nada; la ronda sigue abierta.
    e.ir_a(vence + 8 * DIA);
    e.circulo.cubrir_incumplimiento(&id, &eva);
    assert_eq!(e.circulo.pago(&id, &0, &eva), None);
    assert_eq!(
        e.circulo.try_cobrar_turno(&id),
        Err(Ok(Error::FaltanAportes.into()))
    );

    // Día 15: el fondo cubre el 70%.
    e.ir_a(vence + 15 * DIA);
    e.circulo.cubrir_incumplimiento(&id, &eva);
    assert_eq!(e.circulo.pago(&id, &0, &eva), Some(Pago::Cubierto));
    assert_eq!(e.fondo.saldo(&e.token.address), SALDO_FONDO - 420);
    assert_eq!(e.circulo.integrante(&id, &eva).deuda, CUOTA);
    assert_eq!(e.reputacion.historial(&eva).deuda, CUOTA);

    // Con deuda no puede entrar a otro círculo.
    let otro = e
        .circulo
        .crear_circulo(&e.personas[1], &e.token.address, &CUOTA, &5, &4);
    assert_eq!(
        e.circulo.try_unirse(&otro, &eva, &3),
        Err(Ok(Error::TieneDeuda.into()))
    );

    // La ronda 0 se cobra con lo que hay: 4 cuotas + 420 del fondo.
    let ana = e.personas[0].clone();
    let antes = e.token.balance(&ana);
    e.circulo.cobrar_turno(&id);
    let bote = 4 * CUOTA + 420;
    assert_eq!(e.token.balance(&ana), antes + bote - bote / 100);

    // Rondas 1 a 4: todos pagan. En la 4 cobra Eva y se le descuenta la deuda.
    for _ in 1..4 {
        e.todos_aportan_menos(id, None);
        e.circulo.cobrar_turno(&id);
    }
    e.todos_aportan_menos(id, None);
    let fondo_antes = e.fondo.saldo(&e.token.address);
    let eva_antes = e.token.balance(&eva);
    e.circulo.cobrar_turno(&id);
    let bote = 5 * CUOTA;
    let comision = bote / 100;
    assert_eq!(e.token.balance(&eva), eva_antes + bote - comision - CUOTA);
    assert_eq!(
        e.fondo.saldo(&e.token.address),
        fondo_antes + CUOTA + comision * 20 / 100
    );
    assert_eq!(e.reputacion.historial(&eva).deuda, 0);
    assert_eq!(e.circulo.circulo(&id).estado, Estado::Completado);
    assert_eq!(e.token.balance(&e.circulo.address), 0);
}

#[test]
fn cerrar_solo_al_final_y_una_vez() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    assert_eq!(
        e.circulo.try_cerrar_integrante(&id, &e.personas[0]),
        Err(Ok(Error::NoEstaCompletado.into()))
    );
    for _ in 0..5 {
        e.todos_aportan_menos(id, None);
        e.circulo.cobrar_turno(&id);
    }
    e.circulo.cerrar_integrante(&id, &e.personas[0]);
    assert!(e.circulo.cerrado(&id, &e.personas[0]));
    assert_eq!(
        e.circulo.try_cerrar_integrante(&id, &e.personas[0]),
        Err(Ok(Error::YaCerrado.into()))
    );
}

#[test]
fn al_cerrar_la_deuda_restante_se_cobra_de_la_garantia() {
    let e = Escena::nueva(5);
    let id = e.circulo_lleno();
    let ana = e.personas[0].clone(); // posición 0, garantía 2100
                                     // Ronda 0 normal: Ana cobra.
    e.todos_aportan_menos(id, None);
    e.circulo.cobrar_turno(&id);
    // Rondas 1 a 4: Ana no paga ninguna. Su garantía cubre 3.5 cuotas;
    // la última ronda la cubre en parte el fondo y deja deuda.
    for _ in 1..5 {
        e.todos_aportan_menos(id, Some(0));
        let vence = e.circulo.vencimiento(&id);
        e.ir_a(vence + 15 * DIA);
        e.circulo.cubrir_incumplimiento(&id, &ana);
        e.circulo.cobrar_turno(&id);
    }
    assert_eq!(e.garantia_de(id, &ana), 0);
    let deuda = e.circulo.integrante(&id, &ana).deuda;
    assert!(deuda > 0);
    e.cerrar_todos(id);
    // No le quedaba garantía: la deuda sigue on-chain.
    assert_eq!(e.reputacion.historial(&ana).deuda, deuda);
    assert_eq!(e.token.balance(&e.circulo.address), 0);
}
