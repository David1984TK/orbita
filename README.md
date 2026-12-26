<p align="center">
  <img src="design/logo.svg" width="92" alt="Órbita">
</p>

<h1 align="center">Órbita</h1>

<p align="center">
  Ahorro colaborativo para trabajadores informales en LatAm, sobre Stellar y Soroban.<br>
  <b>La plataforma nunca toca el dinero — y por eso puede existir.</b>
</p>

<p align="center">
  🌐 <a href="https://tuorbita.com.mx"><b>tuorbita.com.mx</b></a> — conoce la página de Órbita
</p>

**Estado:** app, backend y los cuatro contratos (con pruebas) listos; los
contratos ya corren en testnet. Siguiente paso: que la app web firme y lea del
contrato, Parte 2 del [roadmap del Instaward](docs/roadmap.md).

---

## Qué es

Un grupo de 5 a 15 personas que ya se conocen aporta una cuota fija cada semana.
Cada semana, una persona recibe el total. Cuando todos cobraron, la órbita se
completa.

Es la mecánica del ahorro rotativo que ya funciona en toda Latinoamérica, con
una diferencia: **el dinero no lo guarda nadie.** Lo retiene un contrato que
libera fondos solo según el orden pactado.

---

## El problema

**El ahorro rotativo se rompe siempre en el mismo punto: la custodia.** Alguien
tiene que juntar el dinero de todos, y esa persona puede desaparecer con el
bote. Es la razón principal por la que la gente le tiene miedo a las tandas, y
ninguna app de notas lo resuelve.

**Quien ahorra así no construye historial.** Más del 60% de los trabajadores
informales en LatAm no tiene historial crediticio. Años de disciplina de pago no
dejan rastro utilizable en ningún lado.

**Y hay un muro regulatorio que bloquea la solución obvia.** En México
participar en una tanda es legal, pero una plataforma que junte el dinero de sus
usuarios cae en **captación irregular de recursos** (Art. 103 de la Ley de
Instituciones de Crédito). La licencia que lo habilitaría —IFPE bajo la Ley
Fintech— exige 5 millones de UDIS (≈35 millones de pesos) de capital mínimo.

Por eso el problema no es construir la app. Es construirla sin custodiar.

---

## Cómo se resuelve

