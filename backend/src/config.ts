// Lo que cambia entre desarrollo y producción, leído de las variables de
// entorno. En producción lo que falta es un error al arrancar, no un valor por
// omisión: un secreto de ejemplo en producción sería peor que no arrancar.

export type Config = {
  entorno: 'desarrollo' | 'produccion' | 'prueba';
  /** Para firmar los códigos por correo (HMAC). */
  secretoDeCodigos: string;
  /** Orígenes desde los que el navegador puede llamar a la API. */
  origenesPermitidos: string[];
  /** Dirección pública del sitio, para armar los enlaces de invitación. */
  urlPublica: string;
  /** Ruta de la app web dentro del sitio. */
  rutaDeLaApp: string;
  /** Red de Stellar a la que apunta el servidor. Por ahora solo existe testnet. */
  red: 'testnet' | 'mainnet';
  /** El grifo solo puede encenderse si la red se declaró (en producción, `RED` explícita). */
  grifoPermitido: boolean;
  /** Cuántos PESOS de prueba da el grifo y cada cuánto (solo testnet). */
  pesosDelGrifo: number;
  /** Datos públicos de la red (de contracts/despliegues/testnet.json). */
  stellar: {
    urlRpc: string;
    urlHorizon: string;
    contratoCirculo: string;
    contratoPesos: string;
    emisorDePesos: string;
    codigoDePesos: string;
  };
};

export const PESOS_DEL_GRIFO = 10_000;
export const ESPERA_DEL_GRIFO_MS = 24 * 60 * 60 * 1000;

// Direcciones del despliegue en testnet (contracts/despliegues/testnet.json).
// Son públicas; se pueden sobrescribir con variables de entorno al redesplegar.
const TESTNET = {
  urlRpc: 'https://soroban-testnet.stellar.org',
  urlHorizon: 'https://horizon-testnet.stellar.org',
  contratoCirculo: 'CBWJYOZ4VV4MEVGWMZ2O6WTSPWAWIYH2K6XOMLVVGRVRBU6BO24HEEER',
  contratoPesos: 'CCZVCB64KK6ANISHLCZGODO5UM7UZK5YHR4TB57QBCIFN26JP3I2PYRA',
  emisorDePesos: 'GBBMGMWK3BZMFLS2B2DMBFIVS4M7RM7YBI3J3MZSI6O7IS7TKZJCENLT',
  codigoDePesos: 'PESOS',
};

const leerRed = (env: NodeJS.ProcessEnv): Config['red'] => (env.RED === 'mainnet' ? 'mainnet' : 'testnet');

function leerStellar(env: NodeJS.ProcessEnv): Config['stellar'] {
  return {
    urlRpc: env.STELLAR_RPC_URL ?? TESTNET.urlRpc,
    urlHorizon: env.STELLAR_HORIZON_URL ?? TESTNET.urlHorizon,
    contratoCirculo: env.CONTRATO_CIRCULO ?? TESTNET.contratoCirculo,
    contratoPesos: env.CONTRATO_PESOS ?? TESTNET.contratoPesos,
    emisorDePesos: env.PESOS_EMISOR ?? TESTNET.emisorDePesos,
    codigoDePesos: TESTNET.codigoDePesos,
  };
}

export function leerConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const entorno = env.ENTORNO === 'produccion' ? 'produccion' : env.ENTORNO === 'prueba' ? 'prueba' : 'desarrollo';

  if (entorno === 'produccion') {
    const secreto = env.SECRETO_DE_CODIGOS ?? '';
    if (secreto.length < 32) throw new Error('SECRETO_DE_CODIGOS debe tener al menos 32 caracteres.');
    const urlPublica = env.URL_PUBLICA ?? '';
    if (!urlPublica.startsWith('https://')) throw new Error('URL_PUBLICA debe ser una dirección https.');
    return {
      entorno,
      secretoDeCodigos: secreto,
      origenesPermitidos: [new URL(urlPublica).origin, ...(env.ORIGENES_PERMITIDOS?.split(',').map((o) => o.trim()).filter(Boolean) ?? [])],
      urlPublica,
      rutaDeLaApp: '/app',
      red: leerRed(env),
      // Falla cerrado: en producción sin RED explícita no hay grifo.
      grifoPermitido: env.RED === 'testnet',
      pesosDelGrifo: PESOS_DEL_GRIFO,
      stellar: leerStellar(env),
    };
  }

  return {
    entorno,
    secretoDeCodigos: env.SECRETO_DE_CODIGOS ?? 'secreto-solo-para-desarrollo-y-pruebas',
    // ORIGENES_PERMITIDOS suma orígenes locales, p. ej. p1.localhost:5174 … p5.localhost:5174
    // para probar con cinco personas en cinco navegadores aislados.
    origenesPermitidos: [
      'http://127.0.0.1:5174',
      'http://localhost:5174',
      ...(env.ORIGENES_PERMITIDOS?.split(',').map((o) => o.trim()).filter(Boolean) ?? []),
    ],
    urlPublica: env.URL_PUBLICA ?? 'http://127.0.0.1:5174',
    rutaDeLaApp: '/app',
    red: leerRed(env),
    grifoPermitido: true,
    pesosDelGrifo: PESOS_DEL_GRIFO,
    stellar: leerStellar(env),
  };
}
