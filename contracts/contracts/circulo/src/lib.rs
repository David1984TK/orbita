//! Círculo: el ciclo completo de un círculo de ahorro.
//!
//! 1. **Formación.** Quien organiza crea el círculo (token, cuota semanal
//!    hasta la cuota máxima fijada al desplegar, y número de integrantes, de
//!    5 a 15) y elige su posición. Cada persona que se une elige una
//!    posición libre; si su score no alcanza para esa
//!    posición, deposita la garantía que pide el contrato `garantia`.
//! 2. **Rondas.** Cuando se llenan los lugares, empieza. La ronda `r` vence
//!    `r + 1` semanas después del inicio. Cada integrante aporta la cuota.
//! 3. **Cobro.** Cuando todos aportaron (o su incumplimiento quedó resuelto),
//!    cualquiera puede disparar el cobro: el bote va a quien tiene la
//!    posición `r`, menos la comisión. Nadie puede enviarlo a otra dirección.
//! 4. **Fin.** Tras la última ronda, cada integrante (o cualquiera por él)
//!    llama a `cerrar_integrante`: se le devuelve la garantía íntegra y se
//!    registra el círculo completado en su reputación. Se hace por persona
//!    porque cerrar 15 a la vez no cabe en el límite de una transacción.
//!
//! Escalera de incumplimiento, contada desde el vencimiento de la ronda:
//!
//! | Días   | Qué pasa                                                       |
//! |--------|----------------------------------------------------------------|
//! | 0–3    | Aportar todavía cuenta como a tiempo                           |
//! | 4–7    | Aportar cuenta como tarde: el score se congela                 |
//! | 8      | Cualquiera puede ejecutar la garantía para cubrir la cuota     |
//! | 15     | Si la garantía no alcanzó, el Fondo de Protección cubre el 70% |
//!
//! Lo que el integrante no cubrió con su garantía queda como deuda on-chain
//! en `reputacion`. Si después le toca cobrar, la deuda se descuenta de su
//! cobro y se devuelve al Fondo de Protección.
#![no_std]

mod externos;

use externos::{FondoClient, GarantiaClient, ReputacionClient};
use soroban_sdk::{
    auth::{ContractContext, InvokerContractAuthEntry, SubContractInvocation},
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    vec, Address, Env, IntoVal, Map, Symbol, Vec,
};

pub const MIN_INTEGRANTES: u32 = 5;
pub const MAX_INTEGRANTES: u32 = 15;
pub const SEMANA: u64 = 7 * 24 * 60 * 60;
pub const DIA: u64 = 24 * 60 * 60;
/// Hasta este día después del vencimiento, el aporte cuenta a tiempo.
pub const DIAS_A_TIEMPO: u64 = 3;
/// Desde este día se puede ejecutar la garantía.
pub const DIA_EJECUTAR_GARANTIA: u64 = 8;
/// Desde este día entra el Fondo de Protección.
pub const DIA_FONDO: u64 = 15;