El dinero vive en un contrato Soroban cuyas reglas de liberación se escriben
antes del primer depósito, y cada usuario controla su propia llave con una
wallet de [Pollar](https://docs.pollar.xyz/) en modo de auto-custodia.

### Los tres mecanismos de confianza

| Mecanismo | Qué hace |
|---|---|
| **Reputación portable** | Score on-chain no transferible ni borrable. Quien defrauda no puede estrenar identidad limpia. Exportable vía API con consentimiento: historial crediticio para quien nunca tuvo uno |
| **Exposición neta acotada** | La posición en la rueda deja de ser sorteo y pasa a ser decisión de riesgo. Sin historial se cobra tarde o se deposita garantía; con historial limpio se cobra temprano sin depositar nada |
| **Fondo de Protección** | Cobertura parcial (70% de la cuota incumplida, máximo dos eventos por círculo) financiada por el rendimiento de las garantías. Órbita no puede retirarlo |

### La regla que gobierna los contratos

```
exposición neta = recibido − aportado − garantía
regla:           exposición neta ≤ límite(score)
```

De ahí salen la posición asignada y el colateral exigido.

### Acceso

Móvil, con una wallet de Pollar y sin frase semilla. Se usará en modo de
auto-custodia: ni Órbita ni un proveedor pueden mover el dinero por su cuenta.
El usuario nunca ve las palabras *wallet*, *frase semilla*, *gas* ni *XLM*: ve
pesos, una rueda con el turno de cada quien, y un botón. Órbita patrocina las
comisiones de red mediante Pollar.

### Lo que no resuelve

Los círculos se forman entre personas que ya se conocen — familia, vecinos del
mercado, compañeros de trabajo. Órbita amplifica una confianza preexistente; no
la fabrica entre desconocidos.

---

## Diseño

Una sola identidad visual en Android e iOS. La persona que usa esto ahorra $600
por semana y nunca oyó la palabra blockchain — no aparecen las palabras
*wallet*, *gas*, *XLM* ni *frase semilla* en ninguna pantalla.

Las capturas están hechas en iOS. En Android cambian la tipografía del sistema,
el gesto de volver y la barra inferior; la rueda, los colores, la jerarquía y
los textos son los mismos.

### La marca

El símbolo es una **Ó cuyo acento es el turno**. Nace del nombre, y el punto
ámbar es el mismo color que marca tu semana dentro de la app.

![Marca Órbita](design/marca.png)

### Entrar

Correo, código por correo, creación de la llave con Face ID y verificación de
identidad. Las capturas todavía muestran la versión anterior, con teléfono y
WhatsApp. La llave no es solo un login: **es la que firma las
transacciones en la red**.

![Pantallas de entrada](design/pantallas-entrar.png)

### Uso diario

La rueda contesta de un vistazo las dos preguntas que importan: en qué semana
vamos y cuándo me toca. Toda comisión se muestra desglosada antes de confirmar,
nunca después. Si la persona está en más de un círculo, el nombre del círculo
abre "Mis círculos" para cambiar de uno a otro. Las pantallas respetan la barra
de estado, la isla y la barra de gestos del teléfono, y las de entrada hacen
scroll en pantallas chicas.

![Pantallas de uso diario](design/pantallas-uso.png)

### Recuperar el acceso

Si el teléfono se pierde, la llave se pierde con él. La recuperación usa el
factor más fuerte disponible y que ningún banco tiene: **el grupo**. Dos
integrantes confirman que eres tú, y el retiro queda congelado 72 horas por si
alguien te suplantó.

![Pantallas de recuperación](design/pantallas-recuperar.png)

---

## Encuadre legal

**La auto-custodia no es una elección estética: es la condición que hace viable
al producto.** Órbita no capta recursos porque estructuralmente no puede
hacerlo — provee software, no intermediación financiera.

Dos rasgos del diseño sostienen esa línea, y ninguno es negociable:

1. **Órbita no paga rendimiento a sus usuarios.** La garantía se devuelve
   íntegra y nada más. Pagar intereses a quien deposita es justamente lo que
   caracteriza a la actividad bancaria.
2. **El rendimiento generado por las garantías va al Fondo de Protección, y
   Órbita no puede retirarlo en ningún caso.** Es la evidencia de que no hay
   intermediación, no una limitación autoimpuesta.

### Restricciones de lenguaje

Aplican al código, a la interfaz y a cualquier material público:

| Nunca | Por qué |
|---|---|
| "tanda", "cundina" | Cargan el estigma de las advertencias de Condusef y evocan el modelo de organizador-que-junta-el-dinero |
| "caja de ahorro" | Término con connotación regulatoria específica (sociedades cooperativas de ahorro y préstamo) |
| "seguro" | Actividad regulada. El Fondo de Protección es un fondo de contingencia, y así debe describirse |

Se dice **círculo de ahorro**: un acuerdo entre pares ejecutado por software que
ninguna de las partes puede alterar.

> **Advertencia:** este análisis **no sustituye asesoría legal**. Debe validarse
> con un despacho especializado en regulación financiera mexicana antes de
> operar con dinero real.

---

## Stack

| Capa | Tecnología |
|---|---|
| Cliente | React Native (Expo) · TypeScript |
| Plataformas | Android como mercado principal, iOS en paralelo |
| Piso de dispositivo | Android 10+ · iOS 15+ |
| Contratos | Soroban (Rust) |
| Servidor | TypeScript sobre Node — se construye en la Etapa 3. Nunca guarda llaves de usuarios |
| Wallet | [Pollar](https://docs.pollar.xyz/) (`@pollar/react-native`) en auto-custodia — sin frase semilla |
| Rendimiento | [Blend](https://www.blend.capital/) — soporta USDC, XLM, EURC y AQUA |
| Rampa fiat | Anchors de Stellar para entrada y salida a moneda local |

Una sola identidad visual en ambas plataformas. Lo que se adapta es la
envoltura del sistema: tipografía (SF en iOS, Roboto en Android), gesto de
volver, barra inferior y realimentación táctil.

> **Riesgo abierto:** Pollar todavía no está integrado y falta comprobar que su
> wallet pueda firmar llamadas a un contrato Soroban desde React Native, en
> auto-custodia. **Se prueba en un spike antes de conectar las pantallas.**

### Estructura

```
apps/
  mobile/                  Cliente móvil, Android e iPhone (Expo + TypeScript)
    App.tsx                  Punto de entrada
    src/
      theme/                 Colores de la marca
      domain/                Tipos del círculo, exposición neta, la rueda (semanas, turnos, fechas y montos), el desglose del aporte y del retiro, el grupo (quién va al día), cómo se crea un círculo y cómo se llena, la lista de círculos de la persona (cuál se ve, cómo se actualiza uno), las reglas de la recuperación del acceso y validación del teléfono y del código
      components/            Piezas reutilizables (logo, rueda, medidor, barra de pestañas, avisos flotantes en pila, selector de círculo, margen de abajo para la barra de gestos, rayitas de progreso, ícono de Face ID / huella)
      screens/               Pantallas — las cuatro de entrada (teléfono, código, llave e identidad), "Mi círculo" con su barra de pestañas, "Aportar", "Tu turno" (retirar), "El grupo", "Mi historial", "Nuevo círculo" y "Mis círculos", las cinco de recuperar el acceso y "Formando tu círculo"
      servicios/             Verificación por correo, llave, identidad, círculos, aportes, retiros, historial, recuperación y compartir: interfaz y versión simulada solo para desarrollo
  landing/                 Página de promoción (HTML, CSS y JavaScript sin compilación), publicada en https://tuorbita.com.mx
contracts/                 Workspace de Cargo para Soroban
  contracts/
    circulo/               Ciclo de aportes, turnos y liberación
    garantia/              Colateral y cálculo de exposición neta
    reputacion/            Score no transferible
    fondo/                 Fondo de Protección
design/                    Logo, marca y capturas de las pantallas
docs/                      Documentación técnica
privado/                   Plan de negocio y cuestionarios (fuera de git, no se publica)
```

> Los cuatro contratos ya tienen la base de la lógica de Órbita: formación,
> aportes, cobro del turno, garantías, reputación, Fondo de Protección y la
> escalera de incumplimiento, con 42 pruebas. Están desplegados en testnet con
> un token de prueba (`contracts/scripts/testnet.sh`) y todavía no están
> auditados. Detalle en [`contracts/README.md`](contracts/README.md).

### Correr el proyecto

Requisitos: Node 22.13 o superior, Rust con el target `wasm32v1-none`, y el
[CLI de Stellar](https://developers.stellar.org/docs/tools/cli).

```bash
# App
cd apps/mobile
npm install
npm run typecheck     # revisa los tipos
npm test              # pruebas de la lógica del dominio
npx expo start        # luego "a" para abrir en un Android conectado

# Contratos
cd contracts
cargo test            # pruebas de los cuatro contratos
stellar contract build
```

> Los contratos se compilan **siempre con `stellar contract build`**, nunca con
> `cargo build`: `soroban-sdk` 28 se niega a compilar si no lo invoca el CLI de
> Stellar, porque el CLI hace un postproceso que `cargo` solo no hace.

### Página de promoción

`apps/landing/` es una página estática, sin dependencias ni paso de compilación.

```bash
python3 -m http.server 8123 --directory apps/landing # verla en http://localhost:8123
node --test apps/landing/calculo.test.js          # las cuentas de la calculadora
cd apps/landing && npx vercel --prod              # publicarla (no se publica sola)
```

La app web se publica junto con la landing en `tuorbita.com.mx/app`: antes de
`npx vercel --prod`, corre `npm run build:landing` en `apps/app-web` (ver su README).

**Producción en Vercel.** La rama de producción del proyecto `orbita-landing` es
`produccion`. Nadie debe hacer push a esa rama: Vercel publicaría la raíz del
repositorio (que no tiene `index.html`) y `tuorbita.com.mx` daría 404. Los pushes
a `main` y los PR solo crean versiones de prueba; producción cambia únicamente con
`npx vercel --prod`. Si el sitio da 404, en Vercel → Deployments, busca el último
despliegue de la CLI en estado Ready y usa Promote to Production.

La calculadora repite las comisiones de `apps/mobile/src/domain/` en
`apps/landing/calculo.js`: si cambian en la app, hay que cambiarlas ahí. El botón
"Avísenme cuando salga" aparece al poner un enlace en `ENLACE_DE_AVISO`
(`apps/landing/pagina.js`).

### Integración continua

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) corre en cada push a
`main` y en cada pull request:

| Trabajo | Qué ejecuta |
|---|---|
| App | `npm ci`, revisión de tipos y pruebas |
| Contratos | `cargo test` y `stellar contract build` |

El CLI de Stellar se instala desde el binario del release, con la versión y el
`sha256` fijados: si alguien alterara el archivo, la verificación falla en vez de
ejecutarlo.

---

## Roadmap

> El sprint del Instaward, dividido en partes (testnet con la app web
> primero, mainnet después), está en [`docs/roadmap.md`](docs/roadmap.md).

Seis etapas ordenadas **por riesgo, no por facilidad**: lo que puede matar el
proyecto se prueba primero. Todo corre contra **testnet** hasta que existan
opinión legal por escrito y auditoría de los contratos.

| | Etapa | Qué decide |
|---|---|---|
| 0 | Spike de la wallet con Pollar | Si la arquitectura es viable |
| 1 | Contratos Soroban | Si las reglas de riesgo aguantan |
| 2 | App | Si la gente la puede usar |
| 3 | Integraciones | Si el dinero entra y sale |
| 4 | Piloto cerrado | Si los círculos se completan |
| 5 | Apertura | Si el modelo escala |

Sin fechas: las duraciones dependen de las horas semanales disponibles, que
todavía no están definidas.

---

### Etapa 0 · Spike de la wallet con Pollar

**Bloqueante.** No se conectan las pantallas antes de que esto funcione.

**Se construye** — la integración de `@pollar/react-native` en el proyecto Expo,
con la wallet en auto-custodia, y una llamada firmada a un contrato de prueba en
testnet.

**Se prueba** — en teléfonos **reales**: un Android 10+ y un iPhone.

**Avanza cuando** una llamada al contrato queda confirmada en testnet, firmada
desde la wallet de Pollar, sin frase semilla y sin que el usuario pague gas.

**Si falla** — se replantea la arquitectura antes de conectar las pantallas.
La auto-custodia no es negociable: es lo que sostiene la tesis legal.

---

### Etapa 1 · Contratos Soroban

**Se construye** — los cuatro contratos: `circulo` (aportes, turnos y
liberación), `garantia` (colateral y exposición neta), `reputacion` (score no
transferible) y `fondo` (Fondo de Protección).

**Se prueba** — pruebas unitarias en Rust sobre los casos de borde, que son
donde el dinero se pierde:

- Alguien deja de pagar **antes** de cobrar, y **después** de cobrar
- La garantía no alcanza y entra el fondo
- El fondo se agota
- Círculos de 5 y de 15 integrantes, para verificar la métrica de guardia
- La escalera de incumplimiento completa: días 3, 7, 8 y 15
- Que `exposición neta ≤ límite(score)` se cumpla en todas las posiciones

**Avanza cuando** un ciclo completo de 15 turnos corre en testnet de principio a
fin, incluyendo un incumplimiento y su recuperación.

---

### Etapa 2 · App

**Se construye** — las 15 pantallas ya diseñadas: 4 de entrada, 6 de uso diario
y 5 de recuperación.

**Se prueba** — en **teléfonos reales de gama baja**, no solo en emulador: el
público objetivo no usa equipos caros. Y con pruebas de usabilidad con personas
del público real, nunca con programadores.

**Avanza cuando** alguien que nunca vio la app completa un aporte sin ayuda y
sin preguntar qué significa ninguna palabra de la pantalla.

---

### Etapa 3 · Integraciones

**Se construye** — Blend para el rendimiento de las garantías, un anchor
mexicano para la rampa de pesos, el proveedor de KYC y los avisos por correo
(Gmail). Aquí entra también el servidor (TypeScript sobre Node), que manda y
verifica el código por correo.

**Se prueba** — con dinero real en montos mínimos y únicamente entre gente del
equipo, antes de tocar dinero ajeno.

**Avanza cuando** un peso entra desde una cuenta real, da la vuelta por el
círculo y sale a otra cuenta real.

---

### Etapa 4 · Piloto cerrado

**Dos requisitos previos, ambos innegociables:**

1. **Opinión legal por escrito** de un despacho especializado en regulación
   financiera mexicana.
2. **Auditoría de los contratos.** Dinero ajeno sobre código sin auditar no se
   justifica por ninguna prisa.

**Se construye** — panel de operación para dar seguimiento a los círculos
activos y al saldo del fondo.

**Se prueba** — de 10 a 20 círculos reales, con organizadores reclutados a pie.

**La única métrica que importa** — la **tasa de órbitas completadas**: el
porcentaje de círculos que terminan con todos sus integrantes cobrando. Si esa
cifra es alta, lo demás es escalamiento; si es baja, ninguna otra métrica sirve
de nada.

---

### Etapa 5 · Apertura

**Se construye** — el score portable con API y consentimiento del usuario, y los
acuerdos con cooperativas y sindicatos.

**Se prueba** — la capacidad del Fondo de Protección con volumen real, vigilando
que el promedio de `aporte al fondo ÷ pérdida potencial` se mantenga **≥ 1.0**.

**Avanza cuando** el modelo se sostiene sin subsidio: el fondo se financia solo
con el rendimiento y la comisión puede empezar a bajar.

---

La documentación de negocio no se versiona aquí: vive en `privado/`, que git ignora.
La app web vive en `apps/app-web/` y el servidor en `backend/` (ver [`docs/plan-backend.md`](docs/plan-backend.md)); el código compartido es, por ahora, `apps/mobile/src/domain`.

¿Quieres contribuir? Lee la [guía de contribución](CONTRIBUTING.md) para correr, revisar tipos y probar cada paquete.
