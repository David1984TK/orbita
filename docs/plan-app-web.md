# Plan de la app web de Órbita

Borrador del 7 de diciembre de 2026. Propuesta para revisar, sin decisiones
tomadas todavía.

## Para qué sirve la app web

Es la misma Órbita que en el teléfono, abierta desde el navegador. Sirve sobre
todo para tres cosas:

1. **Entrar desde la invitación.** La invitación a un círculo llega por
   WhatsApp. Si el enlace abre la app web, la persona se une sin instalar nada,
   y la tienda de apps queda como un paso opcional.
2. **Quien no puede o no quiere instalar.** Teléfonos con poca memoria, tiendas
   de apps bloqueadas o desconfianza de instalar algo nuevo.
3. **Probar más rápido.** El navegador no necesita compilar ni firmar una app,
   así que el spike de Pollar y las pruebas con personas se hacen antes.

No es un panel de operación. Ese panel es otra cosa y llega en la Etapa 4.

Se publica en un subdominio propio, por ejemplo `app.tuorbita.com.mx`, separado
de la landing.

## La decisión principal: misma base de código

**Recomendación:** la app web sale del mismo proyecto Expo que ya existe
(`apps/mobile`), con React Native Web. No se escribe una segunda app.

Por qué:

- Ya están hechas las pantallas de la app móvil (las 15 del diseño y otras cuatro que se agregaron después), sus componentes (la rueda usa `react-native-svg`, que
  funciona en web), la lógica del dominio y sus pruebas. Reescribirlas en otro
  framework duplica el trabajo y obliga a mantener dos copias.
- `package.json` ya tiene el script `web`. Solo faltan `react-dom`,
  `react-native-web` y `@expo/metro-runtime`.
- Lo que cambia entre web y teléfono vive en los servicios, no en las
  pantallas. Expo resuelve archivos por plataforma: `llave.ts` para el
  teléfono y `llave.web.ts` para el navegador, con la misma interfaz. Las
  pantallas no se enteran.
- Pollar tiene paquete para cada lado: `@pollar/react-native` en el teléfono y
  `@pollar/react` con `@pollar/core` en el navegador.

La alternativa (una app aparte con Vite o Next.js) solo convendría si la web
tuviera pantallas muy distintas a las del teléfono. Hoy no es el caso.

**Consecuencia para el repo:** `apps/web/` no hace falta como carpeta con
código propio. Conviene cambiar el nombre de `apps/mobile` a `apps/app` cuando
la web funcione, y actualizar la última línea del README, que anuncia
`apps/web/`.

**`packages/` se crea cuando haya un segundo consumidor real.** Pasa en la
Etapa 3, cuando el servidor necesite las reglas del dominio. Ese mismo paquete
puede reemplazar `apps/landing/calculo.js`, que hoy repite las comisiones a
mano.

### Las pantallas que se reutilizan

Son las de la app móvil, en `apps/mobile/src/screens/`. La web no tiene
pantallas propias.

| Grupo | Pantallas |
|---|---|
| Entrar (4) | Tu teléfono, Tu código, Crea tu llave, Tu identidad |
| Uso diario (6) | Nuevo círculo, Mi círculo (la rueda), Aportar, El grupo, Tu turno, Mi historial |
| Recuperar el acceso (5) | Recuperar mi acceso, Mírate a la cámara, Tu grupo confirma, el aviso que ve otro integrante, Recuperaste tu acceso |
| Agregadas después del diseño (4) | Mis círculos, Formando tu círculo, Sin círculo, Perfil (en el móvil, la pestaña que muestra Mi historial) |

