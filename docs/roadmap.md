# Roadmap del Instaward

Lo que prometimos en el SOW del Instaward, dividido en partes chicas. Cada parte
cabe en un PR, tiene dueño y dice cuándo está terminada.

Las [seis etapas del README](../README.md#roadmap) siguen siendo el plan largo.
Este documento cubre el sprint, que toca las Etapas 0, 1 y 3.

## El orden

1. **Todo en testnet primero.** Mainnet llega solo cuando el ciclo completo
   funciona en testnet, y sigue limitado al equipo con montos chicos.
2. **La app web es el lugar donde se prueba todo.** Ya existe
   (`apps/app-web`, conectada al servidor) y no necesita compilar ni firmar
   una app para cada teléfono. Abre en Chrome para Android y en Safari para
   iPhone. Contratos, wallet, rampa y Blend se prueban ahí antes que en la app
   móvil.
3. **Pollar va al final.** Cobra por cada transacción, así que todas las pruebas
   usan llaves propias, que en testnet no cuestan nada. Pollar entra detrás de
   la misma pieza `Firmante` cuando lo demás ya funciona.
4. **El correo por Gmail va después**, cuando el sitio de pruebas lo necesite.
   Mientras se trabaja en local, el código para entrar sale en la consola del
   servidor, como ya pasa hoy.

## Para continuar (estado al 2026-12-17, tarde)

Sección para quien retome el trabajo en otra sesión. Antes de afirmar algo,
revisa `git log` por si cambió.

**Dónde va.** Partes 1 y 2 terminadas y en `main` (PR #34 y #36). En la Parte 5,
Blend está hecho y Etherfuse espera el sandbox. En la Parte 6 el `Firmante` móvil
está revisado y probado contra testnet (PR #35); falta que David lo pruebe en su
Android. Lo siguiente es la **Parte 3**, que depende de decisiones de David
(ver "Qué falta" abajo).

**Cómo trabaja el equipo.** Subagentes Sonnet escriben el código, cada uno en
archivos distintos; Haiku revisa rápido; quien orquesta corre las pruebas y
prueba en el navegador antes de dar algo por bueno. Commits y PR solo a nombre de
David, sin coautor. Nada de Pollar hasta la Parte 7, y avisar antes a David.

**Arrancar en local (testnet).**

```bash
# Servidor: base local en backend/.pglite y los códigos para entrar salen en esta consola.
cd backend
export PESOS_EMISOR_SECRETO="$(stellar keys show orbita-pesos)"   # activa el grifo de PESOS
export ORIGENES_PERMITIDOS="http://p1.localhost:5174,http://p2.localhost:5174,http://p3.localhost:5174,http://p4.localhost:5174,http://p5.localhost:5174"
npm run dev

# Web, en otra terminal: http://127.0.0.1:5174/app
cd apps/app-web && npm run dev
```

Las llaves de testnet (`orbita-admin`, `orbita-pesos`, `orbita-prueba-1..5`,
`orbita-blend`) viven en `~/.config/stellar` de la máquina de David, fuera del
repo. Sin `PESOS_EMISOR_SECRETO` todo funciona menos el botón de pesos de prueba.

**Probar con varias personas.** Cada origen `pN.localhost:5174` es un navegador
aislado (su cookie y su llave de desarrollo en localStorage). Cada persona entra
con su correo, carga pesos en Perfil, entra por el enlace de invitación y toma su
lugar. Así se hizo el ciclo #7.

**Mapa del código de la web (`apps/app-web/src`).**
- `stellar/`: `firmante.ts` (interfaz), `llaveDeDesarrollo.ts` (solo testnet),
  `circulo.ts` (lecturas y escrituras, con reintento y `alEnviar`),
  `garantia.ts`, `errores.ts` (mensajes; el #10 se distingue por el contrato que
  falla), `expert.ts` (enlaces).
- `billetera.tsx`: prepara la cuenta al entrar (Friendbot, línea de PESOS,
  dirección registrada con reto firmado) y expone saldo y grifo.
- `componentes/CirculoEnRed.tsx` (abrir el círculo y tomar lugar),
  `RecuperaGarantia.tsx`, `hooks/useCirculoEnRed.ts` (modelo del contrato para las
  pantallas), `hooks/useEscritura.ts` (envío con relectura previa),
  `historial.ts` (hashes propios en localStorage).

**Cosas que ya mordieron.**
- `Buffer` no existe en el navegador: lo que se pruebe solo en Node puede fallar
  en la web. Probar en el navegador.
- Firmas casi simultáneas de `unirse` fallaron (3 de 4). Se añadió reintento con
  nueva simulación, pero todavía no se ha visto actuar con un choque real.
- El servidor rechaza peticiones de orígenes no permitidos (`origen_no_permitido`).
- La CSP de `apps/landing/vercel.json` (`connect-src 'self'`) bloqueará a la web
  publicada dentro de la landing: necesita `soroban-testnet.stellar.org`,
  `horizon-testnet.stellar.org` y `friendbot.stellar.org` (Parte 3).

**Qué falta, en orden.**
1. **Decisiones de David que bloquean la Parte 3:** dónde se hospeda el servidor
   y su base (recomendación: un host por uso como Railway, o Vercel + Neon
   gratis), el dominio fijo de pruebas y la cuenta de Gmail de Órbita con
   verificación en dos pasos.
2. **Parte 3 · Sitio de pruebas:** publicar web y servidor en ese dominio, el
   `Enviador` de Gmail, la CSP de arriba y acceso solo para el equipo.
3. **Parte 6 · Firmante en la app móvil**: hecho y probado contra testnet
   (ver Parte 6). Falta la prueba en teléfono: primero Android (David, con
   Expo Go), después iPhone.
4. **Parte 4 · Las 30 firmas del SOW** (20 Android, 10 iPhone) con bitácora.
   Necesita a los dos desarrolladores y el sitio de la Parte 3.
5. **Parte 5 · Etherfuse**, cuando David consiga el acceso al sandbox.
6. **Parte 7 · Pollar**, al final y avisando antes a David.
7. **Fase B (Partes 8 y 9):** revisión, mainnet cerrado y reporte final.

Detalles chicos que siguen abiertos: capturas de `design/` y
`apps/landing/img/entrar-codigo.png` todavía muestran teléfono y WhatsApp; el
reintento de `escribir` falta verlo con un choque real; y en la Parte 2 no hay
pruebas automáticas de pantallas (solo de lo puro), así que cada cambio de
pantalla se revisa en el navegador.

## Fase A · Testnet, con la app web

### Parte 1 · Contratos listos para testnet ✅
**Dueño:** David con Claude. **Del SOW:** Entregable 2. **No depende de nadie.**

- **Tope a la cuota**, fijado al desplegar (5,000 pesos en testnet).
- **Autorización de una sola vez** en `garantia`, `reputacion` y `fondo`. Antes,
  el administrador podía autorizar un segundo contrato capaz de vaciar el Fondo
  de Protección, y el SOW promete que ninguna función de administrador puede
  sacar ni desviar fondos.
- Pruebas de cada rechazo que lista el SOW: cobro antes de tiempo, aporte doble,
  monto incorrecto (`aportar` no recibe monto: siempre mueve la cuota), alguien
  que no es integrante y cobro fuera de turno. Círculos de 5 y de 15. 42 en total.
- `contracts/scripts/testnet.sh` despliega todo con un comando, con el token de
  prueba `PESOS`, y guarda las direcciones en `contracts/despliegues/testnet.json`.

**Terminada cuando** el CI pasa y el script deja los contratos en testnet con un
solo comando, repetible.

### Parte 2 · La web habla con el contrato ✅
**Dueño:** David con Claude. **Del SOW:** Entregables 1 y 2. **Depende de la
Parte 1.**

- Una pieza `Firmante` en la web con una sola tarea: firmar transacciones. Las
  pantallas no saben quién firma.
- **Primero con una llave de desarrollo**: se crea en el navegador, se fondea
  con Friendbot y solo existe en testnet. Así se construye y se prueba todo sin
  usar Pollar. Nunca se compila para producción.
- Crear el círculo on-chain al llenarse, unirse a una posición, aportar y cobrar
  el turno desde la web.
- Mi círculo, El grupo, Tu turno y Mi historial dejan el aviso de "todavía no
  está activo" y muestran lo que dice el contrato.
- El servidor guarda qué círculo on-chain le corresponde a cada círculo. Nunca
  guarda llaves.

**Terminada cuando** cinco personas en cinco navegadores completan un ciclo en
testnet desde la web: 25 aportes y 5 cobros, con sus enlaces en Stellar Expert.
**Hecho** el 2026-12-17 con el círculo #7: 25 aportes, 5 cobros y las 5 garantías
devueltas desde la web ("Recuperar mi garantía" y "Cerrar por <nombre>"). Bitácora
y hashes en `contracts/despliegues/ciclo-web-testnet-20261217.md`.

### Parte 3 · Sitio de pruebas
**Dueño:** David. **Depende de la Parte 2.**

- La web en un dominio fijo, por ejemplo `pruebas.tuorbita.com.mx`. Pollar
  exigirá registrar el dominio al final, y las vistas previas de Vercel cambian
  de dirección en cada despliegue.
- El servidor y su base en un plan gratuito, solo con testnet.
- **Correo por Gmail** aquí: un `Enviador` nuevo que manda por SMTP con una
  contraseña de aplicación, desde una cuenta de Gmail solo para Órbita. Resend se
  queda como opción.
- Acceso solo para el equipo y los dos desarrolladores.

**Terminada cuando** los dos desarrolladores entran desde sus teléfonos, reciben
el código por correo y aportan en testnet.

### Parte 4 · Pruebas del SOW en testnet, con llaves propias
**Dueño:** los dos desarrolladores. **Del SOW:** Entregables 1 y 2.

- Las 30 firmas: 20 en Android y 10 en iPhone, con bitácora (dispositivo,
  versión del sistema, resultado, hash y quién la hizo). Meta: 90% o más.
- El ciclo de 5 integrantes desde los teléfonos.
- Todo con la llave de desarrollo: en testnet no cuesta nada y no pasa por
  Pollar.

**Terminada cuando** la bitácora y los hashes están en el repo.

### Parte 5 · Etherfuse y Blend, sin Pollar
**Dueño:** desarrollador de backend (Etherfuse) y David (Blend). **Del SOW:**
Entregable 3.

- Etherfuse directo con su API: de pesos (SPEI) a USDC y de regreso, en sandbox.
- Blend directo con su contrato: un depósito y un retiro en testnet. Es una
  prueba técnica para el Fondo de Protección y no se ofrece rendimiento a nadie.
  **Hecho** en `integraciones/blend/` con el pool TestnetV2 y XLM de testnet:
  depósito `63c0b94d…5f28` y retiro `928ee4f7…3537`, ambos confirmados.
- Etherfuse espera el acceso a su sandbox, que pide David.

**Terminada cuando** hay órdenes del sandbox y los dos hashes de Blend.

### Parte 6 · La app móvil se pone al día
**Dueño:** desarrollador de iPhone. **Del SOW:** Entregable 1.

- La misma pieza `Firmante` en `apps/mobile`, primero con la llave de
  desarrollo, detrás de `servicios/llave.ts`.
- La entrada por correo en lugar de teléfono y WhatsApp, igual que la web.
- Invitar con el menú de compartir del teléfono ("Compartir invitación"): la
  persona elige WhatsApp, correo o lo que use, y a Órbita no le cuesta nada.
  **Hechas** la entrada por correo y "Compartir invitación" (commit 6f75b81).
  **Hecho el `Firmante` con la llave de desarrollo** (PR #35):
  `src/servicios/firmante.ts`, `llaveDeDesarrollo.ts` (expo-secure-store; solo
  testnet y `__DEV__`, y solo firma con la passphrase de testnet), `red.ts`,
  `pruebaDeFirma.ts` (firma `transfer(yo, yo, 0)` en el token PESOS, con límite
  de tiempo por llamada y reintentos), `bitacora.ts` y la pantalla
  `PruebaDeFirmaScreen` (Perfil → "Prueba de firma", solo en desarrollo), que arma
  la línea de bitácora para las 30 firmas de la Parte 4. Pasan las pruebas, los
  tipos, la integración real contra testnet
  (`ORBITA_TESTNET=1 npx jest src/servicios/integracion.test.ts`) y
  `npx expo export --platform android`. El paquete de producción no lleva el SDK
  de Stellar ni la llave. Para Expo Go se usa `expo-crypto` (no
  `react-native-get-random-values`, que Expo Go no trae).
  **Falta:** probarlo en un Android (David, con Expo Go y `npx expo start`) y
  después en un iPhone. Detalles menores abiertos: si el envío agota su tiempo
  pero la red ya lo aceptó, el reintento puede mostrar un error aunque la firma
  entró (es una transferencia de 0, sin daño); el polyfill de `expo-crypto` no
  tiene prueba propia.

**Terminada cuando** la app móvil firma una llamada al contrato de testnet en
Android y en iPhone.

### Parte 7 · Pollar, al final
**Dueño:** David con Claude. **Del SOW:** Entregable 1. **Antes de empezar,
Claude avisa a David para crear juntos las llaves de Pollar.**

Pollar cobra por cada transacción, así que entra cuando todo lo demás ya
funciona y solo para validar lo indispensable.

- `@pollar/react` en la web y `@pollar/react-native` en la app móvil, detrás del
  mismo `Firmante`. Las pantallas no cambian.
- Wallet co-firmada en auto-custodia 1 de 1, sin frase semilla.
- Comisiones patrocinadas: cada método del contrato tiene que estar en la lista
  permitida del panel de Pollar. Si no está, la persona paga la comisión y no
  sale ningún error, así que se revisa uno por uno.
- Sin los componentes visuales de Pollar: solo sus funciones, con las pantallas
  y las palabras de Órbita.
- Etherfuse y Blend a través de Pollar, si el SOW lo exige así.

**Terminada cuando** una llamada al contrato queda confirmada en testnet, firmada
con Pollar en Android y en iPhone, sin que la persona pague comisión. **Si no se
puede**, se replantea antes de mainnet: la auto-custodia no se negocia.

## Fase B · Mainnet, solo para el equipo

Empieza cuando toda la Fase A está terminada.

### Parte 8 · Revisión y mainnet cerrado
**Dueño:** David, con la revisión de los desarrolladores. **Del SOW:**
Entregables 2 y 3.

- Corregir lo que salga de la revisión de los contratos.
- Desplegar en mainnet solo si todas las pruebas pasan. Ciclo cerrado con las
  wallets del equipo, vuelta completa en pesos con la cuenta de alguien del
  equipo y la prueba de Blend con un monto chico.
- Tabla de costos: comisión por operación y por círculo completo.
- Actualizar el README y `contracts/README.md`, que hoy prohíben mainnet, con
  esta excepción y sus límites.

**Terminada cuando** hay id del contrato en mainnet y los hashes del ciclo
cerrado. Si una aprobación de fuera sigue pendiente, esa integración se entrega
en testnet o sandbox y el reporte lo dice.

### Parte 9 · Evidencia y reporte final
**Dueño:** David. **Del SOW:** sección 6.

- Nota de integración de Pollar para otros builders.
- Documentación de cada endpoint del servidor.
- Videos: wallet y firma en los dos teléfonos (1 a 2 min), y alguien que entra a
  un círculo, carga pesos y aporta (2 a 3 min).
- Reporte final con el plan para el siguiente Instaward.

**Terminada cuando** cada fila de la tabla de evidencia del SOW tiene su enlace.

## En paralelo, desde ya (David)

Son las aprobaciones que más tardan:

- Pollar puede esperar: se pide el acceso cuando lleguemos a la Parte 7.
- Onboarding de Etherfuse para el sandbox.
- Alta en el Apple Developer Program.
- Elegir a los dos desarrolladores: uno prueba en Android y el otro desarrolla y
  prueba en iPhone.
- Crear la cuenta de Gmail de Órbita, con verificación en dos pasos.

## Decisiones pendientes

- **Qué contratos van a mainnet.** El SOW habla solo de `circulo`, pero
  `circulo` llama a `garantia`, `reputacion` y `fondo`. Recomendación: desplegar
  los cuatro, porque separarlos cuesta más.
- **Las 30 firmas del SOW.** El SOW las promete firmadas con Pollar. Se hacen con
  llaves propias (Parte 4) y Pollar solo valida al final (Parte 7). Si el Chapter
  Lead exige las 30 con Pollar, se repiten en la Parte 7 y cuestan 30
  transacciones.
- **La web en el SOW.** El SOW no menciona la app web. Las pruebas del SOW
  piden la app móvil (Parte 7); la web es donde se prueba primero. Si se quiere
  reportar la web como entregable, hay que decírselo al Chapter Lead.

## Fuera de este roadmap

Lo mismo que el SOW deja fuera: usuarios públicos en mainnet, opinión legal y
auditoría, conectar todas las pantallas de la app móvil, pruebas de usabilidad,
KYC propio y publicar en las tiendas.