const DIA_EN_LEDGERS: u32 = 17_280;
const TTL_UMBRAL: u32 = 30 * DIA_EN_LEDGERS;
const TTL_EXTENDER_A: u32 = 120 * DIA_EN_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NoExiste = 1,
    TamanoInvalido = 2,
    CuotaInvalida = 3,
    PosicionInvalida = 4,
    PosicionOcupada = 5,
    YaEsIntegrante = 6,
    NoEsIntegrante = 7,
    NoEstaFormando = 8,
    NoEstaActivo = 9,
    YaAporto = 10,
    FaltanAportes = 11,
    TodaviaNoVence = 12,
    TieneDeuda = 13,
    ComisionInvalida = 14,
    NoEstaCompletado = 15,
    YaCerrado = 16,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Estado {
    Formando,
    Activo,
    Completado,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Circulo {
    pub organizador: Address,
    /// El token del círculo (MXNe por omisión). No hay monedas mixtas.
    pub token: Address,
    /// Cuota semanal en la unidad mínima del token.
    pub cuota: i128,
    pub integrantes: u32,
    /// Posición (desde 0) → integrante.
    pub posiciones: Map<u32, Address>,
    pub estado: Estado,
    /// Momento en que se llenó el círculo (segundos Unix). 0 mientras se forma.
    pub inicio: u64,
    /// Ronda en curso, desde 0.
    pub ronda: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Integrante {
    pub posicion: u32,
    /// Deuda pendiente dentro de este círculo.
    pub deuda: i128,
    pub incumplio: bool,
}

/// Cómo quedó saldada la parte de un integrante en una ronda.
#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Pago {
    ATiempo,
    Tarde,
    /// Incumplió; se cubrió con garantía y, si hizo falta, con el fondo.
    Cubierto,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub admin: Address,
    pub reputacion: Address,
    pub garantia: Address,
    pub fondo: Address,
    /// A dónde va la parte de la comisión que es de Órbita.
    pub tesoreria: Address,
    /// Comisión sobre el turno cobrado, en puntos base (100 = 1%).
    pub comision_bps: i128,
    /// Parte de la comisión que va al Fondo de Protección (2000 = 20%).
    pub parte_fondo_bps: i128,
    /// Cuota semanal más alta que acepta un círculo, en la unidad mínima del
    /// token. Se fija al desplegar y nadie la puede cambiar después.
    pub cuota_maxima: i128,
}

#[contracttype]
#[derive(Clone)]
enum Clave {
    Config,
    SiguienteId,
    Circulo(u32),
    Integrante(u32, Address),
    Pago(u32, u32, Address),
    /// Lo que ya se tomó de la garantía en un incumplimiento (circulo, ronda, integrante).
    Resolucion(u32, u32, Address),
    /// Integrantes con su parte saldada en una ronda.
    Saldados(u32, u32),
    /// Lo juntado en una ronda.
    Bote(u32, u32),
    /// El integrante ya cerró su parte de un círculo completado.
    Cerrado(u32, Address),
}

// ---------- Eventos ----------

#[contractevent(topics = ["circulo", "creado"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CirculoCreado {
    #[topic]
    pub circulo_id: u32,
    pub organizador: Address,
    pub token: Address,
    pub cuota: i128,
    pub integrantes: u32,
}

#[contractevent(topics = ["circulo", "unido"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct IntegranteUnido {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub posicion: u32,
    pub garantia: i128,
}

#[contractevent(topics = ["circulo", "salio"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct IntegranteSalio {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
}

#[contractevent(topics = ["circulo", "iniciado"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CirculoIniciado {
    #[topic]
    pub circulo_id: u32,
    pub inicio: u64,
}

#[contractevent(topics = ["circulo", "aporte"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Aporte {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub ronda: u32,
    pub a_tiempo: bool,
}

#[contractevent(topics = ["circulo", "incumplimiento"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Incumplimiento {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub ronda: u32,
    pub de_garantia: i128,
    pub del_fondo: i128,
    pub deuda: i128,
}

#[contractevent(topics = ["circulo", "cobro"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TurnoCobrado {
    #[topic]
    pub circulo_id: u32,
    #[topic]
    pub integrante: Address,
    pub ronda: u32,
    pub bote: i128,
    pub comision: i128,
    pub deuda_descontada: i128,
    pub neto: i128,
}

#[contractevent(topics = ["circulo", "completado"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CirculoCompletado {
    #[topic]
    pub circulo_id: u32,
}

// ---------- Contrato ----------

#[contract]
pub struct CirculoContrato;

#[contractimpl]
impl CirculoContrato {
    #[allow(clippy::too_many_arguments)]
    pub fn __constructor(
        env: Env,
        admin: Address,
        reputacion: Address,
        garantia: Address,
        fondo: Address,
        tesoreria: Address,
        comision_bps: i128,
        parte_fondo_bps: i128,
        cuota_maxima: i128,
    ) {
        if !(0..=10_000).contains(&comision_bps) || !(0..=10_000).contains(&parte_fondo_bps) {
            panic_with_error!(&env, Error::ComisionInvalida);
        }
        if cuota_maxima <= 0 {
            panic_with_error!(&env, Error::CuotaInvalida);
        }
        let config = Config {
            admin,
            reputacion,
            garantia,
            fondo,
            tesoreria,
            comision_bps,
            parte_fondo_bps,
            cuota_maxima,
        };
        env.storage().instance().set(&Clave::Config, &config);
        env.storage().instance().set(&Clave::SiguienteId, &1u32);
    }

