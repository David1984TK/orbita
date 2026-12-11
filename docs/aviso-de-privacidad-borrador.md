# Aviso de Privacidad de Órbita — BORRADOR

> ## BORRADOR NO REVISADO POR UN ABOGADO
>
> **Este documento es un borrador de trabajo. No ha sido revisado ni validado por ningún abogado y no sustituye la asesoría legal.** No debe publicarse ni ponerse en la pantalla de registro hasta que una persona abogada especializada en protección de datos personales en México lo revise, complete y apruebe.
>
> - Todo lo que aparece como `[POR COMPLETAR: ...]` es información que el equipo de Órbita todavía no ha proporcionado. No se inventó ningún dato de identificación, domicilio, contacto ni fecha.
> - Todo lo que aparece como `[CONFIRMAR]` es una propuesta razonable (por ejemplo, un plazo de conservación) que el equipo o su abogado debe aprobar o corregir.
> - Estado del producto al redactar: Órbita está en desarrollo y por ahora solo opera en **pruebas, sin dinero real**. Los datos descritos como "hoy" fueron verificados contra el código del servidor; los descritos como "en el futuro" son posibles y aún no se tratan.
> - Redactado el 10 de diciembre de 2026 con base en la ley vigente a esa fecha (ver "Fuentes verificadas" al final, incluidas las cosas que **no** se pudieron verificar).

---

# PARTE A. AVISO DE PRIVACIDAD INTEGRAL

**Órbita** · tuorbita.com.mx
**Vigencia de este aviso:** `[POR COMPLETAR: fecha de entrada en vigor]` · **Versión:** borrador 0.1

## 1. Quién es el responsable de tus datos

El responsable de tratar tus datos personales es:

- **Razón social o nombre:** `[POR COMPLETAR: razón social o nombre completo del responsable]`
- **RFC:** `[POR COMPLETAR: RFC del responsable]`
- **Domicilio:** `[POR COMPLETAR: calle, número, colonia, código postal, municipio o alcaldía y entidad]`
- **Área o persona de datos personales (la que atiende tus solicitudes):** `[POR COMPLETAR: nombre del área o de la persona responsable de datos personales]`
- **Medio para ejercer tus derechos y hacer preguntas sobre privacidad:** `[POR COMPLETAR: correo electrónico y, si aplica, domicilio o formulario]`

En este aviso, "Órbita", "nosotros" y "nos" se refieren a ese responsable.

**Qué es Órbita, en una frase:** una aplicación web para círculos de ahorro de entre 5 y 15 personas que ya se conocen. Cada semana todas aportan la misma cuota y cada semana una persona recibe el total. **Órbita no es un banco, una institución financiera ni una aseguradora.** El servidor de Órbita no guarda las claves que controlan el dinero ni mueve dinero por su cuenta: el dinero lo retienen programas automáticos (contratos inteligentes) que funcionan sobre una red pública llamada Stellar.

## 2. Qué datos personales recabamos

Esta lista describe lo que Órbita guarda **hoy**.

| Dato | Para qué lo necesitamos | Quién lo puede ver |
|---|---|---|
| **Correo electrónico** (lo guardamos en minúsculas) | Identifica tu cuenta y es donde te mandamos el código para entrar | Solo Órbita y el proveedor que envía los correos. **Las demás personas de tus círculos nunca ven tu correo.** |
| **Nombre** que tú escribes (hasta 40 caracteres) | Que las demás personas de tus círculos sepan quién eres | Las personas de los círculos en los que participas. Puedes escribir un nombre o apodo con el que te reconozcan, no tiene que ser tu nombre legal. |
| **Preferencias de avisos** (recordatorio de aporte, cercanía de tu turno, atraso del grupo) | Mandarte solo los avisos que quieres | Órbita |
| **Datos de tus sesiones**: una huella irreversible (hash) de tu identificador de sesión, fechas de inicio y vencimiento, y el *user-agent* (datos que el navegador manda sobre sí mismo, como su tipo y versión) | Mantenerte dentro de tu cuenta y poder cerrar sesiones | Órbita |
| **Datos de los códigos de acceso**: solo una firma criptográfica del código (no el código mismo), número de intentos, vigencia de 5 minutos y una huella irreversible del origen de la conexión (IP) | Verificar que eres tú y frenar intentos de abuso. **No guardamos tu IP en claro.** | Órbita |
| **Datos de los círculos**: nombre del círculo, cuota semanal, número de integrantes, estado, quién lo creó y quiénes entraron y cuándo | Que el círculo funcione | Las personas del círculo ven lo que corresponde a su círculo; Órbita ve todo |
| **Registro de eventos de tu cuenta** (por ejemplo: cuenta creada, sesión iniciada, círculo creado o cancelado, cuenta eliminada) con su fecha | Seguridad, aclaraciones y mejorar el servicio | Órbita |