En una computadora llevan barra lateral de vidrio y tarjetas en columnas; en
el teléfono, la barra lateral se vuelve una barra de pestañas abajo. Los
bocetos están en el lienzo "Órbita · Vistas de la app web"
(https://claude.ai/artifact/RU1gYuQa2ZhxY8b9kBLoX8). Además de las pantallas
de la app, la web suma tres propias: la invitación que llega por WhatsApp
(con el aviso de abrirla en Safari o Chrome), el paso de agregar Órbita a la
pantalla de inicio y el aviso para hacerlo dentro de "Mi círculo". También suma
"Perfil y seguridad": el estado de la llave, la llave de respaldo, la
recuperación con el grupo, la cuenta donde se recibe y los avisos.

## Lo que el navegador cambia

Esta es la parte que más cuidado necesita. Cada punto sale de cómo funciona
Pollar en web o de cómo los navegadores guardan datos.

### La llave puede borrarse sola

En web, Pollar guarda la llave del dispositivo con WebCrypto (no extraíble) en
el almacenamiento del navegador. Ese almacenamiento es frágil:

- **Safari en iPhone borra los datos de un sitio tras 7 días sin visitarlo**,
  salvo que la persona lo haya agregado a la pantalla de inicio.
- Borrar los datos del navegador borra la llave.
- **El navegador dentro de WhatsApp guarda sus datos aparte.** Una llave creada
  ahí no existe al abrir el mismo enlace en Safari o Chrome.

En auto-custodia, perder la llave es perder el acceso. Por eso, en web:

1. Antes de crear la llave, se detecta el navegador de WhatsApp (y otros
   integrados) y se pide abrir el enlace en Safari o Chrome. No se crea una
   llave ahí.
2. Se invita a agregar Órbita a la pantalla de inicio (PWA) como parte de la
   entrada, no como sugerencia opcional.
3. La recuperación por el grupo se vuelve central, no un caso raro. Además se
   agrega un passkey de respaldo con `pollar.cosign.recovery.addPasskey()`.

### Qué tipo de wallet usar

- Hay que usar la wallet co-firmada en modo **auto-custodia 1 de 1**: solo el
  dispositivo firma.
- Las wallets del modo de prueba de Pollar están **en custodia de Pollar**.
  Sirven para desarrollar, pero nunca deben llegar a dinero real: romperían la
  tesis legal.
- Las smart wallets con passkey (direcciones C) hoy no pueden usar
  `signAuthEntry` ni `signTx`. No sirven para llamar a los contratos de Órbita
  en esta versión del SDK.

### Comisiones de red

Pollar patrocina llamadas a contratos solo si el contrato y el método están en
la lista permitida del panel de Pollar, y solo una operación por transacción.
Si la regla no coincide, **la transacción no falla: la paga la persona**. Hay
que probar que cada llamada de Órbita entre en la regla, porque el error sería
silencioso.

### Los textos

Los componentes visuales de Pollar (modales, botones) usan palabras como
*wallet*. Se usan solo sus hooks y funciones, con las pantallas propias de
Órbita, para respetar las restricciones de lenguaje.

### Otros cambios por plataforma

| Qué | Teléfono | Navegador |
|---|---|---|
| Biometría | Face ID o huella | El aviso del navegador ("usa tu huella o tu rostro"). `plataforma.ts` necesita un tercer caso, `web` |
| Código de WhatsApp | Se escribe | Se escribe; en Chrome para Android se puede llenar solo con la Web OTP API |
| Compartir invitación | Hoja nativa | `navigator.share`, y copiar el enlace si no existe |
| Selfie e identidad | Cámara nativa | `getUserMedia` o el SDK web del proveedor de KYC |
| Avisos | Notificaciones push | Push web solo funciona en iPhone con la PWA instalada; los avisos por WhatsApp cubren el resto |
| Márgenes | Isla y barra de gestos | `env(safe-area-inset-*)` en la PWA instalada |

### Seguridad del sitio

- La CSP de la landing prohíbe scripts y estilos en línea. La app web necesita
  la suya: Expo mete estilos en línea al exportar (se permiten por hash), y
  hay que abrir `connect-src` a la API de Pollar y a la red de Stellar.
- Pollar exige registrar cada dominio en su panel, sin comodines. Las vistas
  previas de Vercel cambian de dirección en cada despliegue, así que hace
  falta un dominio fijo de pruebas, por ejemplo `pruebas.tuorbita.com.mx`, y
  `localhost:8081` para desarrollo.
- `Permissions-Policy` debe permitir la cámara (para la selfie) y
  `publickey-credentials-get` (para passkeys).

## Fases

Ordenadas por riesgo, como el roadmap. Las horas son una estimación mía para
una persona con experiencia en el stack; con 25 horas por semana, las fases W0
a W2 caben en unas tres semanas.

| | Fase | Depende de | Horas |
|---|---|---|---|
| W0 | Las pantallas en el navegador | Nada | 8 a 12 |
| W1 | Spike de Pollar en web | W0 | 10 a 15 |
| W2 | Que la llave no se pierda | W1 | 10 a 14 |
| W3 | Conectar con los contratos | W2 y Etapa 1 | 15 a 25 |
| W4 | Servidor e integraciones | Etapa 3 | 20 a 30 |
| W5 | Calidad y prueba con personas | W3 | 10 a 15 |
| W6 | Publicación | W5, opinión legal y auditoría para dinero ajeno | 4 a 6 |

### W0 · Las pantallas en el navegador

**Se construye.** Instalar las dependencias de web, correr todas las pantallas de la app móvil con
los servicios simulados, corregir lo que no funcione en web (márgenes, el ícono
de biometría, compartir) y publicar en el dominio de pruebas con su CSP.

**Avanza cuando** todas las pantallas se recorren completas en Chrome para Android
y Safari para iPhone, y el CI corre también un `expo export --platform web`.

### W1 · Spike de Pollar en web

**Se construye.** `@pollar/react` y `@pollar/core`, una wallet en
auto-custodia 1 de 1 y una llamada firmada a un contrato de prueba en testnet,
patrocinada por Pollar.

**Se prueba** en Chrome para Android 10+, Safari para iPhone, la PWA instalada
y el navegador dentro de WhatsApp (que debe pedir salir).

**Avanza cuando** la llamada queda confirmada en testnet, firmada en el
navegador, sin frase semilla, sin que la persona pague comisión y sin que
aparezca ninguna palabra prohibida.

**De paso adelanta la Etapa 0:** demuestra que Pollar firma llamadas a Soroban
en auto-custodia, con menos fricción que compilar la app nativa. La Etapa 0
sigue necesitando su prueba en React Native.

### W2 · Que la llave no se pierda

**Se construye.** La detección del navegador integrado, la invitación a
instalar la PWA, el passkey de respaldo y la conexión con el flujo de
recuperación por el grupo que ya está diseñado.

**Avanza cuando** una llave sigue viva en la PWA instalada tras 8 días sin
abrirla, y tras borrar los datos del navegador la persona recupera el acceso
con el grupo o con su passkey.

### W3 · Conectar con los contratos

**Se construye.** Las versiones `.web.ts` de `llave`, `aportes`, `retiros`,
`circulos` y `recuperacion` contra los contratos de la Etapa 1 en testnet.

**Avanza cuando** un círculo de prueba completa su ciclo con integrantes
mezclados: unos en el teléfono y otros en el navegador.

### W4 · Servidor e integraciones

Es la Etapa 3 vista desde la web: el código de WhatsApp que manda el servidor,
el KYC con su SDK web, la rampa de pesos y los avisos. Las rampas suelen
funcionar mejor en web, porque muchas abren una página del proveedor.

### W5 · Calidad y prueba con personas

- **Peso de la página.** Un límite fijo para el JavaScript inicial, medido en
  un Android de gama baja con datos móviles. Si se pasa, el CI falla.
- **Accesibilidad.** Contraste, tamaño de letra del sistema y lector de
  pantalla.
- **Prueba de usabilidad** con el criterio de la Etapa 2: alguien que nunca vio
  la app entra desde una invitación de WhatsApp y completa un aporte sin
  ayuda.

### W6 · Publicación

`app.tuorbita.com.mx` en testnet, abierta a quien tenga invitación. Para tocar
dinero ajeno aplican los mismos requisitos que en el teléfono: opinión legal
por escrito y auditoría de los contratos.

## Pendientes y contradicciones

- **Testnet o Mainnet.** El README exige testnet hasta la opinión legal y la
  auditoría; el SOW de Instawards incluye Mainnet al final del sprint, limitado
  al equipo. La web hereda la misma regla que se decida.
- **El SOW no menciona la web.** Si se quiere financiar con el Instaward, hay
  que agregarla al alcance o dejarla para el siguiente.
- **`servicios/llave.ts` sigue describiendo `react-native-passkey`** y el puente
  propio, que Pollar reemplazó. Conviene corregirlo en W1.
- **Navegadores compatibles.** La documentación de Pollar no dice qué versiones
  mínimas soporta. Hay que preguntarles antes de W1.