    /// Crea un círculo y suma a quien lo organiza en `posicion`.
    pub fn crear_circulo(
        env: Env,
        organizador: Address,
        token: Address,
        cuota: i128,
        integrantes: u32,
        posicion: u32,
    ) -> u32 {
        organizador.require_auth();
        if !(MIN_INTEGRANTES..=MAX_INTEGRANTES).contains(&integrantes) {
            panic_with_error!(&env, Error::TamanoInvalido);
        }
        if cuota <= 0 || cuota > config(&env).cuota_maxima {
            panic_with_error!(&env, Error::CuotaInvalida);
        }
        let id: u32 = env.storage().instance().get(&Clave::SiguienteId).unwrap();
        env.storage().instance().set(&Clave::SiguienteId, &(id + 1));

        let circulo = Circulo {
            organizador: organizador.clone(),
            token: token.clone(),
            cuota,
            integrantes,
            posiciones: Map::new(&env),
            estado: Estado::Formando,
            inicio: 0,
            ronda: 0,
        };
        guardar_circulo(&env, id, &circulo);
        CirculoCreado {
            circulo_id: id,
            organizador: organizador.clone(),
            token,
            cuota,
            integrantes,
        }
        .publish(&env);

        sumar_integrante(&env, id, circulo, organizador, posicion);
        id
    }

    /// Se une a un círculo que se está formando, en una posición libre.
    pub fn unirse(env: Env, circulo_id: u32, integrante: Address, posicion: u32) {
        integrante.require_auth();
        let circulo = leer_circulo(&env, circulo_id);
        sumar_integrante(&env, circulo_id, circulo, integrante, posicion);
    }

    /// Sale de un círculo que todavía se está formando. Recupera su garantía.
    pub fn salir(env: Env, circulo_id: u32, integrante: Address) {
        integrante.require_auth();
        let mut circulo = leer_circulo(&env, circulo_id);
        if circulo.estado != Estado::Formando {
            panic_with_error!(&env, Error::NoEstaFormando);
        }
        let datos = leer_integrante(&env, circulo_id, &integrante);
        circulo.posiciones.remove(datos.posicion);
        env.storage()
            .persistent()
            .remove(&Clave::Integrante(circulo_id, integrante.clone()));
        guardar_circulo(&env, circulo_id, &circulo);
        let config = config(&env);
        GarantiaClient::new(&env, &config.garantia).liberar(
            &env.current_contract_address(),
            &circulo_id,
            &integrante,
        );
        IntegranteSalio {
            circulo_id,
            integrante,
        }
        .publish(&env);
    }

    /// Aporta la cuota de la ronda en curso.
    pub fn aportar(env: Env, circulo_id: u32, integrante: Address) {
        integrante.require_auth();
        let circulo = leer_circulo(&env, circulo_id);
        exigir_activo(&env, &circulo);
        leer_integrante(&env, circulo_id, &integrante);
        let ronda = circulo.ronda;
        let clave_pago = Clave::Pago(circulo_id, ronda, integrante.clone());
        if env.storage().persistent().has(&clave_pago) {
            panic_with_error!(&env, Error::YaAporto);
        }
        // Si ya se empezó a cubrir su incumplimiento, la ronda se resuelve por ese camino.
        if env
            .storage()
            .persistent()
            .has(&Clave::Resolucion(circulo_id, ronda, integrante.clone()))
        {
            panic_with_error!(&env, Error::YaAporto);
        }

        token::Client::new(&env, &circulo.token).transfer(
            &integrante,
            env.current_contract_address(),
            &circulo.cuota,
        );

        let vence = vencimiento(&circulo);
        let a_tiempo = env.ledger().timestamp() <= vence + DIAS_A_TIEMPO * DIA;
        let pago = if a_tiempo { Pago::ATiempo } else { Pago::Tarde };
        guardar(&env, &clave_pago, &pago);
        sumar_al_bote(&env, circulo_id, ronda, circulo.cuota);

        let config = config(&env);
        ReputacionClient::new(&env, &config.reputacion).registrar_aporte(
            &env.current_contract_address(),
            &integrante,
            &a_tiempo,
        );
        Aporte {
            circulo_id,
            integrante,
            ronda,
            a_tiempo,
        }
        .publish(&env);
    }

