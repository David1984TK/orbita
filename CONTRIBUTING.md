# Contributing to Órbita

Thanks for your interest in Órbita, a collaborative savings app for informal
workers in Latin America, built on Stellar and Soroban. Each circle's money
is held by a contract, never by the platform. Spanish terms used in the code
are explained the first time they appear below.

Everything in this project runs on **testnet**. Do not deploy anything to
mainnet or work with real money: that first requires a written legal opinion
and an audit of the contracts (see the [README](README.md) and the
[roadmap](docs/roadmap.md)).

## Requirements

- **Node.js 22.13 or newer** (required by Expo/React Native and the backend;
  the backend declares it in `engines`).
- **Rust** with the `wasm32v1-none` target, only if you touch the contracts:
  `rustup target add wasm32v1-none`.
- **Stellar CLI**, only to build the contracts
  ([install guide](https://developers.stellar.org/docs/tools/cli)).
- **PostgreSQL is optional** for development: the backend uses PGlite
  (PostgreSQL compiled to WebAssembly) locally and in tests. You only need a
  real PostgreSQL to run the server suite against it, as CI does.
- Git and a GitHub account.

There is no root workspace: each package is installed separately with
`npm install` inside its own folder.

## Layout

| Folder | What it is |
|---|---|
| `apps/mobile` | Mobile app (Expo + React Native + TypeScript), Android and iOS |
| `apps/app-web` | Web app (React + Vite + TypeScript), published at `tuorbita.com.mx/app` |
| `apps/landing` | Static promotional page (plain HTML, CSS and JS, no build step) |
| `backend` | Server (Hono + Drizzle + PostgreSQL/PGlite); never stores user keys |
| `contracts` | Four Soroban contracts in Rust: `circulo` (circle), `garantia` (guarantee), `reputacion` (reputation), `fondo` (fund) |
| `docs` | Technical documentation and plans |
| `design` | Logo, brand and screenshots |

The shared domain rules live, for now, in `apps/mobile/src/domain`; the web
app imports them from there. Do not copy them into another package: if they
change, change the source.

## Run, type-check and test each package

### Mobile app (`apps/mobile`)

```bash
cd apps/mobile
npm install
npm start            # Expo; then "a" for Android or "i" for iOS
npm run android      # Expo directly on Android
npm run ios          # Expo directly on iOS
npm run typecheck    # tsc --noEmit
npm test             # Jest: domain logic tests
```

### Web app (`apps/app-web`)

It needs the server running first, because Vite proxies `/api` so the web app
and the API share an origin and the session cookie works. In development, the
email access code appears in the server console. Details in
[`apps/app-web/README.md`](apps/app-web/README.md).

```bash
cd backend && npm install && npm run dev   # in one terminal, port 8787
cd apps/app-web
npm install
npm run dev          # http://127.0.0.1:5174/app/
npm run typecheck
npm test             # Vitest
npm run build        # tsc --noEmit && vite build, output in dist/
```

`npm run build:landing` builds the app and copies it into `apps/landing/app/`
so it can be published together with the landing page. Publishing is the
maintainer's job; do not do it from a PR.

### Landing page (`apps/landing`)

It is static: no dependencies and no build step.

```bash
python3 -m http.server 8123 --directory apps/landing  # http://localhost:8123
node --test apps/landing/calculo.test.js              # calculator math checks
```

The calculator in `apps/landing/calculo.js` repeats the fees from
`apps/mobile/src/domain/`: if they change in the app, change them there too
and update its tests.

> **Never push to the `produccion` branch.** It is the project's production
> branch on Vercel and would publish the repository root, leaving
> `tuorbita.com.mx` returning 404. Pushes to `main` and PRs only create
> preview deployments; production changes only with `npx vercel --prod` from
> `apps/landing`, and the maintainer does that.

### Backend (`backend`)

```bash
cd backend
npm install
npm run dev          # http://127.0.0.1:8787, local database in .pglite/
npm run typecheck
npm test             # Vitest on PGlite
npm run db:generar   # generate the migration after changing src/base/esquema.ts
npm run db:migrar    # apply migrations to DATABASE_URL
npm run limpiar      # delete expired codes, sessions and events in DATABASE_URL
```

Locally you do not need to configure anything: without `DATABASE_URL` it uses
PGlite. Production environment variables (`DATABASE_URL`,
`SECRETO_DE_CODIGOS`, `RESEND_API_KEY`, `CORREO_REMITENTE`, among others)
never go into git; details are in
[`docs/plan-backend.md`](docs/plan-backend.md).

To run the tests against a real PostgreSQL, as CI does, set
`URL_POSTGRES_DE_PRUEBA` to a local test database and run
`npm test -- --no-file-parallelism`.

### Contracts (`contracts`)

```bash
cd contracts
cargo test               # tests for the four contracts
stellar contract build   # build the Soroban contracts
```

Always build with **`stellar contract build`, never `cargo build`**:
`soroban-sdk` refuses to compile unless the Stellar CLI invokes it, because
the CLI does post-processing that plain `cargo` does not. The contracts are
testnet-only; details are in [`contracts/README.md`](contracts/README.md).
Do not change contract logic in `contracts/contracts/*/src/lib.rs`; it is
maintained by the core team and PRs that modify it will not be merged.

## Product language rules

These rules apply to code, the interface and any public material. They are
not style preferences: they support the project's legal framing
(self-custody, no taking of deposits). In short: always say **savings
circle** (*círculo de ahorro*), an agreement between peers executed by
software that neither party can alter, and never use the informal or
regulated terms the README lists as forbidden.

Also:

- Screens the user sees never show crypto jargon: the user sees pesos, a
  wheel with each person's turn, and a button. Every fee is shown itemized
  before confirming, never after.
- Self-custody is non-negotiable: neither Órbita nor any provider can move a
  person's money on their own, and the server never stores user keys.
- Órbita pays no yield to its users: the guarantee is returned in full and
  nothing more. Yield on guarantees goes to the Protection Fund
  (*Fondo de Protección*), which Órbita cannot withdraw.

## Branches and pull requests

1. First check whether an open issue already covers what you want to do; if
   not, open one and describe the change before coding it.
2. Work on your own branch from `main`, with a short name that says what it
   does (for example `docs/contributing` or `fix/turno-semana`).
3. **One issue per PR.** Small, focused changes get reviewed and merged; a PR
   that mixes topics waits.
4. PRs target `main` and **CI must pass**. CI
   ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every
   push to `main` and every PR: mobile app types and tests, server types and
   tests (on PGlite and against real PostgreSQL), and `cargo test` plus
   `stellar contract build` for the contracts. Run the tests of the package
   you touched locally before opening the PR.
5. In the PR description, link the issue it resolves (for example
   `Closes #27`), explain what changes and what you tested, with the command
   and its result. If the change is visual, add screenshots.
6. Do not include secrets, keys, real environment variables or real people's
   data in code, tests or screenshots. Use test data.

If your PR touches fees or domain rules, also check the landing calculator
copy; if it touches the backend schema, include the migration generated with
`npm run db:generar`.
