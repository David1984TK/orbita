// ¿Está abierto el registro? Una compilación de producción lo trae cerrado salvo
// que se pida lo contrario con VITE_REGISTRO=abierto Y el aviso de privacidad esté
// completo (src/aviso.ts); en desarrollo siempre está abierto. Se abre cuando
// existan la API desplegada, el envío de códigos por correo y el aviso de
// privacidad aprobado (ver docs/plan-backend.md): sin eso no se le piden datos a nadie.

import { avisoCompleto } from './aviso';

export const REGISTRO_ABIERTO: boolean = import.meta.env.DEV || (import.meta.env.VITE_REGISTRO === 'abierto' && avisoCompleto());