    /// Resuelve el incumplimiento de un integrante en la ronda en curso.
    /// Cualquiera puede llamarla. Desde el día 8 ejecuta la garantía; desde
    /// el día 15, si no alcanzó, pide la cobertura del fondo y cierra la
    /// ronda para esa persona con la deuda que quede.
    pub fn cubrir_incumplimiento(env: Env, circulo_id: u32, integrante: Address) {
        let circulo = leer_circulo(&env, circulo_id);
        exigir_activo(&env, &circulo);
        let mut datos = leer_integrante(&env, circulo_id, &integrante);
        let ronda = circulo.ronda;
        let clave_pago = Clave::Pago(circulo_id, ronda, integrante.clone());
        if env.storage().persistent().has(&clave_pago) {
            panic_with_error!(&env, Error::YaAporto);
        }
        let ahora = env.ledger().timestamp();
        let vence = vencimiento(&circulo);
        if ahora < vence + DIA_EJECUTAR_GARANTIA * DIA {
            panic_with_error!(&env, Error::TodaviaNoVence);
        }

        let config = config(&env);
        let yo = env.current_contract_address();
        let clave_resolucion = Clave::Resolucion(circulo_id, ronda, integrante.clone());

        // Etapa 1, día 8: la garantía.
        let de_garantia: i128 = match env.storage().persistent().get(&clave_resolucion) {
            Some(tomado) => tomado,
            None => {
                let tomado = GarantiaClient::new(&env, &config.garantia).ejecutar(
                    &yo,
                    &circulo_id,
                    &integrante,
                    &circulo.cuota,
                    &yo,
                );
                guardar(&env, &clave_resolucion, &tomado);
                sumar_al_bote(&env, circulo_id, ronda, tomado);
                tomado
            }
        };

        let faltante = circulo.cuota - de_garantia;
        let mut del_fondo = 0;
        if faltante > 0 {
            // Etapa 2, día 15: el Fondo de Protección.
            if ahora < vence + DIA_FONDO * DIA {
                return;
            }
            // Si el círculo ya usó sus dos eventos, el fondo no paga y el grupo absorbe el faltante.
            del_fondo = match FondoClient::new(&env, &config.fondo).try_cubrir(
                &yo,
                &circulo_id,
                &circulo.token,
                &faltante,
                &yo,
            ) {
                Ok(Ok(pagado)) => pagado,
                _ => 0,
            };
            sumar_al_bote(&env, circulo_id, ronda, del_fondo);
        }

        // Lo que no cubrió su propia garantía lo debe.
        let deuda = faltante;
        datos.deuda += deuda;
        datos.incumplio = true;
        guardar(
            &env,
            &Clave::Integrante(circulo_id, integrante.clone()),
            &datos,
        );
        guardar(&env, &clave_pago, &Pago::Cubierto);
        ReputacionClient::new(&env, &config.reputacion).registrar_incumplimiento(
            &yo,
            &integrante,
            &deuda,
        );
        Incumplimiento {
            circulo_id,
            integrante,
            ronda,
            de_garantia,
            del_fondo,
            deuda,
        }
        .publish(&env);
    }

    /// Paga el bote de la ronda a quien tiene ese turno. Cualquiera puede
    /// llamarla cuando todas las partes de la ronda están saldadas.
    pub fn cobrar_turno(env: Env, circulo_id: u32) {
        let mut circulo = leer_circulo(&env, circulo_id);
        exigir_activo(&env, &circulo);
        let ronda = circulo.ronda;
        let saldados = contar_saldados(&env, circulo_id, ronda, &circulo);
        if saldados < circulo.integrantes {
            panic_with_error!(&env, Error::FaltanAportes);
        }

        let config = config(&env);
        let yo = env.current_contract_address();
        let tk = token::Client::new(&env, &circulo.token);
        let beneficiario = circulo.posiciones.get(ronda).unwrap();
        let mut datos = leer_integrante(&env, circulo_id, &beneficiario);

        let bote: i128 = env
            .storage()
            .persistent()
            .get(&Clave::Bote(circulo_id, ronda))
            .unwrap_or(0);
        let comision = bote * config.comision_bps / 10_000;
        let parte_fondo = comision * config.parte_fondo_bps / 10_000;
        let parte_orbita = comision - parte_fondo;
        let deuda_descontada = datos.deuda.min(bote - comision).max(0);
        let neto = bote - comision - deuda_descontada;

        if parte_orbita > 0 {
            tk.transfer(&yo, &config.tesoreria, &parte_orbita);
        }
        aportar_al_fondo(
            &env,
            &config,
            &circulo.token,
            parte_fondo + deuda_descontada,
        );
        if deuda_descontada > 0 {
            datos.deuda -= deuda_descontada;
            guardar(
                &env,
                &Clave::Integrante(circulo_id, beneficiario.clone()),
                &datos,
            );
            ReputacionClient::new(&env, &config.reputacion).saldar_deuda(
                &yo,
                &beneficiario,
                &deuda_descontada,
            );
        }
        if neto > 0 {
            tk.transfer(&yo, &beneficiario, &neto);
        }
        TurnoCobrado {
            circulo_id,
            integrante: beneficiario,
            ronda,
            bote,
            comision,
            deuda_descontada,
            neto,
        }
        .publish(&env);

        circulo.ronda += 1;
        if circulo.ronda == circulo.integrantes {
            circulo.estado = Estado::Completado;
            CirculoCompletado { circulo_id }.publish(&env);
        }
        guardar_circulo(&env, circulo_id, &circulo);
    }

