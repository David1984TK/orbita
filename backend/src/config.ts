// Lo que cambia entre desarrollo y producción, leído de las variables de
// entorno. En producción lo que falta es un error al arrancar, no un valor por
// omisión: un secreto de ejemplo en producción sería peor que no arrancar.

export type Config = {
  entorno: 'desarrollo' | 'produccion' | 'prueba';
  /** Para firmar los códigos de WhatsApp (HMAC). */
  secretoDeCodigos: string;
  /** Orígenes desde los que el navegador puede llamar a la API. */
  origenesPermitidos: string[];
  /** Dirección pública del sitio, para armar los enlaces de invitación. */
  urlPublica: string;
  /** Ruta de la app web dentro del sitio. */
  rutaDeLaApp: string;
};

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
    };
  }

  return {
    entorno,
    secretoDeCodigos: env.SECRETO_DE_CODIGOS ?? 'secreto-solo-para-desarrollo-y-pruebas',
    origenesPermitidos: ['http://127.0.0.1:5174', 'http://localhost:5174'],
    urlPublica: env.URL_PUBLICA ?? 'http://127.0.0.1:5174',
    rutaDeLaApp: '/app',
  };
}
