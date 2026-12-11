// Los datos del responsable que aparecen en el aviso de privacidad simplificado.
//
// Son `null` hasta que se completen con lo que apruebe el abogado (ver
// docs/aviso-de-privacidad-borrador.md). Mientras falte uno, el registro NO se
// puede abrir en producción aunque se compile con VITE_REGISTRO=abierto: sin
// responsable, domicilio, medio para derechos ARCO y aviso integral publicado no
// hay aviso de privacidad, y sin aviso no se pide ningún dato.

export type DatosDelAviso = {
  razonSocial: string | null;
  domicilio: string | null;
  /** Correo u otro medio para ejercer derechos ARCO. */
  medioArco: string | null;
  /** Dirección donde está publicado el aviso integral. */
  urlIntegral: string | null;
};

export const DATOS_DEL_AVISO: DatosDelAviso = {
  razonSocial: null,
  domicilio: null,
  medioArco: null,
  urlIntegral: null,
};

export const avisoCompleto = (d: DatosDelAviso = DATOS_DEL_AVISO): boolean =>
  Object.values(d).every((v) => typeof v === 'string' && v.trim().length > 0 && !v.includes('POR COMPLETAR'));