**Datos que no pedimos hoy:** no te pedimos tu domicilio, tu teléfono, tu CURP, tu RFC, tus identificaciones, fotografías, números de tarjeta ni de cuenta bancaria.

**Datos que vienen de otras personas:** una persona que crea un círculo puede invitarte; solo conocemos lo que tú mismo escribes al registrarte. `[CONFIRMAR con el equipo técnico: si el flujo de invitación guarda algún dato de la persona invitada antes de que se registre]`

## 3. Datos sensibles y datos financieros o patrimoniales

- **Datos personales sensibles** (los que tocan tu esfera más íntima, como salud, origen étnico, creencias, opiniones políticas o preferencia sexual): **hoy no recabamos ninguno.**
- **Datos financieros o patrimoniales:** hoy Órbita no maneja dinero, no recibe números de tarjeta ni de cuenta y no guarda llaves de acceso a dinero. Sin embargo, la **cuota semanal del círculo** y el hecho de que participes en él son información sobre un compromiso económico tuyo. Por prudencia, la tratamos como si fuera información patrimonial y para ello te pedimos tu **consentimiento expreso** al marcar la casilla de aceptación al registrarte (ver sección 4). `[CONFIRMAR con el abogado si esta cautela es necesaria o excesiva]`

**Datos que podríamos tratar en el futuro (y te avisaremos antes):**

- La **dirección pública de tu cuenta en la red Stellar**. Las operaciones que se hacen en esa red son públicas por diseño y **no se pueden borrar ni modificar**, ni por nosotros ni por nadie. Antes de usar esa función te lo explicaremos con claridad y te pediremos tu consentimiento.
- **Verificación de identidad** (por ejemplo, tu INE, una foto de tu rostro y un comprobante de domicilio) hecha por una empresa externa. Órbita guardaría solo el resultado de la verificación.
- **Datos financieros o patrimoniales** como tus aportes, retiros, historial de pagos y un puntaje de cumplimiento.

Si algo de esto llegara a usarse, **actualizaremos este aviso antes** de empezar, te lo comunicaremos (sección 11) y, cuando la ley lo exija (por ejemplo, para datos sensibles o financieros), te pediremos tu consentimiento expreso. Hasta entonces, no se tratan.

## 4. Para qué usamos tus datos (finalidades)

### 4.1 Finalidades primarias (necesarias para darte el servicio)

1. Crear y administrar tu cuenta y verificar tu identidad como titular del correo con un código de acceso.
2. Mantener tu sesión abierta y protegerla.
3. Permitirte crear círculos, entrar a ellos, mostrar tu nombre a las demás personas del círculo y llevar el orden y el estado del círculo.
4. Mandarte los avisos que activaste (recordatorios de aporte, cercanía de tu turno, atraso del grupo) y los correos necesarios del servicio (como el código de acceso).
5. Prevenir abusos y fraudes (por ejemplo, limitar intentos repetidos de código) y mantener la seguridad del servicio.
6. Llevar un registro de eventos de la cuenta para aclaraciones, soporte y defensa de derechos.
7. Atender tus solicitudes de derechos y cumplir obligaciones legales.

**Consentimiento:** tratar tus datos para estas finalidades es necesario para el servicio. Si no estás de acuerdo con ellas, no podremos darte una cuenta. Para dejar constancia, te pedimos marcar una casilla de aceptación al registrarte (esa casilla es tu consentimiento por medios electrónicos y cubre, además, la cautela sobre la cuota del círculo descrita en la sección 3).

### 4.2 Finalidades secundarias (no necesarias; tú decides)

`[CONFIRMAR: estas finalidades son propuestas. Si Órbita no las va a realizar, elimínense por completo esta subsección y la casilla opcional.]`

1. Mandarte novedades de Órbita o invitaciones a probar nuevas funciones (no son los avisos del círculo).
2. Hacer encuestas voluntarias de mejora del servicio.

**Cómo negarte sin perder el servicio:** estas finalidades **no** están marcadas de forma predeterminada. Si no marcas la casilla opcional al registrarte, no las haremos y tu cuenta funciona igual. Si ya la marcaste, puedes quitar tu consentimiento en cualquier momento (sección 9) y dejaremos de usar tus datos para esos fines, sin que pierdas el servicio.

