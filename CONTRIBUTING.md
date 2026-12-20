# Contributing to Órbita

Órbita is a non-custodial **círculo de ahorro** (savings circle): a group of 5
to 15 people contributes a fixed amount every week, and each week one member
receives the whole pot. The money is held by Soroban contracts on Stellar, never
by the platform. Everything runs on **testnet** until there is a written legal
opinion and a contract audit.

This guide explains the tooling you need, how to run, type-check and test every
package, and the rules that apply to every pull request.

## Spanish terms used in the code

| Term | Meaning |
|---|---|
| `círculo de ahorro` | Savings circle: the group, its members and its rules |
| `cuota` | The fixed amount each member contributes every week |
| `aporte` | One weekly contribution |
| `turno` | Payout turn: the week a member receives the pot |
| `garantía` | Collateral locked for a member's position |
| `Fondo de Protección` | Protection Fund: covers part of a missed contribution |
| `reputación` | Non-transferable on-chain score (0–1000) and debt history |
| `despliegues` | Deployments: contract addresses saved by the deploy script |
| `pruebas` | Tests |
| `PESOS` | Test token on testnet; it has no value |

## Requirements

- **Node.js 22.13 or newer.** CI uses Node 24. The mobile app, the web app and
  the backend need it.
- **Rust stable with the `wasm32v1-none` target** for the contracts:

  ```bash
  rustup toolchain install stable --profile minimal --target wasm32v1-none
  ```

- **Stellar CLI 28.1.0** to build contract WebAssembly. CI downloads the release
  binary and checks its pinned `sha256`.
- **PostgreSQL 17 (optional).** Development and tests run on PGlite, an
  in-process PostgreSQL, so no database server is needed. A real PostgreSQL is
  used only for the concurrency test in `backend`.
- **Python 3 (optional)**, or any static file server, to preview
  `apps/landing`.

## Repository layout

| Folder | Contents |
|---|---|
| `apps/mobile` | Mobile app for Android and iOS (Expo + TypeScript) |
| `apps/app-web` | Web app (Vite + React + TypeScript) |
| `apps/landing` | Static landing page (HTML, CSS and JavaScript; no build step) |
| `backend` | API server (Hono + Drizzle + PostgreSQL/PGlite) |
| `contracts` | Cargo workspace with the four Soroban contracts |

Each package is installed on its own. There is no `package.json` at the
repository root.

## Install, run and check

Run commands from the repository root unless a section says otherwise. CI uses
`npm ci`; use `npm install` only when you change dependencies.

### Mobile app (`apps/mobile`)

```bash
cd apps/mobile
npm ci
npm run typecheck    # TypeScript, no emit
npm test             # Jest (jest-expo)
npm start            # Expo dev server; press "a" for Android, "i" for iOS
npm run android      # Expo on a connected Android device or emulator
npm run ios          # Expo on an iOS simulator (macOS)
```

The mobile app does not need the backend to run its tests. Domain logic lives in
`apps/mobile/src/domain` and is shared with the web app and the backend.

### Web app (`apps/app-web`)

