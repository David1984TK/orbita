// Conexión a la base. Es PostgreSQL en todos lados:
//  - con DATABASE_URL, el Postgres administrado de producción;
//  - sin ella, PGlite (Postgres real dentro del proceso): en memoria para las
//    pruebas y en una carpeta local para desarrollar.

import { fileURLToPath } from 'node:url';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as esquema from './esquema';

export type Base = PgDatabase<PgQueryResultHKT, typeof esquema>;

export type Conexion = {
  db: Base;
  cerrar(): Promise<void>;
};

const CARPETA_DE_MIGRACIONES = fileURLToPath(new URL('../../drizzle', import.meta.url));

type Opciones = {
  /** Cadena de conexión de Postgres. Si falta, se usa PGlite. */
  url?: string;
  /** Carpeta donde PGlite guarda los datos. Si falta, vive en memoria. */
  carpetaLocal?: string;
};

export async function abrirBase(opciones: Opciones = {}): Promise<Conexion> {
  if (opciones.url) {
    const { Pool } = await import('pg');
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const pool = new Pool({ connectionString: opciones.url, max: 5 });
    return { db: drizzle(pool, { schema: esquema }), cerrar: () => pool.end() };
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const cliente = new PGlite(opciones.carpetaLocal);
  const db = drizzle(cliente, { schema: esquema });
  await migrate(db, { migrationsFolder: CARPETA_DE_MIGRACIONES });
  return { db, cerrar: () => cliente.close() };
}

/** Aplica las migraciones pendientes a un Postgres real (`npm run db:migrar`). */
export async function migrarPostgres(url: string): Promise<void> {
  const { Pool } = await import('pg');
  const { drizzle } = await import('drizzle-orm/node-postgres');
  const { migrate } = await import('drizzle-orm/node-postgres/migrator');
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool, { schema: esquema }), { migrationsFolder: CARPETA_DE_MIGRACIONES });
  } finally {
    await pool.end();
  }
}