Con datos que ya no te identifican (por ejemplo, conteos generales como "cuántos círculos se crearon este mes") podemos hacer estadísticas del uso de Órbita. Ese uso no requiere tu consentimiento porque la información ya no puede asociarse contigo.

**Importante:** si algún día queremos usar tus datos para algo que no está en este aviso, te lo pediremos antes y solo lo haremos si nos das tu consentimiento nuevo.

## 5. A quién le compartimos tus datos

Hay dos situaciones distintas.

### 5.1 Proveedores que trabajan por cuenta de Órbita (remisiones)

Para operar el servicio usamos empresas que guardan o procesan datos **siguiendo nuestras instrucciones y solo para darnos el servicio**. Son lo que la ley llama "personas encargadas". Pasarles tus datos con ese fin no es una transferencia a terceros y, por eso, no requiere tu consentimiento adicional.

| Proveedor | Qué hace por nosotros | País |
|---|---|---|
| **Vercel** | Aloja el sitio y el servidor (API) de Órbita | Estados Unidos |
| **Neon** (u otro proveedor de base de datos PostgreSQL administrada; posiblemente a futuro, Amazon Web Services) | Guarda la base de datos | `[POR COMPLETAR: región y país del servidor de la base de datos]` |
| **Resend** | Envía los correos con tu código de acceso y los avisos | Estados Unidos |

Esto significa que **tus datos pueden estar almacenados o procesados fuera de México**. Estos proveedores solo pueden usar tus datos para prestarnos el servicio, deben mantenerlos confidenciales, protegerlos y no pueden usarlos para fines propios. `[CONFIRMAR: que existan contratos o términos aceptados con cada proveedor que incluyan esas condiciones; ver lista "Para el abogado"]`

Además, estos proveedores pueden guardar en sus propios registros técnicos datos de conexión (como la dirección IP desde la que te conectas al sitio) para operar y proteger su infraestructura. `[CONFIRMAR con el equipo técnico: qué registros guarda cada proveedor y por cuánto tiempo]`

### 5.2 Transferencias a terceros

**Hoy no vendemos, rentamos ni cedemos tus datos a terceros para sus propios fines**, ni tenemos acuerdos de ese tipo. Solo comunicamos datos en estos casos:

- **A las demás personas de tus círculos:** ven el nombre que escribiste y lo necesario para el círculo (por ejemplo, quién es parte y en qué turno va). Nunca ven tu correo. Esto es indispensable para que el círculo exista.
- **A una autoridad competente**, cuando una ley, una orden judicial o un mandato fundado y motivado así lo exijan, o para defender un derecho de Órbita en un proceso.

Si en el futuro quisiéramos compartir tus datos con un tercero distinto de los anteriores, lo pondremos en este aviso y, cuando la ley lo requiera, te pediremos tu consentimiento antes de hacerlo.

## 6. Cookies y tecnologías similares

- Órbita usa **una sola cookie, necesaria para mantener tu sesión abierta**. Está marcada como *HttpOnly* (los programas de la página no pueden leerla) y sirve únicamente para saber que sigues siendo tú.
- **No usamos cookies de publicidad, de rastreo ni de perfilamiento.** Tampoco usamos herramientas de analítica de terceros. `[CONFIRMAR con el equipo técnico antes de publicar: que esto sea cierto, incluyendo analítica del proveedor de hospedaje y el almacenamiento local del navegador]`
- Si bloqueas esa cookie en tu navegador, no podrás mantener tu sesión abierta.
- Si en el futuro se agregaran otras tecnologías de seguimiento, lo diremos aquí y te pediremos tu consentimiento antes de activarlas.

## 7. Cuánto tiempo conservamos tus datos y cómo los eliminamos

Conservamos tus datos solo el tiempo necesario para las finalidades de la sección 4. Los plazos que siguen son **propuestas** que Órbita debe aprobar:

| Dato | Plazo propuesto |
|---|---|
| Correo, nombre y preferencias | Mientras tu cuenta esté activa. Se borran al eliminar tu cuenta. |
| Códigos de acceso | Dejan de servir a los 5 minutos y se borran a más tardar a los 30 días `[CONFIRMAR]` |
| Sesiones | Mientras estén vigentes; las vencidas o cerradas se borran a más tardar a los 90 días `[CONFIRMAR]` |
| Registro de eventos de la cuenta | Mientras la cuenta esté activa y, después, hasta 24 meses sin identificarte `[CONFIRMAR]` |
| Círculos | Mientras estén activos y, ya terminados, hasta `[CONFIRMAR: plazo, por ejemplo 5 años]` para aclaraciones |

