// Borra lo vencido en la base de DATABASE_URL: `npm run limpiar`. Ver src/limpieza.ts.
import { leerConfig } from '../config';
import { limpiarVencidos } from '../limpieza';
import { abrirBase } from './conexion';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL.');
  process.exit(1);
}
const { db, cerrar } = await abrirBase({ url });
try {
  const resultado = await limpiarVencidos({ db, config: leerConfig(), enviador: { enviarCodigo: async () => {} }, cadena: { leerCirculo: async () => null }, grifo: null, ahora: () => new Date() });
  console.log(`Limpieza: ${resultado.codigos} códigos, ${resultado.sesiones} sesiones, ${resultado.eventos} eventos.`);
} finally {
  await cerrar();
}
