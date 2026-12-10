# Órbita en el navegador

La app web de Órbita: las mismas vistas que la app móvil, para quien entra desde
una invitación de WhatsApp sin instalar nada. El plan está en
[`docs/plan-app-web.md`](../../docs/plan-app-web.md).

**Estado:** prototipo navegable con datos de ejemplo. Todavía no hay llave real
(Pollar), contratos ni servidor: confirmar un aporte, crear la llave o recuperar
el acceso simulan la espera.

## Correr

Requisitos: Node 22.13 o superior.

```bash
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

`apps/landing/vercel.json` manda cualquier ruta de `/app/...` a
`app/index.html` y le pone a la app su propia política de seguridad (CSP).

## Rutas

Todas cuelgan de `/app` (por ejemplo, `/app/grupo`).

| Ruta | Vista |
|---|---|
| `/` | Mi círculo |
| `/aportar` | Aportar (hoja sobre Mi círculo) |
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
  teléfono y código se importan de `apps/mobile/src/domain` con el alias
  `@dominio`. Cuando exista `packages/`, el alias apuntará ahí.
- **Diseño:** guías de Apple con vidrio (Liquid Glass) solo en lo que flota:
  barra lateral, barra de pestañas, botones de la cabecera, hojas y avisos. El
  contenido va en tarjetas opacas. Con "reducir transparencia" el vidrio se
  vuelve sólido, y con "reducir movimiento" se quitan las animaciones.
- **Marca:** cobalto es el grupo; ámbar es solo lo tuyo (tu turno).
- En pantallas de menos de 900 px, la barra lateral se vuelve una barra de
  pestañas abajo y las hojas suben desde abajo.