*(Los plazos de códigos, sesiones y eventos de cuentas eliminadas ya se aplican en el código con `npm run limpiar`, a programar una vez al día al desplegar; viven en `backend/src/limpieza.ts`.)*

**Cómo eliminar tu cuenta:** desde la aplicación, en la sección de tu cuenta `[CONFIRMAR: ubicación exacta de la opción]`, o enviando una solicitud como se explica en la sección 8. Cuando eliminas tu cuenta:

1. Borramos tu correo y tu nombre (la cuenta queda anónima).
2. Cerramos todas tus sesiones.
3. Cancelamos los círculos que tú creaste y que todavía se estaban formando.
4. Sales de los demás círculos que todavía se estaban formando.
5. En los círculos que ya estaban completos, tu lugar se conserva **sin tu nombre**, para que el círculo no se descomponga para las demás personas.

Ten presente que, aunque tu nombre ya no aparezca, las personas que formaron parte de un círculo completo contigo podrían recordar que eras tú quien ocupaba ese lugar; no podemos borrar lo que esas personas ya saben.

Cuando la ley obliga a conservar algo por un periodo, lo mantenemos **bloqueado** (sin usarlo, solo para determinar posibles responsabilidades) hasta que termine el plazo legal y después lo suprimimos. `[CONFIRMAR plazo de bloqueo con el abogado]`

**Lo que no se puede borrar:** si en el futuro tu dirección pública en la red Stellar o movimientos se registraran en esa red, esa información es pública y permanente por diseño; ninguna de las partes puede borrarla (ver sección 3).

## 8. Tus derechos ARCO y cómo ejercerlos

Tienes derecho a:

- **Acceso:** saber qué datos tuyos tenemos y cómo los tratamos.
- **Rectificación:** corregir datos inexactos, incompletos o desactualizados.
- **Cancelación:** pedir que borremos tus datos. Primero pasan por un periodo de bloqueo y después se suprimen. Podemos negar la cancelación en los casos que la ley permite, por ejemplo cuando los datos sean necesarios para cumplir un contrato o una obligación legal.
- **Oposición:** pedir que dejemos de tratar tus datos cuando tengas una causa legítima, o cuando se trate de decisiones tomadas solo por un sistema automático que te afecten de forma importante (por ejemplo, un puntaje, si llegara a existir).

Ejercer un derecho no es requisito para ejercer otro, y **es gratuito**; solo podríamos cobrarte los costos de copias o envío. Si repites una misma solicitud en menos de 12 meses, el cobro no puede pasar de tres veces la UMA vigente.

**Cómo hacer tu solicitud.** Envíala a `[POR COMPLETAR: correo o medio para derechos ARCO]` y a la atención de `[POR COMPLETAR: área o persona de datos personales]`. Debe incluir:

1. Tu nombre y un medio para responderte (por ejemplo, tu correo de la cuenta).
2. Documentos que acrediten tu identidad (o la de tu representante legal, con documento que acredite su representación). `[CONFIRMAR: qué documentos aceptará Órbita. Sugerencia: para evitar que alguien se haga pasar por ti, que la solicitud se envíe desde el correo de la cuenta, además de una identificación oficial vigente si hay duda.]`
3. Una descripción clara de los datos sobre los que quieres ejercer el derecho (no es necesario para pedir acceso).
4. Qué derecho quieres ejercer o qué pides.
5. Cualquier dato que nos ayude a encontrarlos. Si pides rectificación, indica qué debe cambiarse y adjunta el documento que lo respalde.

**Plazos:** te responderemos en máximo **20 días hábiles** contados desde que recibamos tu solicitud. Si procede, haremos efectivo el derecho en los **15 días hábiles siguientes** a la respuesta. Estos plazos pueden ampliarse una sola vez por un periodo igual si hay una razón que lo justifique. Si negamos tu solicitud total o parcialmente, te explicaremos el motivo.

## 9. Cómo revocar tu consentimiento y limitar el uso de tus datos

