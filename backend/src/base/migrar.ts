// Aplica las migraciones a la base de DATABASE_URL: `npm run db:migrar`.
import { migrarPostgres } from './conexion';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL.');
  process.exit(1);
}
await migrarPostgres(url);
console.log('Migraciones aplicadas.');