The web app sends `/api` requests to the backend on port 8787, so start the
backend first (see [Backend](#backend)).

```bash
cd apps/app-web
npm ci
npm run dev            # http://127.0.0.1:5174/app/
npm run typecheck
npm test               # Vitest
npm run build          # typecheck + production bundle in dist/
npm run build:landing  # build, then copy dist/ to apps/landing/app/
```

- `npm run dev` and `npm run preview` bind to `127.0.0.1` on fixed ports
  (5174 and 5175).
- `build:landing` uses POSIX `rm` and `cp`; on Windows, run it from Git Bash or
  WSL.
- Production builds show a closed-registration notice unless
  `VITE_REGISTRO=abierto` is set. Do not set it in a pull request; opening
  registration requires the backend, email delivery and the privacy notice (see
  [`docs/plan-backend.md`](docs/plan-backend.md)).

### Landing page (`apps/landing`)

The landing page has no dependencies and no build step.

```bash
node --test apps/landing/calculo.test.js               # calculator tests
python3 -m http.server 8123 --directory apps/landing  # preview at http://localhost:8123
```

- The calculator in `apps/landing/calculo.js` repeats the fees from
  `apps/mobile/src/domain/`. If fees change in the app, update `calculo.js` and
  its test.
- Never push to the `produccion` branch: it is the Vercel production branch for
  `tuorbita.com.mx`. Publishing is done only with the Vercel CLI
  (`npx vercel --prod` from `apps/landing`, from a machine with access to the Vercel project).

### Backend (`backend`)

```bash
cd backend
npm ci
npm run typecheck
npm test             # Vitest on PGlite
npm run dev          # http://127.0.0.1:8787, database in backend/.pglite/
```

In development, the sign-in code is printed in the server console. Without a
session, `GET /api/yo` returns `401`; that is expected.

Real PostgreSQL concurrency test (optional; CI runs it against PostgreSQL 17):

```bash
docker run -d --name orbita-pg -p 127.0.0.1:54329:5432 \
  -e POSTGRES_PASSWORD=prueba -e POSTGRES_DB=orbita_prueba postgres:17-alpine
URL_POSTGRES_DE_PRUEBA=postgres://postgres:prueba@127.0.0.1:54329/orbita_prueba \
  npm test -- --no-file-parallelism
```

Database scripts:

```bash
npm run db:generar   # generate a migration after editing src/base/esquema.ts (schema)
npm run db:migrar    # apply migrations to DATABASE_URL
npm run limpiar      # delete expired codes, sessions and events in DATABASE_URL
```

Environment variables are described in
[`docs/plan-backend.md`](docs/plan-backend.md): `DATABASE_URL`,
`SECRETO_DE_CODIGOS`, `RESEND_API_KEY`, `CORREO_REMITENTE`, plus the testnet
variables (`RED`, `STELLAR_RPC_URL`, `STELLAR_HORIZON_URL`,
`CONTRATO_CIRCULO`, `CONTRATO_PESOS`, `PESOS_EMISOR`,
`PESOS_EMISOR_SECRETO`). Never commit `.env` files.

### Contracts (`contracts`)

```bash
cd contracts
cargo test --workspace --locked   # unit tests for the four contracts
stellar contract build            # build contract WebAssembly
```

- **Always build with `stellar contract build`, never with `cargo build`.**
  `soroban-sdk` 28 refuses to compile unless the Stellar CLI invokes it, because
  the CLI runs a post-processing step that plain Cargo does not.
- On Windows, `cargo test` rewrites files under
  `contracts/contracts/*/test_snapshots/`. Do not commit those changes; restore
  them with `git checkout -- contracts/contracts`.
- **Do not change contract logic** in `contracts/contracts/*/src/lib.rs`. It is
  maintained by the core team, and pull requests that modify it will not be
  merged.
- `contracts/scripts/testnet.sh` deploys a fresh `PESOS` test token and the four
  contracts to testnet, and saves the addresses in
  `contracts/despliegues/testnet.json`. Each run creates new contracts. Test
  keys live in the Stellar CLI configuration, never in the repository.
- Deployment details and the risk rules are in
  [`contracts/README.md`](contracts/README.md).

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull
request and on every push to `main`:

| Job | What it runs |
|---|---|
| App (TypeScript) | `apps/mobile`: `npm ci`, `npm run typecheck`, `npm test` |
| Servidor (TypeScript) | `backend`: `npm ci`, `npm run typecheck`, `npm test` (PGlite), then `npm test -- --no-file-parallelism` against PostgreSQL 17 with `URL_POSTGRES_DE_PRUEBA` |
| Contratos (Soroban) | `contracts`: Rust with `wasm32v1-none`, Stellar CLI 28.1.0 (checksum pinned), `cargo test --workspace --locked`, `stellar contract build` |

CI must be green before a pull request can be merged.

## Branch and pull request rules

- Branch from `main` and open the pull request against `main`.
- One issue per pull request. Reference the issue in the description
  (`Closes #N` or `Refs #N`).
- Keep the diff focused on the issue. Do not mix unrelated refactors, formatting
  changes or fixes.
- Run the checks for every package you touched (see the table above) and paste
  the results in the pull request description.
- Say which operating system you used when a command can behave differently
  between systems (for example, the snapshot files that `cargo test` rewrites on
  Windows).
- Never push to the `produccion` branch.
- Disclose AI assistance in the pull request description if you used an AI tool,
  and make sure you understand every line you submit.
- Never commit secrets, `.env` files, test keys or personal data (emails, names,
  phone numbers).

## Product language rules

These rules apply to code, comments, UI text and public documentation.

**Banned product terms.** The README's
[Restricciones de lenguaje](README.md#restricciones-de-lenguaje) lists four
terms that must never be used: the informal names for rotating savings groups,
the term for a savings-and-loan cooperative, and the word for insurance. Say
**círculo de ahorro** (savings circle) instead, and describe the Protection Fund
as a contingency fund, never as insurance.

**User-facing language.** On any screen, the person using the app never sees
the words *wallet*, *gas*, *XLM* or *seed phrase*. Users see pesos, a wheel with
each member's turn, and a button. Keep network and infrastructure terms in code,
developer documentation and internal logs.

**Privacy and secrets.** Never log personal data (emails, names) or secrets
(keys, tokens, verification codes). Emails in logs are masked (`a•••@e•••.mx`).
Money is stored in integer cents (`centavos`), never decimals (see
[`docs/plan-backend.md`](docs/plan-backend.md)).

**Language of the code.** Table names, columns, identifiers and comments are in
Spanish. Keep new code consistent with the existing names, and explain Spanish
domain terms in English documentation.

**Documentation map.** [`docs/README.md`](docs/README.md) lists the technical
documents, [`docs/roadmap.md`](docs/roadmap.md) describes the staged plan, and
[`docs/plan-backend.md`](docs/plan-backend.md) and
[`docs/plan-app-web.md`](docs/plan-app-web.md) describe the server and the web
app.
