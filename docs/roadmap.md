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

### Parte 2 · La web habla con el contrato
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
**Hecho** el 2026-12-17 con el círculo #7: bitácora y hashes en
`contracts/despliegues/ciclo-web-testnet-20261217.md`. Queda pendiente un botón
para devolver las garantías al terminar (`cerrar_integrante`).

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
