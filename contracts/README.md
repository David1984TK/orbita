# Contratos de Órbita

Cuatro contratos Soroban que ejecutan un círculo de ahorro sin que nadie
custodie el dinero. **Solo testnet**: no se despliegan en Mainnet hasta tener
opinión legal por escrito y auditoría.

| Contrato | Qué hace | Quién puede escribir |
|---|---|---|
| `circulo` | Formación, aportes semanales, cobro del turno, incumplimientos y cierre | Cada integrante firma lo suyo; cobrar y cubrir incumplimientos lo puede disparar cualquiera |
| `garantia` | Guarda el colateral y calcula la garantía que pide cada posición | Solo `circulo` |
| `reputacion` | Score no transferible (0 a 1000), historial y deuda on-chain | Solo `circulo` |
| `fondo` | Fondo de Protección, único y global: cubre el 70% de una cuota incumplida, máximo dos eventos por círculo | Aportar: cualquiera. Cubrir: solo `circulo`. **Retirar: nadie** |

El administrador de cada contrato solo decide, una sola vez, qué contrato
`circulo` está autorizado. No puede mover dinero, cambiar scores, retirar el
fondo ni autorizar a otro contrato después. `circulo` no tiene ninguna función
de administrador.

## Ciclo de un círculo

```mermaid
stateDiagram-v2
    [*] --> Formando: crear_circulo
    Formando --> Formando: unirse / salir
    Formando --> Activo: se llenan los lugares
    Activo --> Activo: aportar → cobrar_turno (una ronda por semana)
    Activo --> Activo: cubrir_incumplimiento (día 8 y 15)
    Activo --> Completado: cobro de la última ronda
    Completado --> [*]: cerrar_integrante (una vez por persona)
```

1. **Formación.** Quien organiza elige token, cuota (hasta la cuota máxima
   fijada al desplegar), tamaño (5 a 15) y su posición. Cada persona que se une elige una posición libre. Si su score no
   alcanza para esa posición, `garantia` le bloquea el colateral necesario.
   Quien tiene deuda on-chain no puede unirse.
2. **Rondas.** La ronda `r` vence `r + 1` semanas después de que el círculo se
   llenó. Cuando todas las partes están saldadas, cualquiera llama
   `cobrar_turno` y el bote va, menos la comisión, a quien tiene la posición
   `r`. Nadie puede enviarlo a otra dirección.
3. **Cierre.** Al terminar, `cerrar_integrante` devuelve la garantía íntegra y
   suma el bono de círculo completado a quien no incumplió. Es por persona
   porque cerrar 15 a la vez no cabe en el presupuesto de una transacción.

## La regla de riesgo

```text
exposición neta = recibido − aportado − garantía
regla:           exposición neta ≤ límite(score)
```

El peor momento es justo al cobrar: en la posición `p` (desde 0) de un círculo
de `n`, la persona recibió `n` cuotas y aportó `p + 1`. Por eso:

```text
garantía requerida = max(0, (n − p − 1) × cuota − límite(score))
```

| Nivel | Score | Límite de exposición |
|---|---|---|
| Nuevo | 0–199 | 0.5 cuotas |
| Básico | 200–499 | 2 cuotas |
| Sólido | 500–749 | 4 cuotas |
| Pleno | 750–1000 | 7 cuotas |

Ejemplo, círculo de 5 con cuota de $600 y alguien nuevo: la posición 0 pide
$2,100 de garantía (4 cuotas menos media) y la posición 4 no pide nada.

## Escalera de incumplimiento

Días contados desde el vencimiento de la ronda.

| Día | Qué pasa |
|---|---|
| 0–3 | Aportar cuenta a tiempo: +10 de score |
| 4–7 | Aportar cuenta tarde: el score se congela |
| 8 | `cubrir_incumplimiento` ejecuta la garantía para cubrir la cuota |
| 15 | Si la garantía no alcanzó, el Fondo de Protección cubre el 70% del faltante |