- **Revocar tu consentimiento:** puedes retirarlo en cualquier momento. No tiene efectos hacia atrás (lo que ya se hizo antes de que lo retires no se deshace). Escríbenos al medio de la sección 8 con el asunto "Revocación de consentimiento" y dinos qué finalidad quieres dejar de permitir. Ten presente que, si revocas el consentimiento necesario para las finalidades primarias, no podremos seguir dándote el servicio y tu cuenta tendría que cerrarse.
- **Limitar el uso o la divulgación de tus datos:**
  - Cambia en la app tus **preferencias de avisos** para recibir solo los que quieres `[CONFIRMAR: ubicación exacta en la app]`.
  - Quita tu casilla de **novedades** (si existe) o pídenos dejar de recibirlas.
  - Escribe en tu **nombre** solo lo que quieras que vean tus círculos; puede ser un apodo.
  - Elimina tu cuenta (sección 7).
- `[CONFIRMAR: si se habilitarán otros mecanismos, como un enlace para darse de baja en los correos de novedades.]`

## 10. Menores de edad

Órbita es **solo para personas mayores de 18 años**. No está dirigido a menores de edad y no queremos recabar sus datos. Si nos enteramos de que una cuenta pertenece a una persona menor de 18 años, la cerraremos y borraremos sus datos, salvo lo que la ley nos obligue a conservar. Si crees que un menor de edad se registró, escríbenos al medio de la sección 8. `[CONFIRMAR con el equipo y el abogado: qué verificación de edad se hará, si alguna; hoy basta con una declaración al registrarse.]`

## 11. Cambios a este aviso

Podemos actualizar este aviso, por ejemplo cuando agreguemos nuevas funciones que usen datos distintos a los de hoy (como la dirección pública en la red Stellar, la verificación de identidad o los datos de aportes y retiros), cambiemos de proveedor o cambie la ley.

- La versión vigente siempre estará en `[POR COMPLETAR: URL del aviso integral, por ejemplo tuorbita.com.mx/privacidad]`, con su fecha de entrada en vigor.
- **Te avisaremos antes de que el cambio aplique** por correo electrónico a la dirección de tu cuenta y con un aviso visible al entrar a la aplicación `[CONFIRMAR: anticipación mínima, por ejemplo 15 días naturales]`.
- Si el cambio implica usar tus datos para algo nuevo o tratar datos sensibles o financieros, **te pediremos tu consentimiento de nuevo** y no empezaremos hasta tenerlo. Si no aceptas, podrás eliminar tu cuenta.

## 12. Autoridad ante la que puedes acudir

Si consideras que tu derecho a la protección de datos personales ha sido vulnerado, puedes acudir primero con nosotros (sección 8) y, si no estás conforme con la respuesta, o si no te respondemos en los plazos, puedes presentar una **solicitud de protección de derechos** ante la autoridad federal en la materia, que hoy es la **Secretaría Anticorrupción y Buen Gobierno** (desde 2025 asumió las funciones que antes tenía el INAI en materia de datos en poder de particulares).

- La solicitud se presenta **dentro de los 15 días hábiles siguientes a la fecha en que te comunicamos nuestra respuesta**. Si no te respondemos, puedes presentarla cuando venza nuestro plazo de respuesta, con un documento que pruebe la fecha en que hiciste tu solicitud.
- Canal oficial para presentarla: `[POR COMPLETAR: sitio o medio oficial de la Secretaría Anticorrupción y Buen Gobierno; verificar al publicar, porque no se pudo confirmar en esta redacción]`.

La autoridad es la que resuelve; este aviso solo te informa que existe esa vía.

**Marco legal de este aviso:** Ley Federal de Protección de Datos Personales en Posesión de los Particulares, publicada en el Diario Oficial de la Federación el 20 de marzo de 2025.

---

# PARTE B. AVISO DE PRIVACIDAD SIMPLIFICADO (para la pantalla de registro)

> Texto propuesto para mostrar al registrarse, antes de enviar el correo. La ley pide que el aviso simplificado diga al menos: quién es el responsable, qué datos se tratan (señalando los sensibles), para qué (distinguiendo lo que requiere consentimiento), cómo limitar el uso, y dónde ver el aviso integral.

**Cómo cuidamos tus datos en Órbita**

**Responsable:** `[POR COMPLETAR: razón social]`, con domicilio en `[POR COMPLETAR: domicilio]`.

**Qué datos guardamos:** tu correo, el nombre que escribas, tus preferencias de avisos, los datos de tus sesiones y los círculos en los que participas. **No pedimos datos sensibles.** La cuota y tu participación en un círculo pueden considerarse información patrimonial, por eso te pedimos tu consentimiento expreso.

