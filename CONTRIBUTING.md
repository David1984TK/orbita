# Contribuir a Órbita

Gracias por tu interés en Órbita, una app de ahorro colaborativo para
trabajadores informales en Latinoamérica, construida sobre Stellar y Soroban.
El dinero de cada círculo lo retiene un contrato, nunca la plataforma.

Todo el proyecto corre en **testnet**. No despliegues nada en mainnet ni
trabajes con dinero real: eso requiere antes una opinión legal por escrito y
una auditoría de los contratos (ver el [README](README.md) y el
[roadmap](docs/roadmap.md)).

## Requisitos

- **Node.js 22.13 o superior** (lo exigen Expo/React Native y el backend;
  el backend lo declara en `engines`).
- **Rust** con el target `wasm32v1-none`, solo si vas a tocar los contratos:
  `rustup target add wasm32v1-none`.
- **CLI de Stellar**, solo para compilar los contratos
  ([guía de instalación](https://developers.stellar.org/docs/tools/cli)).
- **PostgreSQL es opcional** para desarrollar: el backend usa PGlite
  (PostgreSQL compilado a WebAssembly) en local y en las pruebas. Solo
  necesitas un PostgreSQL real si quieres correr la suite del servidor contra
  él, como hace CI.
- Git y una cuenta de GitHub.

No hay workspace en la raíz: cada paquete se instala por separado con
`npm install` dentro de su carpeta.

## Estructura

| Carpeta | Qué es |
|---|---|
| `apps/mobile` | App móvil (Expo + React Native + TypeScript), Android e iOS |
| `apps/app-web` | App web (React + Vite + TypeScript), se publica en `tuorbita.com.mx/app` |
| `apps/landing` | Página de promoción estática (HTML, CSS y JS sin compilación) |
| `backend` | Servidor (Hono + Drizzle + PostgreSQL/PGlite); nunca guarda llaves de usuarios |
| `contracts` | Cuatro contratos Soroban en Rust: `circulo`, `garantia`, `reputacion`, `fondo` |
| `docs` | Documentación técnica y planes |
| `design` | Logo, marca y capturas |

Las reglas del dominio compartidas viven, por ahora, en
`apps/mobile/src/domain`; la app web las importa desde ahí. No las copies a
otro paquete: si cambian, cambia la fuente.

## Correr, revisar tipos y probar cada paquete

### App móvil (`apps/mobile`)

```bash
cd apps/mobile
npm install
npm start            # Expo; luego "a" para Android o "i" para iOS
npm run android      # Expo directo en Android
npm run ios          # Expo directo en iOS
npm run typecheck    # tsc --noEmit
npm test             # Jest: pruebas de la lógica del dominio
```

### App web (`apps/app-web`)

Necesita el servidor corriendo primero, porque Vite le pasa lo que va a
`/api` para que web y API compartan origen y la cookie de sesión funcione.
En desarrollo, el código de acceso por correo aparece en la consola del
servidor. Detalle en [`apps/app-web/README.md`](apps/app-web/README.md).

```bash
cd backend && npm install && npm run dev   # en una terminal, puerto 8787
cd apps/app-web
npm install
npm run dev          # http://127.0.0.1:5174/app/
npm run typecheck
npm test             # Vitest
npm run build        # tsc --noEmit && vite build, salida en dist/
```

`npm run build:landing` compila la app y la copia a `apps/landing/app/`
para publicarla junto con la landing. Publicar es tarea de quien mantiene
el proyecto; no lo hagas desde un PR.

### Landing (`apps/landing`)

Es estática: sin dependencias y sin paso de compilación.

```bash
python3 -m http.server 8123 --directory apps/landing  # http://localhost:8123
node --test apps/landing/calculo.test.js              # cuentas de la calculadora
```

La calculadora de `apps/landing/calculo.js` repite las comisiones de
`apps/mobile/src/domain/`: si cambian en la app, hay que cambiarlas ahí y
actualizar sus pruebas.

> **Nunca hagas push a la rama `produccion`.** Es la rama de producción del
> proyecto en Vercel y publicaría la raíz del repositorio, dejando
> `tuorbita.com.mx` en 404. Los pushes a `main` y los PR solo crean versiones
> de prueba; producción cambia únicamente con `npx vercel --prod` desde
> `apps/landing`, y eso lo hace quien mantiene el proyecto.

### Backend (`backend`)

```bash
cd backend
npm install
npm run dev          # http://127.0.0.1:8787, con la base local en .pglite/
npm run typecheck
npm test             # Vitest sobre PGlite
npm run db:generar   # genera la migración tras cambiar src/base/esquema.ts
npm run db:migrar    # aplica las migraciones a DATABASE_URL
npm run limpiar      # borra códigos, sesiones y eventos vencidos en DATABASE_URL
```

En local no necesitas configurar nada: sin `DATABASE_URL` usa PGlite. Las
variables de entorno de producción (`DATABASE_URL`, `SECRETO_DE_CODIGOS`,
`RESEND_API_KEY`, `CORREO_REMITENTE`, entre otras) nunca entran a git; el
detalle está en [`docs/plan-backend.md`](docs/plan-backend.md).

Para correr las pruebas contra un PostgreSQL real, como en CI, define
`URL_POSTGRES_DE_PRUEBA` apuntando a una base de prueba local y corre
`npm test -- --no-file-parallelism`.

### Contratos (`contracts`)

```bash
cd contracts
cargo test               # pruebas de los cuatro contratos
stellar contract build   # compila los contratos Soroban
```

Compila **siempre con `stellar contract build`, nunca con `cargo build`**:
`soroban-sdk` se niega a compilar si no lo invoca el CLI de Stellar, porque
el CLI hace un postproceso que `cargo` solo no hace. Los contratos son solo
para testnet; el detalle está en
[`contracts/README.md`](contracts/README.md).

## Reglas de lenguaje del producto

Estas reglas aplican al código, a la interfaz y a cualquier material
público. No son preferencias de estilo: sostienen el encuadre legal del
proyecto (auto-custodia, sin captación de recursos).

| Nunca | Por qué |
|---|---|
| "tanda", "cundina" | Cargan el estigma de las advertencias de Condusef y evocan el modelo de organizador que junta el dinero |
| "caja de ahorro" | Término con connotación regulatoria específica (sociedades cooperativas de ahorro y préstamo) |
| "seguro" | Actividad regulada. El Fondo de Protección es un fondo de contingencia, y así debe describirse |

Se dice **círculo de ahorro**: un acuerdo entre pares ejecutado por
software que ninguna de las partes puede alterar.

Además:

- En las pantallas que ve la persona usuaria no aparecen las palabras
  *wallet*, *frase semilla*, *gas* ni *XLM*: ve pesos, una rueda con el
  turno de cada quien y un botón. Toda comisión se muestra desglosada antes
  de confirmar, nunca después.
- La auto-custodia no es negociable: ni Órbita ni un proveedor pueden mover
  el dinero de una persona por su cuenta, y el servidor nunca guarda llaves
  de usuarios.
- Órbita no paga rendimiento a sus usuarios: la garantía se devuelve íntegra
  y nada más. El rendimiento de las garantías va al Fondo de Protección, que
  Órbita no puede retirar.

## Ramas y pull requests

1. Busca primero si ya hay un issue abierto para lo que quieres hacer; si no
   lo hay, abre uno y describe el cambio antes de programarlo.
2. Trabaja en una rama tuya a partir de `main`, con un nombre corto que diga
   qué hace (por ejemplo `docs/contributing` o `fix/turno-semana`).
3. **Un issue por PR.** Cambios chicos y enfocados se revisan y se fusionan;
   un PR que mezcla temas espera.
4. Los PR van contra `main` y **CI debe pasar**. CI
   ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) corre en cada
   push a `main` y en cada PR: tipos y pruebas de la app móvil, tipos y
   pruebas del servidor (en PGlite y contra PostgreSQL real), y
   `cargo test` más `stellar contract build` de los contratos. Corre
   localmente las pruebas del paquete que tocaste antes de abrir el PR.
5. En la descripción del PR enlaza el issue que resuelve (por ejemplo
   `Closes #27`), explica qué cambia y qué probaste, con el comando y su
   resultado. Si el cambio es visual, agrega capturas.
6. No incluyas secretos, llaves, variables de entorno reales ni datos de
   personas reales en código, pruebas o capturas. Usa datos de prueba.

Si tu PR toca comisiones o reglas del dominio, revisa también la copia de la
calculadora en la landing; si toca el esquema del backend, incluye la
migración generada con `npm run db:generar`.
