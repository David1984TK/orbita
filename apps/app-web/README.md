# Órbita en el navegador

La app web de Órbita: las mismas vistas que la app móvil, para quien entra desde
una invitación de WhatsApp sin instalar nada. El plan está en
[`docs/plan-app-web.md`](../../docs/plan-app-web.md).

**Estado:** ya no hay datos de ejemplo. Hay que registrarse con un código
por correo y todo lo que se ve (nombre, círculos, quién entró) sale de la cuenta
de cada persona, a través de la API de [`backend/`](../../backend/).

Lo que depende de los contratos y de la llave (aportar, los turnos, quién va al
día, el historial y el puntaje, recuperar el acceso) muestra un aviso de que
todavía no está activo en lugar de inventar cifras. Crear un círculo, invitar
por enlace, unirse y ver cómo se llena funcionan de punta a punta.

## Correr

Requisitos: Node 22.13 o superior.

Necesita el servidor corriendo (`npm run dev` en `backend/`, puerto 8787): Vite
le pasa lo que va a `/api` para que web y API compartan origen y la cookie de
sesión funcione. En desarrollo el código por correo aparece en la consola del
servidor.

```bash
cd backend && npm install && npm run dev      # en una terminal
cd apps/app-web
npm install
npm run dev         # http://127.0.0.1:5174/app/
npm run typecheck   # revisa los tipos
npm test            # pruebas
npm run build       # compila a dist/
```

## Publicar

La app vive en **tuorbita.com.mx/app**, dentro del mismo proyecto de Vercel que
la landing. Se compila con la base `/app/` y se copia a `apps/landing/app/`
(esa carpeta no va a git):

```bash
cd apps/app-web && npm run build:landing
cd ../landing && npx vercel --prod
```

> **El registro sale cerrado.** Una compilación de producción muestra «Estamos
> abriendo el acceso» en toda ruta de `/app`, sin pedir datos ni llamar a `/api`
> (ver `src/registro.ts`). Se abre compilando con `VITE_REGISTRO=abierto`, y eso
> solo después de desplegar `backend/` con su base de datos y el envío de correos,
> y de publicar el aviso de privacidad (ver «Lo que necesito de ti» en
> [`docs/plan-backend.md`](../../docs/plan-backend.md)).

`apps/landing/vercel.json` manda cualquier ruta de `/app/...` a
`app/index.html` y le pone a la app su propia política de seguridad (CSP).

## Rutas

Todas cuelgan de `/app` (por ejemplo, `/app/grupo`).

| Ruta | Vista |
|---|---|
| `/` | Mi círculo |
| `/turno` | Tu turno |
| `/grupo` | El grupo |
| `/historial` | Mi historial |
| `/circulos` | Mis círculos |
| `/circulos/nuevo` | Nuevo círculo |
| `/circulos/familia-ortiz` | Formando tu círculo |
| `/perfil` | Perfil y seguridad |
| `/c/tianguis-del-sabado` | Invitación que llega por WhatsApp |
| `/entrar` | Entrar (5 pasos) |
| `/recuperar` | Recuperar mi acceso |

Para ver la invitación como si se hubiera abierto dentro de WhatsApp, agrega
`?integrado=1` al enlace.

## Cómo está hecha

- **Vite + React + TypeScript**, con React Router.
- **Las reglas del dominio no se copian.** Comisiones, formato de montos,
  correo y código se importan de `apps/mobile/src/domain` con el alias
  `@dominio`. Cuando exista `packages/`, el alias apuntará ahí.
- **Diseño:** guías de Apple con vidrio (Liquid Glass) solo en lo que flota:
  barra lateral, barra de pestañas, botones de la cabecera, hojas y avisos. El
  contenido va en tarjetas opacas. Con "reducir transparencia" el vidrio se
  vuelve sólido, y con "reducir movimiento" se quitan las animaciones.
- **Marca:** cobalto es el grupo; ámbar es solo lo tuyo (tu turno).
- En pantallas de menos de 900 px, la barra lateral se vuelve una barra de
  pestañas abajo y las hojas suben desde abajo.