**Para qué:** crear tu cuenta, mandarte tu código de acceso, hacer funcionar tus círculos (las demás personas del círculo ven tu nombre, nunca tu correo), enviarte los avisos que elijas y mantener la seguridad del servicio. **Sin esto no podemos darte el servicio.** Usamos proveedores en el extranjero (Estados Unidos) para alojar el servicio y enviar correos; solo tratan tus datos por cuenta nuestra.

**Tú decides:** las novedades de Órbita son opcionales y no afectan tu cuenta si no las aceptas. Puedes cambiar tus avisos, ejercer tus derechos de acceso, rectificación, cancelación y oposición, o eliminar tu cuenta cuando quieras, en `[POR COMPLETAR: correo o medio ARCO]`.

☐ **He leído el aviso de privacidad y acepto el tratamiento de mis datos para crear y usar mi cuenta** (necesaria para continuar).

☐ *(Opcional)* Quiero recibir novedades de Órbita. `[CONFIRMAR si se mantiene esta finalidad]`

**[Leer el Aviso de Privacidad completo]** → `[POR COMPLETAR: URL del aviso integral]`

> Notas de implementación para el equipo (no se muestran a la persona usuaria):
> - La casilla obligatoria **no debe venir premarcada**, y la opcional tampoco. Guardar fecha, hora, versión del aviso aceptada y el texto mostrado (la carga de demostrar que el aviso se puso a disposición recae en el responsable según el Reglamento de 2011; ver la advertencia en "Para el abogado").
> - Mostrar el enlace al aviso integral **antes** de recabar el correo.
> - Ver si el botón "Continuar" debe estar deshabilitado hasta marcar la casilla obligatoria.
>
> **Estado de la implementación (web y servidor):**
> - Hecho: el aviso simplificado y la casilla obligatoria (sin premarcar) aparecen en la pantalla de entrada **antes** de pedir el correo, y "Continuar" queda deshabilitado hasta marcarla. El servidor rechaza pedir o verificar un código sin la versión vigente del aviso y guarda por cuenta qué versión aceptó y cuándo (tabla `consentimientos`, constante `VERSION_DEL_AVISO`). Lo que se muestra a la persona es el texto de esta Parte B, sin la casilla opcional.
> - **No implementado a propósito:** la casilla opcional de novedades. Ninguna función de Órbita manda novedades; se agrega solo si se decide tener esa finalidad (sección 4.2).
> - Los datos del responsable viven en `apps/app-web/src/aviso.ts`. Mientras falte alguno, el registro no se puede abrir en producción aunque se compile con `VITE_REGISTRO=abierto`.
> - Falta la página del aviso integral (la URL se pone en ese mismo archivo).

---

# PARTE C. PARA EL ABOGADO (puntos que requieren decisión o validación)

Ordenados de mayor a menor urgencia.