Lo que la garantía propia no cubrió queda como deuda en `reputacion` (−150 de
score por incumplimiento). Si a esa persona le toca cobrar después, la deuda se
descuenta de su cobro y se devuelve al fondo. Al cerrar, lo que siga debiendo
se toma de lo que quede de su garantía.

## Comisión

Se cobra sobre el turno cobrado, nunca sobre el aporte: 1% (`comision_bps =
100`), del que el 20% (`parte_fondo_bps = 2000`) va al Fondo de Protección y el
resto a la tesorería. Ambos valores se fijan al desplegar `circulo`.

## Eventos

Para que la app y el backend sigan los círculos sin leer el almacenamiento.

| Contrato | Tópicos | Datos |
|---|---|---|
| `circulo` | `circulo`, `creado`, id | organizador, token, cuota, integrantes |
| `circulo` | `circulo`, `unido`, id, integrante | posición, garantía |
| `circulo` | `circulo`, `salio`, id, integrante | |
| `circulo` | `circulo`, `iniciado`, id | inicio |
| `circulo` | `circulo`, `aporte`, id, integrante | ronda, a tiempo |
| `circulo` | `circulo`, `incumplimiento`, id, integrante | ronda, de garantía, del fondo, deuda |
| `circulo` | `circulo`, `cobro`, id, integrante | ronda, bote, comisión, deuda descontada, neto |
| `circulo` | `circulo`, `completado`, id | |
| `garantia` | `garantia`, `bloqueo` / `ejecucion` / `liberacion`, id, integrante | monto |
| `reputacion` | `reputacion`, `cambio`, integrante | score, deuda |
| `fondo` | `fondo`, `aporte`, token | de, monto |
| `fondo` | `fondo`, `cobertura`, id | token, faltante, pagado |

## Desplegar (testnet)

Un solo comando despliega el token de prueba y los cuatro contratos, los enlaza
y guarda las direcciones en [`despliegues/testnet.json`](despliegues/testnet.json).
La app web y el servidor leen de ahí.

```bash
scripts/testnet.sh desplegar              # identidades, compilación, token, contratos y autorizaciones
scripts/testnet.sh pesos <G...> <pesos>   # pesos de prueba (la cuenta necesita la línea de confianza a PESOS)
scripts/testnet.sh ciclo                  # un círculo de 5 completo: 25 aportes, 5 cobros y 5 cierres
scripts/testnet.sh estado                 # lo desplegado
```

- **El token es `PESOS`**, un activo de prueba que solo existe en testnet y no
  vale nada. Lo emite la identidad `orbita-pesos`.
- **Las llaves** (`orbita-admin`, `orbita-pesos`, `orbita-prueba-1` a `5`) viven
  en la configuración del CLI de Stellar de la computadora que despliega, nunca
  en el repo.
- **Cada `desplegar` crea contratos nuevos** y reemplaza el archivo de
  direcciones. Los círculos de antes se quedan en los contratos viejos.
- **La cuota máxima** (5,000 pesos) y la comisión se fijan al desplegar y nadie
  puede cambiarlas después.
- **La autorización es de una sola vez.** Después de autorizar a `circulo`, el
  administrador ya no puede autorizar a ningún otro contrato en `garantia`,
  `reputacion` ni `fondo`. Si pudiera, un segundo contrato podría vaciar el
  Fondo de Protección. Por eso, cambiar `circulo` obliga a desplegar los cuatro.

## Pruebas

```bash
cargo test      # 42 pruebas: ciclos completos de 5 y 15, la regla en todas las posiciones, la escalera completa
```

Compila siempre con `stellar contract build`, nunca con `cargo build`.

## Pendiente antes de dinero real

- **Rendimiento con Blend**: hoy la garantía queda quieta en `garantia`. El
  rendimiento irá al fondo, nunca a quien la depositó.
- **Plan de pagos de la deuda** fuera de un cobro (hoy solo se salda al cobrar
  o al cerrar).
- **Actualización de contratos** (`upgrade`): no existe. Decidir quién podría
  hacerlo antes de Mainnet.
- **Auditoría** de los cuatro contratos.
- Los valores de score (+10, +50, −150) son una primera propuesta.
