// ¿Está abierto el registro? Una compilación de producción lo trae cerrado salvo
// que se pida lo contrario con VITE_REGISTRO=abierto; en desarrollo siempre está
// abierto. Se abre cuando existan la API desplegada, el envío de códigos por correo y el
// aviso de privacidad (ver docs/plan-backend.md): sin eso no se le piden datos a nadie.

export const REGISTRO_ABIERTO: boolean = import.meta.env.DEV || import.meta.env.VITE_REGISTRO === 'abierto';
