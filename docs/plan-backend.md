# Plan del servidor y la base de datos

Borrador del 9 de diciembre de 2026. Es el primer corte del servidor que el
[roadmap](../README.md#roadmap) ubica en la Etapa 3, adelantado en lo mínimo
para que la app web deje de mostrar datos de ejemplo y trabaje con cuentas
reales.

## Lo que este servidor es y lo que no es

La tesis legal del proyecto es que **Órbita nunca toca el dinero**. Eso fija
los límites del servidor:

- **No guarda llaves** de nadie, ni copias, ni material para recuperarlas.
- **No mueve dinero** ni decide quién cobra: los aportes, los turnos y los
  retiros viven en los contratos de Soroban (Etapa 1). El servidor, a lo más,
  *lee* la cadena y lo muestra.
- **Guarda lo que no va en la cadena:** quién es cada persona, sus sesiones, los
  círculos que se están formando, las invitaciones y los avisos.

Si en algún momento una tabla de este servidor empieza a funcionar como libro de
cuentas del dinero de alguien, algo se hizo mal.

## Qué es real desde el primer corte y qué espera

Con el servidor, todo lo que la persona vea sale de su cuenta. Lo que todavía no
tiene de dónde salir **no se inventa**: la pantalla dice que aún no está
disponible.

| Parte | Estado | Por qué |
|---|---|---|
| Registro con código por correo, sesión, nombre, perfil, avisos | **Real** | Solo necesita el servidor |
| Crear un círculo, invitar por enlace, entrar, ver quién ya entró | **Real** | Es información del servidor |
| Círculo lleno (todas las personas entraron) | **Real** | Se marca como "completo" |
| Turnos de la rueda | Espera | Los asigna el contrato según el riesgo, no un sorteo del servidor (Etapa 1) |
| Aportes, retiros, quién va al día | Espera | Son dinero: nacen en los contratos (Etapas 1 y 3). Un registro del servidor sin dinero detrás sería falso |
| Historial y puntaje | Espera | Vienen del contrato de reputación |
| Llave de la persona | Espera | La crea Pollar en el dispositivo (Etapa 0 y W1); el servidor solo guardará la dirección pública |
| Verificación de identidad (KYC) | Espera | Proveedor de la Etapa 3; el servidor guarda solo su estado, nunca las fotos |

Consecuencia para la app web: **Mi círculo, Aportar, Tu turno, El grupo y Mi
historial muestran un estado vacío honesto** ("todavía no hay un círculo en
curso") hasta que existan los contratos. Lo que sí funciona de punta a punta es
crear un círculo, mandar el enlace y ver cómo se va llenando.

## La base de datos

### Qué usamos

**PostgreSQL**, con **Drizzle** para el esquema tipado y las migraciones.

- **En desarrollo y en pruebas: PGlite**, que es PostgreSQL real compilado a
  WebAssembly y corre dentro del proceso. No hay que instalar nada ni levantar
  Docker, y las pruebas usan el mismo motor que producción.
- **En producción: PostgreSQL administrado.** Recomendación: **Neon desde el
  Marketplace de Vercel**, porque el sitio ya vive en Vercel, tiene plan gratuito
  para empezar y se conecta con variables de entorno que Vercel pone solo.
  Alternativa equivalente: Supabase (se usaría solo como Postgres, sin su
  autenticación). El código no cambia entre una y otra.

Por qué Postgres y no algo más simple: unirse a un círculo lleno es una carrera
(dos personas toman el último lugar al mismo tiempo), y las reglas
(`entre 5 y 15 integrantes`, `un solo turno por persona`, `un correo, una
cuenta`) conviene que las haga cumplir la base con restricciones, no solo el
código. Eso es lo que una base relacional hace bien y un almacén de clave-valor
no.

### Convenciones

- Nombres de tablas y columnas en español, como el resto del código.
- Dinero en **centavos enteros** (`bigint`), nunca decimales. La API habla en
  pesos enteros, como el dominio de la app.
- Correo siempre en minúsculas y sin espacios (`normalizarCorreo`), para que
  `Ana@Mail.com ` y `ana@mail.com` sean la misma cuenta.
- Fechas con zona horaria (`timestamptz`) y siempre en UTC.
- Identificadores `uuid` generados por la base.
- Nada de borrado en cascada sobre datos de personas: se anonimiza (ver
  [Privacidad](#privacidad-y-datos-personales)).

### Fase A · lo que se construye ahora

```
cuentas
  id                uuid  pk
  correo            text  único, en minúsculas; null si la cuenta se eliminó
  nombre            text  null hasta que la persona lo escribe (máx. 40)
  creada_en         timestamptz
  ultimo_acceso     timestamptz
  eliminada_en      timestamptz null            (anonimización, no borrado)

codigos_de_verificacion
  id                uuid  pk
  correo            text
  codigo_hash       text  HMAC-SHA256, nunca el código en claro
  intentos          smallint (máx. 5)
  creado_en         timestamptz
  expira_en         timestamptz                 (5 minutos)
  usado_en          timestamptz null
  ip_hash           text                        (para limitar por origen)

sesiones
  id                uuid  pk
  cuenta_id         uuid  → cuentas
  token_hash        text  único, SHA-256 del token; el token solo vive en la cookie
  creada_en, expira_en, revocada_en
  agente            text  (navegador, para mostrar "dónde tienes sesión")

circulos
  id                uuid  pk
  codigo            text  único, aleatorio, es lo que va en el enlace /c/<codigo>
  nombre            text  (máx. 40)
  moneda            text  ('pesos')
  cuota_centavos    bigint  (> 0)
  total_integrantes smallint  (entre 5 y 15)
  estado            text  'formando' | 'completo' | 'cancelado'
  creador_id        uuid  → cuentas
  creado_en, completado_en

integrantes
  circulo_id        uuid  → circulos
  cuenta_id         uuid  → cuentas
  unido_en          timestamptz
  pk (circulo_id, cuenta_id)                    una persona entra una sola vez

consentimientos
  id                uuid  pk
  cuenta_id         uuid  → cuentas
  version           text  versión del aviso de privacidad aceptada (VERSION_DEL_AVISO)
  aceptado_en       timestamptz
  único (cuenta_id, version)                    una fila por versión aceptada

preferencias_de_avisos
  cuenta_id         uuid  pk → cuentas
  recordatorio_aporte, cerca_mi_turno, atraso_del_grupo   boolean

eventos
  id, cuenta_id null, tipo, datos jsonb, creado_en
  solo se agrega, nunca se edita: inicio y cierre de sesión, círculo creado,
  alguien entró, cuenta eliminada
```

Restricciones que hace cumplir la base: correo único y en minúsculas; código de círculo
único; `total_integrantes` entre 5 y 15; `cuota_centavos > 0`; una persona entra
una sola vez a cada círculo. Que un círculo no pase de su número de lugares lo
hace cumplir la transacción de entrada, que bloquea la fila del círculo
(`SELECT … FOR UPDATE`); hay una prueba que lanza varias entradas a la vez y se
corre contra un PostgreSQL real, porque PGlite atiende de una en una y no
demostraría nada.

### Fases siguientes (no se crean todavía)

| Fase | Tablas | Depende de |
|---|---|---|
| B · llaves | `llaves` (cuenta, tipo dispositivo o respaldo, **dirección pública**, creada, revocada) | Pollar en web (W1) |
| C · identidad y recuperación | `identidades` (cuenta, proveedor, referencia, estado: nunca fotos ni INE), `recuperaciones` y `confirmaciones_de_recuperacion` (quién confirmó y cuándo; la espera de 72 horas) | KYC y W2 |
| D · lo que viene de la cadena | `aportes`, `retiros`, `turnos` y `puntajes` como **copia de lectura** que llena un indexador a partir de los contratos. La fuente de verdad sigue siendo la cadena; si la copia y la cadena difieren, manda la cadena | Etapas 1 y 3 |

## Seguridad

### Registro y código por correo

- El código tiene 6 dígitos, se genera con un generador criptográfico y
  **caduca a los 5 minutos**. Se guarda solo su HMAC; si se filtra la base, los
  códigos no sirven.
- **5 intentos por código**; al agotarlos hay que pedir otro. Pedir uno nuevo
  invalida el anterior.
- **Límites:** un envío cada 45 segundos por correo (el mismo contador de la
  pantalla), 5 por hora por correo y 20 por hora por origen. Se cuentan en la
  misma tabla de códigos.
- **No se revela si un correo ya tiene cuenta.** Pedir código responde igual
  siempre, y verificar responde igual ante un código malo o vencido. Quien
  verifica un correo nuevo crea su cuenta en ese momento.
- El envío es una pieza intercambiable (`Enviador`). En desarrollo escribe el
  código en la consola del servidor. **En producción, sin un proveedor
  configurado, el servidor se niega a enviar** y responde que no está
  disponible: igual que las versiones sin servidor de `apps/mobile/src/servicios`,
  falla en vez de aceptar cualquier cosa.

### Sesiones

- Token aleatorio de 32 bytes en una cookie `HttpOnly`, `Secure` y
  `SameSite=Lax`, en el mismo origen que la app (`tuorbita.com.mx`). En producción
  lleva el prefijo `__Host-`.
- En la base solo vive el hash del token. Se puede revocar una sesión o todas.
- Duran 30 días y se renuevan al usarse. Cerrar sesión la revoca en el servidor,
  no solo en el navegador.
- Como la cookie viaja sola, las peticiones que cambian algo exigen `Content-Type:
  application/json` y un `Origin` que sea el sitio.

### Quién puede ver qué

- Un círculo en formación lo ve entero **solo quien está dentro**. Con el enlace
  se ve una vista mínima y pública: nombre del círculo, cuota, cuántas personas
  son, cuántos lugares quedan y el **primer nombre** de quien lo creó. Nunca
  correos de nadie.
- Ninguna respuesta incluye correos ajenos. Los integrantes se ven por nombre.
- El código del enlace es aleatorio y largo, no un nombre adivinable como el del
  ejemplo (`tianguis-del-sabado`).

## Privacidad y datos personales

Con este servidor Órbita empieza a guardar correos y nombres reales. Eso trae
obligaciones que no son técnicas:

- **Aviso de privacidad.** La Ley Federal de Protección de Datos Personales en
  Posesión de los Particulares exige ponerlo a disposición **antes** de recabar
  los datos. No existe todavía. **Antes de abrir el registro al público hace
  falta redactarlo con el despacho legal** y enlazarlo desde la pantalla de
  entrada. Este plan no lo sustituye.
- **Solo lo necesario:** correo y nombre. Nada de INE, selfie ni domicilio
  llega a este servidor; si algún día se usa KYC, queda en el proveedor y aquí
  solo su estado.
- **Eliminar la cuenta.** La persona debe poder pedirlo. Se anonimiza: se borra
  correo y nombre y se conserva lo mínimo para que un círculo no quede
  incoherente. Se implementa en la fase A porque es más fácil hacerlo desde el
  principio que agregarlo después.
- **Registros (logs):** nunca llevan el correo completo, el código ni el
  token. Los correos se muestran enmascarados (`a•••@e•••.mx`).

## La API

Todo bajo `/api`, en JSON, en el mismo dominio que la app.

| Método y ruta | Para qué | Quién |
|---|---|---|
| `POST /api/auth/codigo` | Manda el código por correo | Cualquiera, con límites |
| `POST /api/auth/verificar` | Verifica el código, crea la cuenta si es nueva y abre la sesión | Cualquiera |
| `POST /api/auth/salir` | Cierra la sesión | Con sesión |
| `GET /api/yo` | Mi cuenta (correo, nombre, avisos) | Con sesión |
| `PATCH /api/yo` | Cambiar mi nombre y mis avisos | Con sesión |
| `DELETE /api/yo` | Eliminar mi cuenta | Con sesión |
| `GET /api/circulos` | Mis círculos (en formación y completos) | Con sesión |
| `POST /api/circulos` | Crear un círculo; quien lo crea entra solo | Con sesión |
| `GET /api/circulos/:id` | Detalle de un círculo, si soy integrante | Integrantes |
| `POST /api/circulos/:id/cancelar` | Cancelar un círculo que se está formando | Quien lo creó |
| `GET /api/invitaciones/:codigo` | Vista mínima del círculo al que me invitan | Cualquiera |
| `POST /api/invitaciones/:codigo/entrar` | Entrar al círculo | Con sesión |

Las reglas de validación (cuota, integrantes, nombre, correo) **se importan del
dominio** de la app (`@dominio`), no se copian, igual que hace `apps/app-web`.
Cuando el servidor y la web ya compartan más cosas, ese dominio pasa a
`packages/` (el plan de la web lo prevé).

## Estructura y puesta en marcha

```
backend/
  src/
    app.ts            las rutas
    contrato.ts       los tipos de las respuestas (la web los importa con @api)
    cuentas.ts        crear la cuenta, perfil, avisos, eliminar
    base/             esquema de Drizzle y la conexión (PGlite o Postgres)
    auth/             códigos, sesiones, el enviador
    circulos/         crear, invitar, entrar, cancelar
  drizzle/            migraciones en SQL, versionadas
```

- **Stack:** TypeScript sobre Node, **Hono** para las rutas (corre igual en Node
  y en Vercel), **Zod** para validar lo que llega.
- **Dónde corre.** Como proyecto aparte de Vercel (`orbita-api`), con el mismo
  patrón del sitio: la landing reenvía `/api/*` a él, así el navegador ve un solo
  origen y la cookie de sesión no necesita configuración cruzada. La rama de
  producción sigue siendo `produccion` y se publica con la CLI.
- **Variables de entorno:** `DATABASE_URL`, `SECRETO_DE_CODIGOS` (para el HMAC),
  `RESEND_API_KEY` y `CORREO_REMITENTE` (el envío de códigos). Ninguna entra a git.
- **CI:** un trabajo nuevo, `Servidor`, que corre tipos y pruebas dos veces: en
  PGlite y contra un PostgreSQL 17 de verdad.

## Correrlo

```bash
cd backend
npm install
npm run dev          # http://127.0.0.1:8787, con la base en .pglite/
npm test             # pruebas en PGlite
npm run typecheck
npm run db:generar   # después de cambiar src/base/esquema.ts
npm run db:migrar    # aplica las migraciones a DATABASE_URL
npm run limpiar      # borra códigos, sesiones y eventos vencidos en DATABASE_URL
```

`npm run limpiar` aplica los plazos de conservación del aviso de privacidad
(`src/limpieza.ts`: códigos 30 días, sesiones vencidas o cerradas 90, eventos de
cuentas eliminadas 24 meses; son propuestas por confirmar). Hay que programarlo
una vez al día en cuanto el servidor esté desplegado.

En desarrollo el código por correo se escribe en la consola del servidor. Para
probar contra un Postgres real:

```bash
docker run -d --name orbita-pg -p 127.0.0.1:54329:5432 \
  -e POSTGRES_PASSWORD=prueba -e POSTGRES_DB=orbita_prueba postgres:17-alpine
URL_POSTGRES_DE_PRUEBA=postgres://postgres:prueba@127.0.0.1:54329/orbita_prueba \
  npm test -- --no-file-parallelism
```

## Fases del servidor

| | Fase | Avanza cuando |
|---|---|---|
| A | Cuentas, sesiones, círculos e invitaciones (este corte) | Una persona se registra con su correo, crea un círculo, otra entra por el enlace y las dos lo ven llenarse, todo con datos de la base |
| B | Llaves: guardar la dirección pública que crea Pollar | W1 funcionando |
| C | Identidad y recuperación por el grupo | KYC elegido y W2 |
| D | Lectura de la cadena: aportes, turnos, retiros y puntaje | Contratos de la Etapa 1 en testnet |

## Lo que necesito de ti para llegar a producción

El servidor se construye y se prueba completo en local sin nada de esto. Para
que el registro funcione en tuorbita.com.mx hacen falta cosas que solo tú puedes
abrir o decidir:

1. **Una base PostgreSQL en producción.** Recomendado: Neon desde el Marketplace
   de Vercel. Es una cuenta nueva y, pasado el plan gratuito, un costo.
2. **Una cuenta de Resend** para mandar el código por correo (tiene un plan
   gratuito para empezar). Hay que verificar el dominio
   `tuorbita.com.mx` agregando unos registros DNS en Hostinger (SPF y DKIM) y
   crear una llave de API. Se manda desde algo como `acceso@tuorbita.com.mx`.
   Sin esto, nadie recibe su código. El canal es intercambiable: si más adelante
   se suma WhatsApp, es otro `Enviador`, sin tocar lo demás.
3. **El aviso de privacidad** aprobado por el despacho legal.
4. **Un correo de prueba** propio para recibir códigos reales antes de abrirlo.

## Riesgos y pendientes

- **Testnet.** Mientras no haya opinión legal y auditoría, todo sigue siendo
  testnet y no hay dinero real, aunque ya haya cuentas reales.
- **El registro hace público un servicio con datos personales** que antes no
  existía. Hasta tener el aviso de privacidad, conviene que el registro **no se
  publique** en tuorbita.com.mx, aunque el código ya esté en `main`.
- **Aviso de privacidad.** Pedir o verificar un código exige la versión vigente
  del aviso (`avisoAceptado`), y cada aceptación queda en `consentimientos`.
  Los datos del responsable en `apps/app-web/src/aviso.ts` están en blanco a
  propósito: mientras falte alguno el registro no puede abrirse en producción.
- **Spam de códigos.** Cada correo cuenta contra el límite de Resend y daña la reputación del dominio si se abusa. Los límites de arriba
  ayudan, pero antes de abrir al público hay que sumar una protección contra
  automatización en el formulario.
- **El servidor y la llave.** Cuando llegue la Fase B, el servidor guardará solo
  direcciones públicas. Cualquier cambio que le pida guardar algo secreto se
  rechaza por diseño.
