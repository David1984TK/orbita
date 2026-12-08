// Lo que cambia según dónde se abrió Órbita. En el navegador la llave se puede
// perder (ver docs/plan-app-web.md), así que la app necesita saber si está
// instalada en la pantalla de inicio y si la abrieron dentro de otra app.

/** Órbita se abrió desde el ícono de la pantalla de inicio. */
export function estaInstalada(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

/**
 * La página se abrió dentro de otra app (WhatsApp, Facebook, Instagram) y no en
 * Safari o Chrome. Ahí los datos se guardan aparte y una llave creada ahí se
 * perdería. Para probarlo en una computadora: agregar `?integrado=1` al enlace.
 */
export function esNavegadorIntegrado(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('integrado') === '1') return true;
  return /WhatsApp|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent);
}

export function esIPhone(): boolean {
  return typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
}