1. **Responsable.** Definir quién es el responsable (persona moral o física, y si es la misma entidad que Órbita, BAF Network u otra), con RFC y domicilio. Definir el área de datos personales (Art. 29 de la Ley) y el correo ARCO. Todo está pendiente.
2. **Si el usuario puede ser menor de edad.** El aviso dice "solo mayores de 18". Decidir si basta una declaración, si se necesita verificar la edad, y qué hacer si un menor se registra. El texto consolidado de la Ley que se revisó no contiene reglas expresas sobre menores (no se encontró el término en ese sentido); no se verificó qué regla externa aplicaría. `[No verificado]`
3. **Dirección pública en la cadena (futuro).** Las operaciones en la red Stellar son públicas e inmutables: choca con el derecho de cancelación (Arts. 24-25 de la Ley) y con el principio de proporcionalidad. Decidir: si una dirección pública vinculable a una persona es dato personal en este contexto; qué se le informa antes; si se necesita consentimiento expreso; y cómo explicar la imposibilidad de borrar. Este punto debe resolverse **antes** de incorporar la función, y el aviso tendría que actualizarse antes.
4. **Transferencia internacional / remisión a encargados.** Qué contratos o términos se aceptan con Vercel, Neon (u otro) y Resend (incluyendo cláusulas de confidencialidad, seguridad, subcontratación y supresión). La Ley vigente define a la "persona encargada" (Art. 2, fr. XII) y excluye a la encargada del concepto de "transferencia" cuando regula las transferencias (Art. 35), pero el texto consolidado consultado **no desarrolla** un capítulo de remisiones ni de cómputo en la nube. El Reglamento de 2011 (arts. 49-55) sí lo hace y la Cámara de Diputados lo sigue publicando como "texto vigente", pero **no se pudo verificar** si sigue aplicando a la nueva Ley (hace referencia a la Ley de 2010 y al INAI) ni si ya hay un reglamento nuevo. Confirmar en el DOF. Confirmar también si Vercel, Neon o Resend actúan además como responsables propios para algún fin (por ejemplo, analítica), lo que cambiaría su calificación. La sección 5 del aviso asume que son encargados.
5. **Conservación y bloqueo.** Aprobar o cambiar todos los plazos marcados `[CONFIRMAR]` (códigos, sesiones, bitácora, círculos terminados) y el periodo de bloqueo (Art. 24 de la Ley lo liga a la prescripción de las acciones derivadas de la relación jurídica). Tener en cuenta la regla de eliminar datos de incumplimientos contractuales a los 72 meses (Art. 10, tercer párrafo), que será relevante si existe historial de pagos o un puntaje.
6. **Consentimiento expreso para datos futuros de identidad y patrimoniales.** Para datos financieros o patrimoniales la Ley exige consentimiento expreso (Art. 7, quinto párrafo); para sensibles, expreso y por escrito, incluso con firma electrónica o mecanismo de autenticación (Art. 8). Decidir si una selfie o los datos de la INE son "sensibles" (los biométricos no están en la lista enunciativa del Art. 2, fr. VI, pero la lista no es limitativa), y si el aviso o un consentimiento aparte lo cubre. El Art. 8 también exige justificar la creación de una base de datos sensibles. Confirmar si el proveedor de verificación de identidad será encargado o responsable.
7. **¿La cuota del círculo es dato patrimonial hoy?** El borrador adopta la postura prudente de tratarla con consentimiento expreso (casilla). Decidir si se mantiene.
8. **Decisiones automatizadas.** Si se implementa un puntaje de cumplimiento, evaluar el derecho de oposición del Art. 26, fr. II (tratamiento automatizado con efectos jurídicos o significativos), y si requiere explicación o intervención humana.
9. **Comunicación del nombre a otras personas del círculo.** El borrador la presenta como necesaria para la relación jurídica (Art. 36, fr. VII, y Art. 9, fr. IV). Validar si debe tratarse como transferencia a terceros con cláusula de aceptación (Art. 35) o si basta la base elegida.
10. **Anonimización al eliminar la cuenta.** Validar si lo que queda (círculos completos sin nombre, bitácora sin correo ni nombre, pero con fechas e identificadores internos) cumple el concepto de "disociación" (Art. 2, fr. IX) frente a las demás personas del círculo, o si procede el esquema de bloqueo y supresión de los Arts. 24-25. Valorar los casos en que no puede cancelarse porque los datos son necesarios para cumplir un contrato o una obligación (Art. 25, fr. I y VI), sobre todo cuando haya dinero real.
11. **Finalidades secundarias.** Decidir si existirán (novedades, encuestas). Si no, eliminarlas y simplificar la casilla.
12. **Prueba del aviso y del consentimiento.** Definir qué se registra por cada aceptación (fecha, versión, texto).
13. **Canal de la autoridad.** Verificar el sitio y medio oficial de la Secretaría Anticorrupción y Buen Gobierno para solicitudes de protección de derechos y completar la sección 12.
14. **Otras normas fuera del alcance de este borrador.** Si Órbita opera como plataforma que recibe o administra dinero de terceros en el futuro, revisar con el abogado la regulación financiera y de prevención de lavado de dinero aplicable (por ejemplo, si surgen obligaciones de identificación del cliente) y la legislación de protección al consumidor. No se investigó en esta tarea.
15. **Puntos técnicos a confirmar antes de publicar** (afectan la veracidad del aviso): que la huella (hash) de la IP sea con clave o sal secreta (**verificado en el código: es un HMAC con el secreto del servidor**); que no se usen analíticas ni almacenamiento local no declarados; qué registros guardan los proveedores; que el correo no se use para otros fines; región de la base de datos; ubicación en la app de las opciones de eliminar cuenta y de preferencias.

---

# PARTE D. Fuentes verificadas

Consultadas el 10 de diciembre de 2026 (fecha del sistema). Los artículos se leyeron del texto consolidado (24 páginas) descargado de la Cámara de Diputados y de la página de la Ley.