    /// Cierra la parte de un integrante cuando el círculo terminó. Cualquiera
    /// puede llamarla. Si la persona sigue debiendo, la deuda se cobra de lo
    /// que quede de su garantía (va al fondo); el resto se le devuelve íntegro.
    /// Quien no incumplió suma el bono de círculo completado.
    pub fn cerrar_integrante(env: Env, circulo_id: u32, integrante: Address) {
        let circulo = leer_circulo(&env, circulo_id);
        if circulo.estado != Estado::Completado {
            panic_with_error!(&env, Error::NoEstaCompletado);
        }
        let mut datos = leer_integrante(&env, circulo_id, &integrante);
        let clave_cerrado = Clave::Cerrado(circulo_id, integrante.clone());
        if env.storage().persistent().has(&clave_cerrado) {
            panic_with_error!(&env, Error::YaCerrado);
        }
        guardar(&env, &clave_cerrado, &true);

        let config = config(&env);
        let yo = env.current_contract_address();
        let garantia = GarantiaClient::new(&env, &config.garantia);
        let reputacion = ReputacionClient::new(&env, &config.reputacion);
        if datos.deuda > 0 {
            let tomado = garantia.ejecutar(&yo, &circulo_id, &integrante, &datos.deuda, &yo);
            if tomado > 0 {
                aportar_al_fondo(&env, &config, &circulo.token, tomado);
                datos.deuda -= tomado;
                reputacion.saldar_deuda(&yo, &integrante, &tomado);
                guardar(
                    &env,
                    &Clave::Integrante(circulo_id, integrante.clone()),
                    &datos,
                );
            }
        }
        garantia.liberar(&yo, &circulo_id, &integrante);
        if !datos.incumplio {
            reputacion.registrar_circulo_completado(&yo, &integrante);
        }
    }

    pub fn cerrado(env: Env, circulo_id: u32, integrante: Address) -> bool {
        env.storage()
            .persistent()
            .has(&Clave::Cerrado(circulo_id, integrante))
    }

    // ---------- Lectura ----------

    pub fn circulo(env: Env, circulo_id: u32) -> Circulo {
        leer_circulo(&env, circulo_id)
    }

    pub fn integrante(env: Env, circulo_id: u32, integrante: Address) -> Integrante {
        leer_integrante(&env, circulo_id, &integrante)
    }

    /// Vencimiento de la ronda en curso (segundos Unix). 0 si no ha empezado.
    pub fn vencimiento(env: Env, circulo_id: u32) -> u64 {
        let circulo = leer_circulo(&env, circulo_id);
        if circulo.estado == Estado::Formando {
            return 0;
        }
        vencimiento(&circulo)
    }

    /// Quiénes no han saldado su parte de la ronda en curso.
    pub fn pendientes(env: Env, circulo_id: u32) -> Vec<Address> {
        let circulo = leer_circulo(&env, circulo_id);
        let mut pendientes = vec![&env];
        if circulo.estado != Estado::Activo {
            return pendientes;
        }
        for (_, integrante) in circulo.posiciones.iter() {
            if !env.storage().persistent().has(&Clave::Pago(
                circulo_id,
                circulo.ronda,
                integrante.clone(),
            )) {
                pendientes.push_back(integrante);
            }
        }
        pendientes
    }

    pub fn pago(env: Env, circulo_id: u32, ronda: u32, integrante: Address) -> Option<Pago> {
        env.storage()
            .persistent()
            .get(&Clave::Pago(circulo_id, ronda, integrante))
    }

    pub fn config(env: Env) -> Config {
        config(&env)
    }
}

// ---------- Internas ----------

fn sumar_integrante(env: &Env, id: u32, mut circulo: Circulo, integrante: Address, posicion: u32) {
    if circulo.estado != Estado::Formando {
        panic_with_error!(env, Error::NoEstaFormando);
    }
    if posicion >= circulo.integrantes {
        panic_with_error!(env, Error::PosicionInvalida);
    }
    if circulo.posiciones.contains_key(posicion) {
        panic_with_error!(env, Error::PosicionOcupada);
    }
    if env
        .storage()
        .persistent()
        .has(&Clave::Integrante(id, integrante.clone()))
    {
        panic_with_error!(env, Error::YaEsIntegrante);
    }

    let config = config(env);
    let historial = ReputacionClient::new(env, &config.reputacion).historial(&integrante);
    if historial.deuda > 0 {
        panic_with_error!(env, Error::TieneDeuda);
    }
    let garantia = GarantiaClient::new(env, &config.garantia);
    let requerida = garantia.garantia_requerida(
        &historial.score,
        &circulo.cuota,
        &circulo.integrantes,
        &posicion,
    );
    if requerida > 0 {
        garantia.bloquear(
            &env.current_contract_address(),
            &id,
            &integrante,
            &circulo.token,
            &requerida,
        );
    }

    circulo.posiciones.set(posicion, integrante.clone());
    guardar(
        env,
        &Clave::Integrante(id, integrante.clone()),
        &Integrante {
            posicion,
            deuda: 0,
            incumplio: false,
        },
    );
    IntegranteUnido {
        circulo_id: id,
        integrante,
        posicion,
        garantia: requerida,
    }
    .publish(env);

    if circulo.posiciones.len() == circulo.integrantes {
        circulo.estado = Estado::Activo;
        circulo.inicio = env.ledger().timestamp();
        CirculoIniciado {
            circulo_id: id,
            inicio: circulo.inicio,
        }
        .publish(env);
    }
    guardar_circulo(env, id, &circulo);
}

/// Envía `monto` al Fondo de Protección. El fondo mueve el token desde este
/// contrato, así que hay que autorizar esa transferencia anidada.
fn aportar_al_fondo(env: &Env, config: &Config, token: &Address, monto: i128) {
    if monto <= 0 {
        return;
    }
    let yo = env.current_contract_address();
    env.authorize_as_current_contract(vec![
        env,
        InvokerContractAuthEntry::Contract(SubContractInvocation {
            context: ContractContext {
                contract: token.clone(),
                fn_name: Symbol::new(env, "transfer"),
                args: (yo.clone(), config.fondo.clone(), monto).into_val(env),
            },
            sub_invocations: vec![env],
        }),
    ]);
    FondoClient::new(env, &config.fondo).aportar(&yo, token, &monto);
}

fn contar_saldados(env: &Env, id: u32, ronda: u32, circulo: &Circulo) -> u32 {
    let mut n = 0;
    for (_, integrante) in circulo.posiciones.iter() {
        if env
            .storage()
            .persistent()
            .has(&Clave::Pago(id, ronda, integrante))
        {
            n += 1;
        }
    }
    n
}

fn sumar_al_bote(env: &Env, id: u32, ronda: u32, monto: i128) {
    if monto == 0 {
        return;
    }
    let clave = Clave::Bote(id, ronda);
    let bote: i128 = env.storage().persistent().get(&clave).unwrap_or(0);
    guardar(env, &clave, &(bote + monto));
}

fn vencimiento(circulo: &Circulo) -> u64 {
    circulo.inicio + (circulo.ronda as u64 + 1) * SEMANA
}

fn exigir_activo(env: &Env, circulo: &Circulo) {
    if circulo.estado != Estado::Activo {
        panic_with_error!(env, Error::NoEstaActivo);
    }
}

fn config(env: &Env) -> Config {
    env.storage().instance().get(&Clave::Config).unwrap()
}

fn leer_circulo(env: &Env, id: u32) -> Circulo {
    match env.storage().persistent().get(&Clave::Circulo(id)) {
        Some(c) => c,
        None => panic_with_error!(env, Error::NoExiste),
    }
}

fn guardar_circulo(env: &Env, id: u32, circulo: &Circulo) {
    guardar(env, &Clave::Circulo(id), circulo);
}

fn leer_integrante(env: &Env, id: u32, integrante: &Address) -> Integrante {
    match env
        .storage()
        .persistent()
        .get(&Clave::Integrante(id, integrante.clone()))
    {
        Some(d) => d,
        None => panic_with_error!(env, Error::NoEsIntegrante),
    }
}

fn guardar<V: IntoVal<Env, soroban_sdk::Val>>(env: &Env, clave: &Clave, valor: &V) {
    env.storage().persistent().set(clave, valor);
    env.storage()
        .persistent()
        .extend_ttl(clave, TTL_UMBRAL, TTL_EXTENDER_A);
    env.storage()
        .instance()
        .extend_ttl(TTL_UMBRAL, TTL_EXTENDER_A);
}

mod test;