**Texto de la Ley y vigencia**
- Cámara de Diputados, *Ley Federal de Protección de Datos Personales en Posesión de los Particulares* (página con historial de reformas): <https://www.diputados.gob.mx/LeyesBiblio/ref/lfpdppp.htm>. Muestra dos fechas DOF: **20-03-2025** (decreto original) y **14-11-2025** (reforma de armonización con el Código Nacional de Procedimientos Civiles y Familiares). No aparecen reformas posteriores a la fecha de consulta.
- Texto consolidado (PDF, "Texto vigente, última reforma DOF 14-11-2025"): <https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf>. Leí directamente:
  - Decreto, Transitorio **Primero** (entra en vigor al día siguiente de su publicación, es decir, 21-03-2025) y **Segundo** (abroga la Ley de 5 de julio de 2010).
  - **Art. 2**: definiciones (aviso de privacidad, consentimiento, datos sensibles, ARCO, disociación, Secretaría = Secretaría Anticorrupción y Buen Gobierno, persona encargada, transferencia).
  - **Art. 7** (consentimiento expreso o tácito; datos financieros o patrimoniales requieren consentimiento expreso; revocación) y **Art. 8** (sensibles: expreso y por escrito).
  - **Art. 9** (excepciones al consentimiento), **Art. 10** (calidad, supresión, 72 meses para incumplimientos contractuales), **Art. 11** (nueva finalidad requiere nuevo consentimiento), **Art. 12-13**, **Art. 14-15** (aviso de privacidad: contenido mínimo, 6 elementos), **Art. 16** (aviso simplificado: fracs. I a IV del Art. 15 más el sitio del aviso integral, cuando los datos se obtienen por medios electrónicos), **Art. 18-19** (seguridad y vulneraciones).
  - **Arts. 21-26** (derechos ARCO, bloqueo, excepciones a la cancelación, oposición y decisiones automatizadas), **Arts. 27-34** (solicitud, plazos de 20 + 15 días hábiles, gratuidad, tope de 3 UMA por reiteración).
  - **Arts. 35-36** (transferencias; cláusula de aceptación; excepciones sin consentimiento).
  - **Art. 38-39** (Secretaría), **Arts. 40-52** (solicitud de protección de derechos: 15 días hábiles, resolución en 50 días, amparo), **Arts. 58-59** (infracciones y multas).
- Reglamento publicado en el DOF el 21-12-2011, que la Cámara de Diputados sigue mostrando como "texto vigente": <https://www.diputados.gob.mx/LeyesBiblio/regley/Reg_LFPDPPP.pdf>. Se leyeron los arts. 27, 30, 37 y 49-55 (encargados, nube, remisiones, subcontratación). **Advertencia:** esta fuente solo confirma que el documento sigue publicado; no confirma que siga aplicando a la nueva Ley.

**Fuentes secundarias (solo para contexto, no para fundamentar artículos)**
- EY México, boletín sobre la entrada en vigor (21-03-2025, traslado de las funciones del INAI a la Secretaría, cambios): <https://www.ey.com/es_mx/technical/tax/boletines-fiscales/nueva-ley-federal-proteccion-datos-personal-posesion-particulares>
- Lomelí Alejandre, nota sobre el aviso de privacidad bajo la Ley de 2025 (aviso simplificado, Arts. 15-16): <https://lomelialejandre.com/blog/aviso-de-privacidad-ley-2025/>

**Lo que NO se pudo verificar (no se afirma como cierto en este borrador)**
- El texto original del DOF del 20-03-2025: la página del DOF falló por error de certificado. Las fechas de publicación y entrada en vigor se tomaron del texto de la Cámara de Diputados.
- Si hay un nuevo Reglamento de la Ley o nuevos Lineamientos del Aviso de Privacidad emitidos por la Secretaría Anticorrupción y Buen Gobierno. Se buscó y no se encontró ninguno, pero la ausencia en un buscador no es prueba. El Transitorio Décimo Segundo del decreto ordena al Ejecutivo adecuar los reglamentos en 90 días naturales; no se confirmó que se haya hecho.
- Si el Reglamento de 2011 y los Lineamientos del Aviso de Privacidad de 2013 siguen siendo aplicables en lo que no se opongan a la nueva Ley.
- El sitio o canal oficial de la Secretaría Anticorrupción y Buen Gobierno para presentar solicitudes de protección de derechos.
- Cualquier regla sobre menores de edad o sobre datos biométricos fuera del texto de la Ley.
- Ningún texto de avisos de privacidad de otras empresas fue copiado; el borrador se redactó desde cero.
