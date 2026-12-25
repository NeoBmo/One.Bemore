# one.bmore: plan

**Spec:** `specs/001-one-bmore/spec.md`

**Arquitectura:** Astro genera páginas estáticas. Una sola superficie de servidor,
Astro Actions, atiende comentarios en Cloudflare Workers y habla con Supabase.

**Stack:** Astro 7.4, `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/sitemap`; en
comentarios, `@astrojs/cloudflare` 14 y `wrangler`. Supabase se usa por su API REST con `fetch`, sin cliente.

## Restricciones globales

- Sin Tailwind ni librerías de UI; CSS propio con tokens en `src/styles/tokens.css`.
- Identificadores y archivos en inglés; comentarios y commits en español.
- Solo `transform` y `opacity` en animación.
- Push, PR, deploy y paneles externos requieren a Luis.

## Decisiones

| Decisión | Porqué |
|---|---|
| Cloudflare Workers en vez de Netlify | Los estáticos no consumen límite; en Netlify gratis agotar créditos pausa todos los proyectos |
| Adaptador solo en la rama de comentarios | Hasta entonces el sitio es 100 % estático y se prueba sin cuentas |
| Astro Actions en vez de endpoint manual | Validan la entrada con Zod y dan tipos en el cliente; siguen siendo públicas, así que filtran en servidor |
| Fonts API de Astro | Autoaloja las fuentes en el build sin dependencias nuevas |
| Parallax con módulo del periodo | La capa mide `100lvh + 28px`; mover `-(y × 0.12) % 28` se ve infinito sin repintar |
| Cursor con capa perforada | Una capa negra con agujeros en cada punto; detrás solo se mueve una luz con `transform`, sin repintado |
| Fecha de edición por git | Luis no debe recordar nada. Trampa: un clon parcial la falsea, por eso el build ejecuta `git fetch --unshallow` si aplica |
| Series en artículos, sin colección de cursos | Reutiliza diseño y comentarios |
| `Comment store` como interfaz | Tests con memoria, producción con Supabase |
| `Comment store` atómico | Cada escritura es una sola llamada (`postComment`, `toggleVote`, `markAuthorDeleted`); las reglas que deben resistir peticiones simultáneas viven en el almacén, como en Postgres |
| Supabase con `fetch` en vez de `@supabase/supabase-js` | Son cuatro llamadas REST; una dependencia menos en el Worker. La clave `sb_secret_…` va en `apikey`, nunca como `Bearer` |
| Variables con `astro:env` y `getSecret()` | El esquema vive en `astro.config.mjs`; se leen en cada petición, nunca se copian al build |
| Adaptador con `imageService: 'compile'` y `session: false` | El blog no usa Cloudflare Images ni sesiones; así el Worker no pide servicios extra |
| Almacén en memoria solo en desarrollo | Sin `SUPABASE_URL` y con `astro dev`, los comentarios viven en memoria; en producción faltar Supabase da «no disponibles» |

## Mapa de archivos

| Ruta | Responsabilidad |
|---|---|
| `astro.config.mjs` | Fuentes, integraciones, redirección, plugin de fechas y esquema `astro:env` |
| `src/content.config.ts` | Esquema (RF-02 a RF-05, RF-10) |
| `src/lib/posts.ts` | Orden, filtro de borradores, series, años, fechas |
| `src/lib/remark-modified-time.mjs` | Fecha de git (RF-07, RF-08) |
| `src/styles/{tokens,base,prose}.css` | Sistema visual |
| `src/components/DotField.astro` | Fondo, parallax y luz (RF-18 a RF-20) |
| `src/components/{BaseHead,SiteHeader,SiteFooter,Logo,PostRow}.astro` | Piezas compartidas |
| `src/layouts/{Page,Post}.astro` | Plantillas |
| `src/pages/**` | Rutas |
| `src/scripts/archive-filter.ts` | Buscador y filtro (RF-13 a RF-15) |
| `src/scripts/comments.ts` | Controlador cliente de comentarios: acciones, estados, token, voto, Turnstile y foco (T14) |
| `src/scripts/comments-view.ts` | DOM del hilo y formularios solo con nodos de texto (T14) |
| `src/scripts/turnstile-client.ts` | Carga perezosa y ciclo de vida del widget de Turnstile (T14) |
| `src/components/Comments.astro` | Sección `#comentarios`: nota, estados, formulario principal y `<noscript>` (T14) |
| `src/styles/comments.css` | Estilos del hilo, comentarios y formularios (T14) |
| `src/lib/comments/ui/**` | Lógica pura de interfaz: copys/errores, votos, búsqueda en el árbol, almacenamiento y sitekey (T14) |
| `tests/comments-ui.test.mjs` | Tests puros de la interfaz de comentarios y guarda de seguridad del DOM (T14) |
| `src/lib/comments/**` | Dominio de comentarios (rama `feat/comments`) |
| `src/actions/index.ts` | Superficie de servidor: `comments.{list,post,vote,remove,readerToken}` |
| `src/lib/comments/server.ts` | Une dominio, IP y Turnstile; sin Astro, se prueba con Node |
| `src/lib/comments/supabase-store.ts` | Adaptador REST; solo llama a las funciones atómicas |
| `src/lib/comments/turnstile.ts` | Verificación del desafío con Cloudflare |
| `wrangler.jsonc`, `.dev.vars.example` | Worker `one-bemore` (el nombre del panel de Cloudflare) y variables locales de prueba, incluida `TURNSTILE_SITE_KEY` |
| `src/worker.ts` | Entrypoint propio de Cloudflare: redirección HTTPS y cabeceras de seguridad (T15) |
| `src/lib/security.ts` | Funciones puras de cabeceras, CSP y redirección (T15) |
| `src/pages/privacidad.astro` | Política de privacidad (T15) |
| `public/og-image.png`, `scripts/generate-og-image.mjs` | Imagen social genérica 1200×630 y su generador puntual (T15) |
| `tests/security.test.mjs` | Tests de cabeceras, CSP y redirección (T15) |
| `tests/launch-quality.test.mjs` | Guardas de metadatos, privacidad, enlaces y `og:image` (T15) |
| `supabase/migrations/**` | Esquema y RLS |
| `tests/*.test.mjs` | Lógica pura |

## Riesgos

| Caso | Comportamiento esperado |
|---|---|
| Artículo sin confirmar en git | Sin fecha de edición y sin fallar el build |
| Título con tildes en el buscador | «habitos» encuentra «Hábitos» |
| `?tipo=` inválido | Se ignora y se muestra todo |
| Sin artículos publicados | Inicio y archivo muestran un mensaje, no una lista vacía rota |
| Comentario con HTML | Se muestra como texto, nunca se interpreta |

## Contrato de base de datos para comentarios (T12)

La revisión independiente del dominio mostró que «leer y luego escribir» pierde contra
peticiones simultáneas: 20 envíos a la vez saltaban el límite de 5. Estas reglas viven en
Postgres, no en JavaScript, y el adaptador de Supabase debe usarlas.

| Regla | Dónde se garantiza |
|---|---|
| Límite de 5 comentarios por IP en 10 min | RPC `post_comment`: `pg_advisory_xact_lock(1, hashtext(ip_hash))`, cuenta, valida la rama e inserta en una transacción |
| Un voto por lector y comentario | `PRIMARY KEY (comment_id, voter_hash)` |
| Repetir el voto lo retira | RPC `toggle_vote`: `DELETE ... WHERE value = v RETURNING`; si no borró, `INSERT ... ON CONFLICT DO UPDATE` |
| Votos solo de +1 o -1 | `CHECK (value IN (-1, 1))` |
| Sin autovoto | `toggle_vote` compara `voter_hash` con `author_token_hash` e `ip_hash` del autor |
| Límite de votos por IP | `toggle_vote`: 60 intentos por IP en 10 min, contados en `comment_vote_events` antes de leer el comentario |
| Estados válidos | `CHECK (status IN ('visible','quarantined','hidden','deleted'))` |
| Padre del mismo artículo | Clave foránea compuesta `(parent_id, post_slug)` → `(id, post_slug)` con `on delete restrict`: se modera por estado, nunca borrando filas |
| Longitud del texto | `CHECK (char_length(body) BETWEEN 2 AND 2000)`, en puntos de código como el dominio |
| Puntuación | Vista con la suma de votos por comentario: `listByPost` devuelve `scores`, nunca los `voter_hash` |
| Acceso | RLS activo y sin políticas públicas; solo la clave secreta del servidor escribe |
| Borrado por el autor | Columna `author_deleted boolean`; `UPDATE ... SET author_deleted = true WHERE id = $1 AND author_token_hash = $2` |
| Rama abierta al votar | `toggle_vote` comprueba con un CTE recursivo que ningún ancestro esté oculto, en cuarentena o borrado |

**Tokens firmados.** El token es `aleatorio.firma`, con la firma HMAC-SHA256 de un secreto que
solo conoce el servidor (`COMMENT_TOKEN_SECRET`, al menos 32 caracteres). Quien quiera votar
sin haber comentado pide un token a una acción protegida por Turnstile.

**Riesgo residual aceptado.** Un bot que rellena el campo trampa recibe siempre éxito, así que
tras 5 envíos podría notar que no lo frena el límite por IP. Igualar ese comportamiento
exigiría guardar los envíos trampa; se decide no guardarlos.

**Endurecimiento aplicado (migración `20261108010000_comments_hardening`).** Los límites son constantes
dentro de las funciones, no parámetros; un comentario solo nace `visible` o `quarantined`; las
violaciones de restricciones se traducen a códigos (`invalid-parent`, `invalid-input`) sin copiar la
fila; nada nuevo en `public` queda abierto a `anon`.

**Obligaciones de T13 (adaptador de Supabase).**
- `CommentStore` necesita operaciones atómicas que llamen a `post_comment`, `toggle_vote` y
  `mark_author_deleted`. Nunca escribir directo en las tablas.
- `VoteError` debe incluir `rate-limited`, y el resultado de publicar, `invalid-input`.
- El adaptador nunca reenvía al navegador `error.message` ni `error.details` de la base.

**Cierre (migración `20261111000000_comments_lockdown`).**
- `EXECUTE` ya no se concede por defecto a `PUBLIC` en ningún esquema. Toda función nueva necesita
  su `grant execute on function ... to <rol>;` explícito, o fallará con «permission denied».
- Espacios de candado reservados para comentarios: 1 (comentarios por IP), 2 (votos por IP) y
  3 (un lector sobre un comentario). El orden es siempre 2 y luego 3.
- Los hashes se validan antes de tomar candados. Los eventos de voto viejos se borran para todas
  las IPs, pero solo cuando alguien vota: si nadie vota, quedan hasta el siguiente voto.

**Riesgo residual aceptado.** Si Luis cierra una rama justo entre la comprobación y la escritura,
una respuesta o un voto pueden entrar en ella. El efecto es el mismo que si hubieran llegado un
instante antes, y `thread.ts` ya oculta la rama en cuarentena.

## Servidor de comentarios (T13)

**Contrato de las acciones.** Toda respuesta del dominio llega como datos: `{ ok: true, ... }` o
`{ ok: false, error }` con un código (`challenge-failed`, `rate-limited`, `invalid-parent`, etc.).
Una falla de infraestructura (Supabase o Turnstile caídos, variables ausentes, respuesta
inesperada) sale siempre como `ActionError` `SERVICE_UNAVAILABLE` con el mismo texto; el detalle
va solo a `console.error`, y nunca incluye el mensaje de Postgres.

**Orden al publicar.** Primero lo que no gasta el desafío (texto y artículo), luego Turnstile, y al
final el dominio. Votar y borrar no piden desafío: exigen un token firmado, que solo se obtiene
comentando o con `readerToken`, que sí lo pide.

**Claves de prueba de Turnstile (secretas del Worker).** `1x0000000000000000000000000000000AA`
aprueba cualquier código y `2x0000000000000000000000000000000AA` rechaza todos; sus sitekeys de
cliente son `1x00000000000000000000AA` y `2x00000000000000000000AB`. Sirven en local; en producción
el Worker necesita la clave secreta real de Luis.

**Claves de prueba fuera de producción.** Si el Worker no corre con `astro dev` y
`TURNSTILE_SECRET_KEY` es una clave de prueba (`1x…`, `2x…` o `3x…`), los comentarios quedan «no
disponibles» en vez de abiertos a bots. Verificado con el Worker compilado.

**Verificado contra la base real (2026-11-18), como `service_role` y sin dejar filas.** Permisos de
lectura en `comments` y `comment_scores`, ejecución de las tres funciones, y formas de respuesta:
`post_comment` → `{ok, id|error}`, `toggle_vote` → texto, `mark_author_deleted` → booleano, vista →
`{comment_id, score}`. **Sin verificar:** la llamada REST con la clave `sb_secret_…` en `apikey`,
porque esa clave solo la tiene Luis. Se comprueba al desplegar (T16) o poniéndola en `.dev.vars`.

**Riesgos aceptados.**
- `list` y `remove` no tienen límite de frecuencia propio; `list` hace 1 + N/100 consultas.
  Si alguien lo martilla, gasta cuota gratuita. Mitigación futura: caché corta o `ratelimits`.
- No se compara el `hostname` que devuelve Turnstile: la restricción de dominios del widget
  en Cloudflare cumple esa función.
- Más de 1000 comentarios en un artículo: los nuevos no se mostrarían. Queda un aviso en el
  registro del Worker.
- Desplegar siempre con `npx wrangler deploy` sin `-c`: usa la configuración que genera el build
  (`dist/server/wrangler.json`). El build copia `.dev.vars` a `dist/server/`, que no se sirve.

**Riesgo abierto: pausa del plan gratuito.** Supabase pausa el proyecto tras 7 días sin
actividad (pasó el 2026-11-18). Mientras esté pausado, los comentarios quedan «no disponibles» y
el artículo sigue legible (RF-32), pero reactivarlo es manual. Pendiente de decidir con Luis.

## Interfaz de comentarios (T14)

Rama `feat/comments-ui` desde `origin/main` (T11 a T13 ya están allí). No se toca el contrato de
las acciones ni el dominio: la interfaz consume `comments.{list,post,vote,remove,readerToken}`
tal como existen. El único cambio de configuración es `TURNSTILE_SITE_KEY`, variable pública
necesaria para que el navegador pinte el widget. Sin dependencias nuevas.

### Archivos

| Ruta | Responsabilidad |
|---|---|
| `src/components/Comments.astro` | Concha estática de `#comentarios`: título oculto, nota si existe, estados, formulario principal oculto hasta que haya JS, `<noscript>` y arranque del script |
| `src/styles/comments.css` | Todo el estilo del hilo y los formularios; es global porque el script crea nodos que no llevan el atributo de ámbito de Astro |
| `src/scripts/comments.ts` | Controlador: carga el hilo, llama a las acciones, guarda token y votos, orquesta Turnstile, foco y anuncios |
| `src/scripts/comments-view.ts` | Construye el DOM del hilo y los formularios solo con `createElement`, `textContent` y atributos |
| `src/scripts/turnstile-client.ts` | Carga perezosa de `api.js`, creación, reset y retirada de widgets, callbacks |
| `src/lib/comments/ui/messages.ts` | Copys, mapeo de códigos de error a español y formato de fecha; sin DOM |
| `src/lib/comments/ui/votes.ts` | Voto local puro: alternar y puntuación optimista; sin inferencia desde el servidor |
| `src/lib/comments/ui/find-comment.ts` | Búsqueda pura y recursiva de un comentario por id en el árbol |
| `src/lib/comments/ui/storage.ts` | Token y pista de votos en `localStorage` con claves versionadas y respaldo en memoria |
| `src/lib/comments/ui/turnstile-config.ts` | Resolución pura de la sitekey (dev, producción y claves de prueba) y constantes del widget |
| `tests/comments-ui.test.mjs` | Tests con `node --test` de los módulos puros y guarda estática contra HTML interpretado |

Modificados: `src/layouts/Post.astro` sustituye el bloque condicional de la nota por
`<Comments postSlug={post.id} note={note} />`; sus estilos `.thread`, `.thread__note` y
`.visually-hidden` pasan a `comments.css`. `astro.config.mjs` añade la sitekey,
`.dev.vars.example` documenta las dos parejas de prueba completas (la que aprueba y la que
falla) y `tests/*` suma el archivo nuevo.

### Flujo y estados

1. El script busca `[data-comments]`; si no existe, termina. Resuelve la sitekey con
   `resolveTurnstileSiteKey({ configured: TURNSTILE_SITE_KEY, isDev: import.meta.env.DEV })`.
   Sin sitekey (o con una de prueba en producción) muestra «no disponibles» sin llamar a
   ninguna acción. Con sitekey, muestra «Cargando comentarios…», marca `aria-busy="true"` y
   llama a `comments.list({ postSlug, token })`.
2. Astro Actions devuelve `{ data, error }`: un fallo de dominio viene en `data` como
   `{ ok: false, error }`; una infraestructura caída viene en `error` como `ActionError`
   (`isActionError(error)` y `error.code === 'SERVICE_UNAVAILABLE'`); una entrada rechazada
   por el esquema de la acción llega como `BAD_REQUEST`. Una promesa rechazada (red) se trata
   como infraestructura. Nunca se muestra `error.message` ni un código crudo: solo el texto
   mapeado.
3. Cada `list` lleva un número de generación; al responder solo se aplica si sigue siendo la
   última. Una respuesta lenta de un `list` anterior no puede pisar un hilo más nuevo ni
   reabrir estados ya resueltos.
4. Cualquier mutación aceptada que pueda cambiar el hilo (publicar o responder visible, votar,
   borrar) actualiza el hilo con una nueva llamada a `list`; si esa recarga fallara después de
   una acción ya aceptada, se conserva el mensaje de éxito y el hilo como estaba (no se
   deshace nada). Antes de reconstruir por un `list` posterior a un voto se guardan los
   formularios de respuesta abiertos y sus borradores (id del comentario, valor y selección) y
   se restauran después; si el comentario ya no está, ese formulario no se reabre.

| Estado | Cuándo | Qué se ve |
|---|---|---|
| Cargando | `list` inicial en curso | «Cargando comentarios…»; formulario oculto |
| Vacío | `list` ok y sin comentarios | «Todavía no hay comentarios.»; si hay nota, cuelga de su línea |
| Con hilo | `list` ok con comentarios | `<ol>` de comentarios; formulario principal debajo |
| No disponibles | sin sitekey, sitekey de prueba en producción, `ActionError`/red en el `list` inicial o `invalid-post` | «Los comentarios no están disponibles.»; formulario oculto; «Reintentar» solo si el fallo puede cambiar (no sin sitekey ni con `invalid-post`); la nota y el artículo siguen |
| Error de publicación | validación previa, `post` con error de dominio, `ActionError` o red | el hilo no se toca; el borrador se conserva; mensaje en el propio formulario; `aria-invalid` en el campo que falla |
| En cuarentena | `post` ok con `status: 'quarantined'` | «Tu comentario quedó en revisión.» (o «Tu respuesta…»); no se inserta nada |
| Éxito visible | `post` ok visible | se guarda el token si viene, se recarga la lista y se enfoca el comentario nuevo (o el inicio del hilo si el id no aparece); «Comentario publicado.» o «Respuesta publicada.» |
| Error de voto | `own-comment`, `rate-limited`, `not-found`, `invalid-vote`, `no-token`, `ActionError` o red | aviso compartido; hilo, puntuación y pista local intactos tras revertir el estado optimista; el botón vuelve a estar disponible |
| Error de borrado | `forbidden`, `not-found`, `ActionError` o red | aviso compartido; el hilo no se toca; el botón vuelve a estar disponible |
| Borrado | confirmación en línea y `remove` ok | se recarga la lista; queda retirado si conserva respuestas o desaparece si no |

### Secuencia de publicación

1. Validar en cliente con `validateDraft` (mismas reglas que el servidor). Si falla, mostrar el
   error en el formulario y no tocar Turnstile.
2. Obtener el código de Turnstile del widget del formulario (cargándolo si aún no está). Sin
   código, «Completa la verificación para continuar.».
3. Llamar a `comments.post({ postSlug, parentId, alias, body, website, token, challenge })`.
4. Si `data.ok`, guardar `data.token` **antes de cualquier `list`** (también en cuarentena y en
   la respuesta trampa). El servidor solo lo envía cuando emite uno nuevo; si falta, se
   conserva el guardado. Resetear el widget: el código ya viajó.
5. Si `status === 'quarantined'`, mostrar «Tu comentario quedó en revisión.» (o «Tu
   respuesta…»), limpiar el formulario y no llamar a `list`.
6. Si es visible, llamar a `list` y buscar el id devuelto por `post` (`data.id`) con
   `findCommentById`, una función pura y recursiva sobre `PublicComment[]`; nunca
   `querySelector('#' + id)`. Si aparece, enfocar su contenedor. Si no aparece (id falso de la
   trampa o carrera con la moderación), mostrar el éxito sin inventar un nodo y enfocar
   `ol.thread__list`; si el hilo quedó vacío, el textarea del formulario.
7. Si el `list` posterior falla, conservar el mensaje de éxito, limpiar el formulario y no
   deshacer nada. El envío queda bloqueado (`aria-disabled`) hasta que la persona escriba de
   nuevo, para que un segundo clic no duplique el comentario.

### Turnstile: interfaz del cliente

`turnstile-client.ts` no conoce Astro ni el DOM del hilo; solo carga el script y gobierna
widgets.

- `loadTurnstile(): Promise<void>` es una promesa singleton. Si `window.turnstile` ya existe,
  resuelve. Si no, registra `script.onload` **antes** de insertar
  `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, con un timeout de
  10 s; si el script falla o tarda, rechaza con un error que el controlador mapea a
  `turnstile-unavailable`. Un reintento posterior vuelve a empezar la carga.
- `renderTurnstile(container, { sitekey, onToken, onExpire, onError }): TurnstileHandle`.
  Devuelve `{ getToken(), reset(), destroy() }`; por dentro guarda el `widgetId` que devuelve
  `turnstile.render` y usa `getResponse`, `reset` y `remove`. `onToken` guarda el código;
  `expired-callback` lo borra (`refresh-expired: 'auto'` lo renueva); `error-callback` y
  `timeout-callback` muestran el error de verificación.
- Solo hay un formulario de respuesta o panel de voto abierto a la vez: abrir uno cierra el
  anterior y destruye su widget.
- Cada panel o formulario lleva una generación. Cancelar incrementa la generación, destruye el
  widget y descarta callbacks tardíos; una respuesta de `readerToken` que llegue después de
  cancelar no vota.
- El widget se resetea tras toda llamada que incluya el código (`post` o `readerToken`). Si la
  validación de cliente impide enviar, no hay llamada ni reset. Un rechazo del servidor
  anterior a verificar el desafío también consume el reset: hay que resolverlo de nuevo (coste
  aceptado).

### Token y almacenamiento

- Formato válido: `^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$`, el mismo de `token.ts` y por
  debajo del tope de 200 de la acción. Se valida al leer y antes de escribir; un token
  corrupto se borra y se sigue con el respaldo en memoria.
- Se lee fresco de `localStorage` antes de cada acción (`list`, `post`, `vote`, `remove`); no
  se cachea en una variable de sesión, así otra pestaña puede escribir el suyo.
- Solo se escribe con respuestas del servidor: el `token` de `post` cuando viene y el de
  `readerToken` siempre. Nunca se inventa ni se transforma. La última escritura gana entre
  pestañas; si dos pestañas tienen tokens distintos, `mine` y el borrado reflejan el último
  guardado. Es una limitación aceptada de la identidad anónima, no un fallo de la interfaz.
- Los tokens no expiran: son una firma HMAC sin fecha. Solo dejan de valer si se rota
  `COMMENT_TOKEN_SECRET`, y esa rotación también rompe `mine` y el borrado de los comentarios
  ya publicados. El reintento de voto solo cubre `no-token`; un `forbidden` de borrado no se
  reintenta.

### Decisiones

| Decisión | Porqué |
|---|---|
| Votos sin tocar el servidor | `list` no devuelve el voto del lector y cambiarlo obligaría a tocar dominio, Supabase y tests validados. La dirección vive en `localStorage` (`onebemore:votes:v1`) como **pista de interfaz**, no como verdad del servidor: solo alimenta `aria-pressed`. La puntuación y el orden autoritativos salen siempre de `list`. La puntuación se pinta en el acto con `scoreAfterToggle` (estado optimista) y se sustituye por la de `list` al volver; si esa recarga falla, se queda el valor optimista. No se deduce el voto comparando la puntuación antes y después: con votos concurrentes un delta «válido» puede ser de otros lectores. Si se borra el almacenamiento o se vota desde otra pestaña, la pista puede quedar desfasada; no afecta a la puntuación. Mientras un `vote` está en curso se ignora otro clic en ese comentario (`aria-busy` y `finally`). |
| Sin nota, el primero abre el hilo | RF-24: sin `note` no hay línea hasta que hay comentarios; el **primer comentario raíz en el orden renderizado** (después de ordenar por votos, no el primero cronológico) lleva el rombo que antes llevaba la nota. `.thread` recibe `data-open` si hay nota o al menos un comentario. Antes de eso, vacío y formulario van sin línea; al publicar el primero se abre la línea y el formulario queda colgando de ella. |
| Nota en Astro; comentarios en cliente | La nota es artículo y debe verse sin JS (RF-10, RF-32); los comentarios dependen de Actions. |
| Turnstile explícito y perezoso | El script no se carga hasta que la persona toca un formulario o un voto. `api.js?render=explicit`, tema `dark`, `language: 'es'`, `response-field: false`. Tamaño `flexible` si el contenedor mide ≥ 300 px y `compact` (150 px) si no. Un solo formulario o panel abierto a la vez. El ciclo de vida exacto está en «Turnstile: interfaz del cliente». |
| `TURNSTILE_SITE_KEY` en `astro:env` | `envField.string({ context: 'client', access: 'public', optional: true })` en `astro.config.mjs`. `comments.ts` importa `TURNSTILE_SITE_KEY` de `astro:env/client` y llama a `resolveTurnstileSiteKey({ configured, isDev: import.meta.env.DEV })`; `turnstile-config.ts` no lee globales de Astro. Verificado en `node_modules/@astrojs/cloudflare/dist/index.js:382-385`: el adaptador carga `.dev.vars`/`.env` en `process.env` al configurar, así que `astro:env` los ve en dev y build. Sin sitekey el build no falla y el cliente muestra «no disponibles». En desarrollo, sin variable, se usa la de prueba `1x…AA`; en producción no hay valor por defecto y una clave de prueba (`1x…`, `2x…`, `3x…`) se trata como ausente, con aviso en consola. La sitekey se incrusta en el build: debe estar en el entorno de Cloudflare Workers Builds y cambiarla exige reconstruir, no basta el panel del Worker. |
| Validación de cliente con el dominio | El formulario importa `validateDraft`, `cleanText`, `charLength` y `LIMITS` de `src/lib/comments/`: mismos límites y mismo conteo por puntos de código, sin duplicar reglas. El servidor sigue mandando. El contador del cuerpo usa `charLength(cleanText(valor))` y muestra `0 / 2000`; sin `maxlength` HTML porque cuenta unidades UTF-16 y no coincidiría. |
| Votos sin iconos | Botones de texto `+` y `-` con `aria-label` «Votar a favor del comentario de {alias}» / «Votar en contra del comentario de {alias}» (sin alias, «Votar a favor de este comentario» / «Votar en contra de este comentario») y `aria-pressed`; la puntuación es texto con `aria-label="Puntuación: N"`. En `mine` no se ofrecen votos; el servidor también bloquea autovoto por token e IP. En redes compartidas (CGNAT, casa, oficina) un lector puede recibir `own-comment` aunque no sea el autor: es un riesgo conocido de T11/T12 y no se cambia en T14. |
| Borrado con confirmación en línea | «Borrar» despliega «¿Borrar este comentario?» con «Sí, borrar» y «Cancelar» (foco inicial en Cancelar, Escape cancela). Evita `window.confirm` y no rompe foco ni estilo. |
| Retirado y ramas cerradas | `removed` (oculto, borrado por Luis o por su autor) muestra solo «Comentario retirado.» y conserva la rama con sus respuestas. En `locked` no se pintan votos ni «Responder»; «Responder» depende de `canReply`. Un nodo retirado no muestra alias ni fecha (el servidor ya los envía nulos). |
| Fechas cortas en UTC | `Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })` dentro de `<time datetime>`; coherente con las fechas del sitio y estable entre navegadores. Fecha inválida: no se pinta `<time>`. |
| Sin enlaces automáticos | Cuerpo y alias salen como texto plano (`textContent`, `white-space: pre-wrap`, `overflow-wrap: anywhere`); no se convierten URLs en enlaces ni se interpreta HTML. Evita phishing y deja un render trivial de auditar. |

**Voto con y sin token.** Si hay token guardado se llama directo a `comments.vote`. Si no lo
hay, se abre debajo del comentario un panel temporal «Verifica para votar.» con Turnstile
compacto y «Cancelar»; al llegar el código se pide `comments.readerToken({ challenge })`, se
guarda el token, se vota una vez y se retira el panel. Si `vote` responde `no-token` (token
inválido o secreto rotado), se borra el token y se repite una sola vez ese camino; si vuelve a
fallar se muestra el texto de `no-token`. Cancelar retira el panel, destruye el widget,
invalida la generación y devuelve el foco al botón de voto. `own-comment`, `rate-limited`,
`not-found` e `invalid-vote` se anuncian en el aviso compartido sin tocar puntuación ni pista;
con `not-found` se recarga la lista para reflejar la rama cerrada.

### Copys y errores

| Código | Texto |
|---|---|
| `body-too-short` | El comentario necesita al menos 2 caracteres. |
| `body-too-long` | El comentario no puede pasar de 2000 caracteres. |
| `alias-too-long` | El alias no puede pasar de 40 caracteres. |
| `alias-reserved` | Ese alias está reservado. |
| `invalid-input` | Revisa el comentario antes de enviarlo. |
| `BAD_REQUEST` (esquema de la acción) | Revisa el comentario antes de enviarlo. |
| `invalid-post` | Los comentarios no están disponibles. |
| `challenge-failed` | La verificación falló. Inténtalo de nuevo. |
| `rate-limited` | Demasiados intentos seguidos. Espera unos minutos. |
| `invalid-parent` | El comentario al que respondes ya no está disponible. |
| `too-deep` | La conversación alcanzó el máximo de respuestas. |
| `no-token` | No se pudo verificar tu identidad de lector. Inténtalo de nuevo. |
| `own-comment` | No puedes votar este comentario. |
| `not-found` | Ese comentario ya no está disponible. |
| `invalid-vote` | No se pudo registrar el voto. |
| `forbidden` | No se pudo borrar el comentario. |
| `SERVICE_UNAVAILABLE` (infraestructura) o red | Los comentarios no están disponibles. |
| `missing-challenge` (cliente) | Completa la verificación para continuar. |
| `turnstile-unavailable` (cliente) | No se pudo cargar la verificación. Recarga la página. |
| Cualquier otro | No se pudo completar la acción. Inténtalo de nuevo. |

Otros textos: «Cargando comentarios…», «Todavía no hay comentarios.», «Los comentarios no están
disponibles.», «Reintentar», «Los comentarios necesitan JavaScript para cargarse.»,
«Comentario retirado.», «Comentario publicado.», «Respuesta publicada.», «Tu comentario quedó
en revisión.», «Tu respuesta quedó en revisión.», «Comentario borrado.», «Enviando…», «Comentar»,
«Responder», «Cancelar», «Borrar», «Sí, borrar», «¿Borrar este comentario?», «Verifica para
votar.». Campos: «Alias (opcional)», «Comentario», «Respuesta»; contador `0 / 2000`.

### DOM, foco y accesibilidad

Árbol normativo (lo que renderiza el servidor y lo que crea el cliente):

```
section#comentarios.thread[data-comments][aria-labelledby="comments-title"] (servidor)
├─ h2#comments-title.visually-hidden «Comentarios»
├─ div.thread__note                                (servidor, solo si hay note)
│  ├─ p.thread__label «Última anotación»
│  ├─ p (texto de la nota)
│  └─ p.thread__signature «— Luis Rodríguez»
├─ p.thread__empty[hidden] «Todavía no hay comentarios.»
│  ├─ button.comments__retry[hidden] «Reintentar»
├─ p.comments__notice[role="status"][aria-live="polite"][hidden]
├─ ol.thread__list[tabindex="-1"]                  (cliente; vacío hasta el list)
│  └─ li.comment[data-comment-id][data-indent="0"]
│     ├─ div.comment__body
│     │  ├─ header.comment__head
│     │  │  ├─ strong.comment__alias
│     │  │  └─ time.comment__date
│     │  └─ p.comment__text
│     ├─ div.comment__actions
│     │  ├─ button.comment__vote[data-vote="-1"]
│     │  ├─ span.comment__score
│     │  ├─ button.comment__vote[data-vote="1"]
│     │  ├─ button.comment__reply-toggle
│     │  └─ button.comment__delete
│     ├─ div.comment__vote-panel[hidden]          (Turnstile compacto + «Cancelar»)
│     ├─ form.comment__reply[hidden]              (textarea + alias + status + «Responder»/«Cancelar»)
│     ├─ div.comment__confirm[hidden]             (confirmación de borrado en línea)
│     └─ ol.comment__replies
│        └─ li.comment[data-indent="1"] …
├─ form.comments__form                            (servidor; hidden hasta que el list ok)
│  ├─ label + input alias, label + textarea, contador
│  ├─ div.comments__trap (input website fuera de pantalla)
│  ├─ div.comments__turnstile
│  ├─ p.comments__form-status[role="status"]
│  └─ button[type="submit"]
└─ noscript «Los comentarios necesitan JavaScript para cargarse.»
```

El formulario de respuesta y el panel de voto viven **dentro del `<li>` del comentario**, nunca
como hermanos del `<ol>`. Los `id` de formularios son internos y secuenciales; el
`data-comment-id` solo se usa para buscar el nodo en un mapa, nunca en un selector.

- `#comentarios [hidden] { display: none !important; }`: el proyecto ya sabe que un `display`
  de autor gana al atributo `hidden`; esta regla cubre las clases del componente (vacío, aviso,
  paneles y formularios). `<noscript>` no se oculta.
- `.thread` no tiene línea por defecto. `.thread[data-open]` añade
  `padding-left: 1.5rem; border-left: 1px solid var(--color-rule)`. El servidor pone
  `data-open` si hay `note`; el cliente lo pone si hay nota o al menos un comentario. El rombo
  de apertura va en `.thread__note` si hay nota; si no, en el **primer comentario raíz en el
  orden renderizado** (después de ordenar por votos), con la clase `comment--opener`. No se
  usa el primero cronológico.
- Geometría a 375 px: `--space-gutter` mide `clamp(1.25rem, 0.8rem + 2.2vw, 2.5rem)`, unos
  21 px por lado; el hilo abierto suma 24 px de padding y 1 px de borde; `--thread-step` es
  1.25rem (20 px) hasta 480 px y 1.5rem desde ahí. El comentario visible más profundo
  (indent 3) dispone de 375 − 2×21 − 25 − 3×20 ≈ 248 px (250 px con el mínimo de 20). Su
  formulario de respuesta y el Turnstile compacto de 150 px caben sin scroll horizontal; el
  widget flexible (mínimo 300 px) no. A partir de indent 3 no se añade sangría ni línea.
  Alias y cuerpo usan `overflow-wrap: anywhere`, los botones envuelven con `flex-wrap`, y los
  formularios y el contenedor de Turnstile llevan `min-width: 0; max-width: 100%`.
- Formulario principal renderizado en Astro y oculto (`hidden`) hasta que el hilo carga;
  respuestas y panel de voto se crean con JS. Campos con `<label>` visible, `novalidate`,
  `autocomplete="nickname"` en alias y `autocomplete="off"` en el cuerpo. Trampa `website`
  fuera de pantalla, `aria-hidden="true"`, `tabindex="-1"`, sin `display: none`.
- Anuncios: un único aviso global `p.comments__notice[role="status"][aria-live="polite"]` para
  éxito de publicación, voto y borrado. Cada formulario tiene su propio mensaje
  `role="status"` solo para los errores de ese formulario, enlazado con `aria-describedby` y
  con `aria-invalid` en el campo que falla. Nada se anuncia dos veces.
- Foco (destinos visibles; nunca el `h2` oculto):

| Situación | Destino |
|---|---|
| `body-too-short`, `body-too-long`, `invalid-input`, `BAD_REQUEST` | textarea del formulario |
| `alias-too-long`, `alias-reserved` | campo alias |
| `challenge-failed`, `missing-challenge`, `turnstile-unavailable` | contenedor del widget (`tabindex="-1"`); si no existe, botón de envío |
| `rate-limited`, `invalid-parent`, `too-deep` | mensaje del formulario (`tabindex="-1"`) |
| `SERVICE_UNAVAILABLE` (o red) en la carga inicial | mensaje de estado (`tabindex="-1"`) o «Reintentar» |
| error de `vote` (`own-comment`, `rate-limited`, `not-found`, `invalid-vote`, `no-token`, red) | botón de voto pulsado (el motivo se anuncia en el aviso compartido) |
| error de `remove` (`forbidden`, `not-found`, red) | botón «Borrar» |
| voto aceptado | mismo botón de voto |
| `post` visible encontrado | contenedor del comentario nuevo (`tabindex="-1"`) |
| `post` visible no encontrado o `list` posterior fallido | `ol.thread__list` (`tabindex="-1"`); si está vacío, textarea del formulario |
| borrado aceptado | hueco retirado si permanece; si no, `ol.thread__list` |

- Nombres accesibles contextuales: «Responder a {alias}», «Votar a favor del comentario de
  {alias}», «Votar en contra del comentario de {alias}» y «Borrar tu comentario». Sin alias,
  «Votar a favor de este comentario» / «Votar en contra de este comentario». Al abrir una respuesta, foco a la textarea, `aria-expanded`/`aria-controls`
  en «Responder»; al cancelar o pulsar Escape vuelve a «Responder». La confirmación de borrado
  («¿Borrar este comentario?», «Sí, borrar», «Cancelar») pone el foco inicial en «Cancelar» y
  Escape la cierra. Enviar, votar y borrar comparten guarda: `aria-disabled="true"`, un flag
  en JS y `finally` para restaurar; mientras un voto está en curso, las acciones de ese
  comentario llevan `aria-busy="true"` y se ignoran clics; un segundo clic no duplica la
  acción.
- Todo control es `<button type="button">` salvo el envío de formulario; áreas táctiles de al
  menos 2 rem; foco visible global (`:focus-visible` discontinuo rosado); sin imágenes ni
  emojis; estado activo del voto solo con `aria-pressed` + color de acento (lo que se toca).
- Estilos con tokens existentes, sin `border-radius` en ningún control, sin colores nuevos.
  Rosado solo en hover/focus/estado activo de lo interactivo y en el borde del campo con
  error. Se conserva `.press`; cualquier animación nueva (p. ej. fundido breve del formulario
  de respuesta) va dentro de `prefers-reduced-motion: no-preference` y usa solo `transform` u
  `opacity`.
- Sin JavaScript: el formulario queda oculto por su atributo `hidden`, la nota (si existe) se
  ve, y `<noscript>` muestra «Los comentarios necesitan JavaScript para cargarse.».

### Seguridad

- El DOM de comentarios se construye solo con `document.createElement`, `textContent` y
  `setAttribute`; prohibidos `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`
  y `set:html` con datos de lector. Un test estático lo comprueba.
- Alias, cuerpo y fechas se tratan como datos; nunca se usan en selectores, `id` ni URLs. Los
  `id` de formularios de respuesta son secuenciales internos, no vienen del servidor.
- Token del lector en `localStorage` bajo `onebemore:token:v1`; se valida con el patrón de
  `token.ts` (≤ 200) al leer y antes de escribir; uno corrupto se borra. Se lee fresco antes
  de cada acción y se envía solo en el cuerpo, nunca en URL, DOM, consola ni mensajes. Si el
  almacenamiento falla (modo privado, bloqueo), se usa memoria durante la sesión. Votos en
  `onebemore:votes:v1`; se validan valores `1`/`-1` y se ignoran entradas corruptas. Los mapas
  por id usan objeto sin prototipo para que un id `__proto__` no toque el prototipo.
- No se piden ni muestran hashes ni IPs (el contrato público ya no los trae). No se muestra
  `error.message` de `ActionError`. La sitekey es pública; la secreta y los demás secretos
  siguen solo en el Worker.

### Pruebas y verificación

Tests nuevos en `tests/comments-ui.test.mjs` (TDD antes de cada módulo):

- `messages.ts`: cada código de la tabla devuelve su texto exacto, incluidos `BAD_REQUEST` y
  `SERVICE_UNAVAILABLE`; códigos desconocidos y claves de prototipo (`constructor`,
  `__proto__`) caen al texto genérico; un `ActionError` con `SERVICE_UNAVAILABLE` devuelve
  «Los comentarios no están disponibles.» y nunca incluye `error.message`; fechas ISO válidas
  e inválidas.
- `votes.ts`: alternar el mismo voto lo retira; cambiar de signo; `scoreAfterToggle` para
  añadir, retirar y cambiar en ambos signos con puntuación 0, negativa y positiva. Sin
  inferencia por delta: no existe `voteAfterAuthoritative` ni tests de reconciliación.
- `storage.ts`: claves versionadas; ida y vuelta de token y votos; JSON corrupto o valores
  distintos de `±1` ignorados; token con formato inválido se borra; almacenamiento que lanza
  excepciones cae a memoria sin romper; id `__proto__` aislado; la última escritura gana.
- `turnstile-config.ts`: en desarrollo sin variable devuelve la sitekey de prueba; en
  producción sin variable, `undefined`; en producción una clave de prueba (`1x…`, `2x…`,
  `3x…`) devuelve `undefined` y el motivo `test-key-in-production` (el controlador lo pasa a
  `console.warn`); valor configurado recortado; vacío cuenta como ausente; URL con
  `render=explicit`.
- `findCommentById`: encuentra en raíz y en ramas profundas, devuelve `null` si no está y no
  se deja engañar por ids repetidos o inexistentes.
- Guarda estática: `src/scripts/comments*.ts`, `src/scripts/turnstile-client.ts` y
  `src/components/Comments.astro` no contienen `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
  `document.write` ni `set:html`.

Verificación en navegador real (`npm run dev` con almacén en memoria y `.dev.vars` con la
sitekey y la secreta de prueba completas: `1x00000000000000000000AA` /
`1x0000000000000000000000000000000AA`; la pareja que falla es `2x00000000000000000000AB` /
`2x0000000000000000000000000000000AA`). Reiniciar `astro dev` entre escenarios para no chocar
con el límite de 5 comentarios por 10 minutos.

1. **La sitekey llega de verdad.** Con un valor ficticio con formato real (`0x4…`) en
   `.dev.vars`, comprobar en el iframe del widget o en el error de consola que llega ese valor,
   no el fallback; restaurar la clave de prueba. Sin sitekey, «no disponibles» sin llamar a
   `list`. En producción, una sitekey de prueba se trata como ausente.
2. Artículo sin nota (el caso normal hoy): al cargar no hay línea; vacío + formulario; publicar
   un comentario con alias vacío crea «Lector-XXXXXX», guarda el token antes de listar, abre la
   línea con rombo en el primer comentario renderizado, enfoca el comentario nuevo y deja
   «Borrar» (`mine`) tras recargar.
3. Artículo con `note` (añadir una nota temporal a un `.md` local y revertir antes de cerrar):
   el hilo nace de la anotación y los comentarios cuelgan de su línea; sin comentarios aparece
   el vacío debajo de la nota.
4. Validación: 1 carácter, 2001 caracteres, alias de 41, alias `Luis` muestran su texto y no
   envían; el contador cuenta puntos de código; HTML `<b>x</b>` y URL se ven como texto.
5. Cuarentena: texto con mayúsculas > 70 %, enlace de más o carácter repetido 8 veces muestra
   «quedó en revisión» y no aparece en la lista. Rellenar la trampa con DevTools da respuesta
   de éxito, guarda el token si viene y no crea comentario; el foco va a `ol.thread__list`.
6. Respuestas: abrir, cancelar con botón y Escape, publicar; anidar hasta 5 niveles comprueba
   que a partir del cuarto no crece la sangría ni hay scroll horizontal a 375 px; «Responder»
   desaparece cuando `canReply` es falso. Abrir un formulario de respuesta, escribir y votar en
   otro comentario: el formulario y su borrador siguen abiertos tras el re-render.
7. Borrado y ramas: comentario con una respuesta, borrar el padre → queda «Comentario
   retirado.» con la respuesta visible y sin votos ni «Responder» en toda la rama; borrar una
   hoja sin respuestas la hace desaparecer; Escape cancela la confirmación; un `forbidden` no
   reintenta.
8. Votos: el comentario propio no muestra votos; el voto real exige dos identidades/IP
   distintas: `127.0.0.1` y `[::1]`/`localhost` si el servidor escucha en ambas, o dos
   dispositivos en redes distintas. Sin eso, el éxito del voto no se da por verificado: T14c
   queda `implementada` pero **no validada**, y se dice. No se usa la intercepción de DevTools
   como evidencia.
9. Fallos: quitar `COMMENT_TOKEN_SECRET` y reiniciar → «no disponibles» + «Reintentar»;
   restaurar y reintentar → vuelve el hilo. Un `post` con la infraestructura caída conserva
   hilo y borrador y muestra el error en el formulario; un `vote`/`remove` caído deja el hilo
   intacto y avisa en el aviso compartido. Bloquear `challenges.cloudflare.com` en DevTools →
   error de verificación sin romper el artículo; desactivar JS → nota y mensaje de
   `<noscript>`; bloquear almacenamiento del sitio → sigue funcionando en memoria; build sin
   variables (`npm run build`) pasa y la página muestra «no disponibles».
10. Escritorio y 375 px, `prefers-reduced-motion`, teclado completo y consola limpia en el
    flujo normal (los bloqueos forzados de red pueden dejar su aviso de red del navegador).

Comandos de cierre: `npm run test`, `npm run lint` y `npm run build`. Después, revisión
independiente de otra familia y aprobación de Luis antes de cerrar T14. T14 puede cerrarse
como interfaz implementada, pero la validación final de comentarios no se da por hecha sin la
puerta de integración de T16: Worker compilado + Supabase real + Turnstile real + dominio
final, con `list`, `post` visible, voto desde otra red, borrado y cuarentena, y limpieza.

## Puerta de calidad (T15)

Rama `chore/launch`, perfil `con-suite`, sin dependencias nuevas y con TDD. Luis ya
autorizó push, PR y merge de `chore/launch` a `main` al cerrar T15; el renombre ya está
hecho (`NeoBmo/One.Bemore`, fork de `ROCKOdeveloper/blogrdeveloper`) y las decisiones de
datos públicos siguen cerradas (responsable Luis Rodríguez, contacto
`https://github.com/NeoBmo`, jurisdicción Colombia). El despliegue no se da por
automático: se confirma con Luis y se verifica tras el merge.

### Archivos

| Ruta | Responsabilidad |
|---|---|
| `wrangler.jsonc` | `main: "./src/worker.ts"` y `assets.run_worker_first: true`; conserva `directory`, `binding: "ASSETS"`, `observability` y `compatibility_date` |
| `src/worker.ts` | Entrypoint de Cloudflare: redirección HTTPS, `/about` con consulta, assets en dev, llamada a `handle` del adaptador y aplicación de cabeceras |
| `src/lib/security.ts` | `SECURITY_HEADERS`, `httpsRedirect(url)` y `applySecurityHeaders(response, options)`; puro, sin Astro ni Cloudflare, testeable con Node |
| `src/components/BaseHead.astro` | Sustituye el `<script is:inline>` de `pagereveal` por `<script is:inline src="/scripts/navigation-direction.js"></script>` y añade `og:image` y Twitter/X |
| `public/scripts/navigation-direction.js` | Script clásico del propio origen que registra `pagereveal` antes de la primera revelación (extraído de `BaseHead.astro`) |
| `src/components/SiteFooter.astro`, `src/layouts/Page.astro` | Opción A: pie en todas las páginas y enlace «Privacidad» |
| `src/pages/privacidad.astro` | Página `/privacidad/` con `Page` y `prose.css` |
| `public/og-image.png` | PNG 1200×630, genérico para todo el sitio |
| `scripts/generate-og-image.mjs` | Generador puntual con `sharp` (ya instalado como dependencia de Astro); no entra en build ni en `package.json` |
| `tests/security.test.mjs` | Tests puros de cabeceras, CSP, redirección y aplicación a respuestas |
| `tests/launch-quality.test.mjs` | Guardas estáticas de `og:image`, metadatos, ausencia de scripts inline, enlace legal y contenido esencial de privacidad |

No se tocan `package.json`, `package-lock.json`, Supabase ni el dominio/acciones de
comentarios. `astro.config.mjs` sí se toca: `vite.build.assetsInlineLimit: 0` evita
que ningún asset se incruste en el HTML; los scripts se emiten como archivos externos
con `src`, sin `'unsafe-inline'` en `script-src`.

### Cabeceras de seguridad

Se emiten desde el Worker para que cubran páginas, respuestas de Actions, assets,
redirecciones y 404. No sirve `_headers` en `public/`: solo aplica a assets estáticos,
no a respuestas del Worker (documentado por Astro), y `security.csp` de Astro emite
`<meta>` (sin `frame-ancestors` ni HSTS) y tiene limitaciones con Shiki y estilos
inline. Con `assets.run_worker_first: true` toda petición pasa por `src/worker.ts`
antes de servir el asset, así que ninguna respuesta queda sin cabeceras.

| Cabecera | Valor exacto |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `X-Frame-Options` | `DENY` |

- **Por qué cada pieza de la CSP.** `script-src` solo admite el bundle propio
  (`/_astro/*.js`, más `/scripts/navigation-direction.js` que ya es `'self'`) y el script
  de Turnstile (`challenges.cloudflare.com`, documentado por Cloudflare); ningún script
  usa `is:inline` con cuerpo inline. `frame-src` permite el iframe de Turnstile y
  `connect-src` incluye `'self'` para Astro Actions y `challenges.cloudflare.com` por si
  Turnstile hace peticiones (pre-clearance). `style-src` lleva `'unsafe-inline'` porque
  `<Font>` de Astro (`node_modules/astro/components/Font.astro:26`) emite un `<style>`
  inline con `@font-face` y la variable `--font-reading`, y `inlineStylesheets: 'auto'`
  puede insertar CSS pequeño en `<style>` (`plugin-css.js`, umbral de 4096 bytes);
  además Shiki (`css-variables`) y `view-transition-name` en `Post.astro`/`PostRow.astro`
  usan atributos `style`. No se renderiza HTML de usuario (el texto de comentarios se
  inserta con `textContent`), así que el riesgo de estilos inline es bajo y `script-src`
  sigue estricto; si se quisiera quitar `'unsafe-inline'` habría que externalizar el CSS
  de la fuente y usar hashes, fuera del alcance de T15. `img-src` necesita `data:` por la
  máscara SVG de `base.css`. La fuente la autoaloja Astro en `/_astro/`, así que no hay
  orígenes externos de fuentes. `frame-ancestors 'none'` y `X-Frame-Options: DENY`
  impiden incrustar el sitio; no afectan al iframe de Turnstile.
- **HSTS conservador.** Sin `includeSubDomains` ni `preload` para no comprometer
  subdominios; solo se añadirá `includeSubDomains`/preload con dominio propio y
  decisión de Luis. El navegador ignora HSTS sobre HTTP, pero la redirección ya lo pasa
  a HTTPS.
- **Desarrollo.** En `astro dev` (`import.meta.env.DEV`) se omiten las cabeceras CSP
  para no romper la barra de desarrollo de Astro (usa estilos en shadow DOM y HMR);
  el resto de cabeceras no molesta. `astro preview` y producción sí llevan CSP. La
  verificación de CSP se hace sobre el build (`npm run preview` o producción).
  Con `run_worker_first: true`, el handler del adaptador 14.4.9 no sirve los assets de
  Vite ni de `public/` en dev: `devMatch` devuelve la ruta 404 antes de consultar
  `ASSETS`. Por eso, solo en `astro dev`, `src/worker.ts` intenta primero `ASSETS` para
  GET/HEAD (salvo segmentos que empiezan por punto) y, si da 404, delega en `handle`;
  en producción no se ejecuta.
- **Sin cookies, sin consentimiento.** No hay cookies propias ni analítica, de modo que
  no hace falta banner; la política de privacidad lo explica.

### Entrypoint y módulo de seguridad

`wrangler.jsonc`:

```jsonc
{
  "main": "./src/worker.ts",
  "assets": {
    "directory": "./dist/client",
    "binding": "ASSETS",
    "run_worker_first": true
  }
}
```

`src/worker.ts` importa `{ handle }` de `@astrojs/cloudflare/handler` (exportado por
`@astrojs/cloudflare` 14.4.9; mismo patrón recomendado por la documentación del
adaptador) y exporta `{ async fetch(request, env, ctx) }`:

1. Construye `new URL(request.url)` y llama a `httpsRedirect(url)`; si devuelve destino,
   responde `308` con `Location` y cabeceras de seguridad aplicadas.
2. Si la ruta (sin barra final) coincide con `REDIRECTS` de `astro.config.mjs` (`/about`),
   responde `301` a `/sobre-mi/` conservando la consulta. Con `run_worker_first`, `handle`
   no hace match de esa ruta y `_redirects` devolvería 200 en la URL antigua.
3. Si no, obtiene la respuesta: en `astro dev` prueba `env.ASSETS.fetch(request.url)` para
   GET/HEAD sin segmentos que empiezan por punto y, si no da 404, la usa (Vite y `public/`);
   si no, `await handle(request, env, ctx)`. En producción siempre `handle`, que sirve
   assets, páginas y Actions.
4. Devuelve `applySecurityHeaders(response, { csp: !import.meta.env.DEV })`.

`handle` tipa `env` y `ctx` con `Env`/`ExecutionContext` globales de Cloudflare que no
están instalados como dependencia; con `skipLibCheck` de Astro se usa
`Parameters<typeof handle>[1]` y `[2]` en el entrypoint para no añadir dependencias. Si
`astro check` se queja, se añaden declaraciones ambientales mínimas en `src/env.d.ts`
sin instalar `@cloudflare/workers-types`.

`src/lib/security.ts` (puro):

- `SECURITY_HEADERS: Readonly<Record<string, string>>` con los seis valores de la tabla.
- `httpsRedirect(url: URL): string | null`: devuelve `null` si el protocolo no es
  `http:` o si el host es loopback (`localhost`, `127.0.0.1`, `::1`, `[::1]`,
  `0.0.0.0`); si no, devuelve la misma URL con `https:`, misma ruta y consulta, sin
  puerto `:80`.
- `applySecurityHeaders(response: Response, options?: { csp?: boolean }): Response`:
  conserva estado, `statusText`, cuerpo y cabeceras originales, sobrescribe las seis
  cabeceras de seguridad y reañade una a una las `Set-Cookie` si el runtime expone
  `getSetCookie()`; con `csp: false` omite solo `Content-Security-Policy`. Funciona con
  cuerpo `null` (204, 304, HEAD y redirecciones). Es idempotente: aplicarla dos veces no
  duplica cabeceras.

Efecto de `run_worker_first: true`: todos los requests (incluidos assets) cuentan como
invocación del Worker; con 100 000/día gratis y un blog personal es aceptable a cambio
de cubrir también assets y 404. `observability` ya está activo para vigilarlo.

### Redirección HTTPS

Solo en producción no local: una petición `http://one-bemore.neobmo.workers.dev/blog/?tipo=reflexion`
responde `308` (permanente, conserva método y cuerpo) a la URL equivalente con `https://`.
`astro dev` y `astro preview` en `http://localhost:*` no redirigen, para poder trabajar
en local. La redirección se evalúa antes de `handle`; su respuesta también lleva las
cabeceras de seguridad. Si más adelante se activa «Always Use HTTPS» en Cloudflare, la
redirección del Worker no llega a ejecutarse y no estorba. Si un proxy intermedio
confunde el esquema, se revisará con `cf-visitor` como alternativa.

### Política de privacidad y pie

`/privacidad/` (`src/pages/privacidad.astro`, `title="Privacidad"`, `.prose`) debe decir
la verdad del código, sin textos de relleno:

- **Responsable:** Luis Rodríguez, contacto `https://github.com/NeoBmo`, Colombia.
  Fecha de actualización visible.
- **Datos que se tratan al comentar:** alias (opcional; si se omite se genera
  `Lector-XXXXXX`), texto, comentario padre, fecha, estado de moderación
  (`visible`/`quarantined`/`hidden`/`deleted`) y marca `author_deleted`; IP solo como
  hash SHA-256 con sal secreta (`IP_HASH_SALT`, nunca en claro; IPv6 normalizada a /64);
  token de lector en `localStorage` (`onebemore:token:v1`) y solo su hash SHA-256 en
  Supabase; votos (`±1`) con hash de lector e IP, y registros de voto por IP en
  `onebemore:votes:v1` y en la tabla de eventos, que se purgan al siguiente voto. No hay
  cuentas, correo ni cookies propias.
- **Finalidades:** publicar, moderar (incluida cuarentena automática), ordenar por
  votos, permitir que el autor borre lo suyo y prevenir abuso (límite de 5 comentarios
  y 60 votos por IP cada 10 minutos, campo trampa y Turnstile).
- **Turnstile:** solo se carga al interactuar con comentarios; el widget viene de
  `challenges.cloudflare.com` y Cloudflare recibe datos técnicos (IP, navegador) según su
  propia política; enlazar la política de Cloudflare.
- **Proveedores:** Cloudflare (Worker y Turnstile) y Supabase (base de datos en
  `sa-east-1`, Brasil) como encargados; no se venden ni ceden datos a otros.
- **Conservación:** comentarios mientras exista el blog o hasta su borrado/solicitud;
  los eventos de voto se purgan al votar; no hay purga automática de comentarios. El
  autor puede borrar su comentario con su token (puede quedar «Comentario retirado.»).
- **Derechos (Colombia):** Ley 1581 de 2012 y Decreto 1377 de 2013; conocer, actualizar,
  rectificar, suprimir y revocar la autorización; presentar quejas ante la
  Superintendencia de Industria y Comercio (SIC); cómo ejercerlos mediante el borrado
  con token o el contacto de GitHub.
- **Sin cookies ni rastreadores:** no hay analítica, publicidad ni perfilado; por eso no
  hay banner de cookies.

**Enlace en todas las páginas (opción A aprobada 2026-12-24).** Se implementó la opción A, recomendada por RF-43 y aprobada el 2026-12-24:

| Opción | Qué cambia | Estado |
|---|---|---|
| A | `SiteFooter` añade un enlace `Privacidad` (`ink-link`) y `Page.astro` pone `footer = true` por defecto; todas las páginas llevan pie | **Aprobada** - enlaces en inicio, `/blog/`, `/sobre-mi/`, artículos, 404 y `/privacidad/` |
| B | Se mantiene `footer = false` por defecto; «Privacidad» entra en `SiteHeader` (variante página y variante artículo) y se añade una nota con enlace en `Comments.astro`; el pie de inicio también enlaza | Descartada (opción A aprobada) |

### Imagen social (`og:image`)

- **Archivo:** `public/og-image.png`, PNG 1200×630, fondo negro `#000`, la cara del
  dibujo en rosado `#f472b6` (reutilizando el trazado de `favicon.svg`/`face.svg`),
  «One.Bemore» en `#ececec` y «Un cuaderno abierto.» en `#9a9a9a`; sin esquinas
  redondeadas, sin degradados. Se sirve en `/og-image.png`.
- **Reproducible:** `scripts/generate-og-image.mjs` compone un SVG con esos elementos y
  lo rasteriza con `sharp` (`node scripts/generate-og-image.mjs`), ya presente en
  `node_modules` como dependencia de Astro. Es una ejecución puntual, no forma parte de
  `npm run build`; el PNG se versiona. Si en el futuro no hubiera Sharp, se regenera a
  mano con estas medidas y colores.
- **Metadatos en `BaseHead.astro`:** `const image = new URL('/og-image.png', Astro.site)`
  y etiquetas `og:image` (absoluta), `og:image:width` `1200`, `og:image:height` `630`,
  `og:image:type` `image/png`, `og:image:alt`; `twitter:card` `summary_large_image`,
  `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`. Se
  conservan `og:type` (`article` en artículos), `og:locale es_CO`, canonical y el resto.
- **Alcance:** imagen genérica para todas las páginas; la imagen por artículo sigue en
  «Después». Los recolectores sociales pueden cachear metadatos viejos tras desplegar.

### Dependencias de build (`npm audit`)

Estado de partida (2026-12-23): `npm audit` da 13 avisos (7 moderate, 6 high) **solo en
herramientas de build** (`wrangler`, `@cloudflare/vite-plugin`, `miniflare`, `ws`,
`css-select` y `domutils` vía `astro → svgo`), 0 en runtime. `npm audit fix --dry-run`
propone subidas no-major que dejarían el total en 13; el resto exige cambios breaking
(Astro incluido). Decisión: **no ejecutar `npm audit fix` ni `--force` en T15** y no
tocar `package.json`/`package-lock.json`; verificar y anotar `npm audit --omit=dev`
(hoy da 13, los mismos avisos de build: la compilación de Astro empaqueta
`@astrojs/cloudflare`/`@astrojs/mdx` y `wrangler` como dependencias de producción de su
propio build, sin exposición aparente en el runtime de producción) y el recuento completo
con fecha en el Registro. Aceptar esos 13 avisos queda pendiente de decisión de Luis;
cualquier cambio de dependencias en T15, prohibido. El arreglo se pospone como
«Revisar dependencias de build tras el lanzamiento» (en `spec.md`, Sugerencias).

### Verificación y pruebas

**Tests (TDD antes de cada módulo).**

- `tests/security.test.mjs`: `httpsRedirect` (https y loopback dan `null`; HTTP público
  conserva ruta y consulta; puerto 80 fuera); `SECURITY_HEADERS` con la CSP exacta
  (Turnstile en `script-src`/`frame-src`/`connect-src`, `'unsafe-inline'` solo en
  `style-src`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri` y
  `form-action` en `'self'`, sin `unsafe-eval` ni `unsafe-inline` en `script-src`);
  `applySecurityHeaders` sobre 200, 204/304, HEAD, 404 y respuesta con dos `Set-Cookie`
  (conserva estado, cabeceras y cuerpo; sobrescribe cabeceras de seguridad; `csp: false`
  omite solo CSP; idempotente).
- `tests/launch-quality.test.mjs`: `public/og-image.png` tiene firma PNG y cabecera IHDR
  1200×630; `BaseHead.astro` contiene `og:image`, dimensiones, tipo, alt y las etiquetas
  de Twitter/X; ningún `.astro` de `src/` tiene `<script is:inline>` con cuerpo inline
  (el único `is:inline` es `<script is:inline src="/scripts/navigation-direction.js">`);
  `/privacidad/` existe y su contenido cubre responsable, contacto, hashes,
  `localStorage`, Turnstile, Supabase, conservación y derechos; el enlace «Privacidad»
  está en los componentes que correspondan a la opción aprobada.
- Guardar que `wrangler.jsonc` declara `main: "./src/worker.ts"` y
  `assets.run_worker_first: true`.

**Comandos y comprobaciones locales.**

1. `npm run test`, `npm run lint`, `npm run build` pasan sin variables de entorno.
2. `dist/server/wrangler.json` lleva `run_worker_first: true` y un `main` que apunta al
   worker compilado desde `src/worker.ts` (no al entrypoint por defecto
   `@astrojs/cloudflare/entrypoints/server`); `npx wrangler deploy --dry-run` (sin
   desplegar) termina correctamente.
3. `npm run dev`: home, `/blog/`, `/sobre-mi/`, artículo y `/privacidad/` cargan; CSS,
   fuentes, `/favicon.svg`, `/og-image.png`, `/rss.xml` y buscador funcionan; la barra de
   desarrollo de Astro se usa con normalidad (CSP omitida en dev).
4. `npm run preview`: comprobar cabeceras en `/`, `/blog/`, `/sobre-mi/`, `/privacidad/`,
   un artículo, `/rss.xml`, `/sitemap-index.xml`, `/robots.txt`, `/favicon.svg`,
   `/og-image.png`, un asset `/_astro/*`, una ruta 404 y `/_actions/comments.list/`;
   `/about` redirige a `/sobre-mi/` con cabeceras; `/.dev.vars`, `/.env`, `/.git/config`,
   `/server/` y `/dist/` siguen en 404 con cabeceras. En navegador real (escritorio y
   375 px), la consola no muestra violaciones CSP; las transiciones adelante/atrás/subir
   siguen funcionando con `/scripts/navigation-direction.js` (registro temprano de
   `pagereveal`); `view-transition-name` y la fuente se aplican; el widget
   de Turnstile carga bajo CSP con una sitekey ficticia de formato real (`0x4…`) en el
   build (Turnstile real y flujo de comentarios se validan en T16).
5. `npm audit --omit=dev` y `npm audit`: anotar resultados y fecha.
6. Revisión visual de `/privacidad/`, pie elegido y `og-image.png` en escritorio y
   375 px, con `prefers-reduced-motion`; pasar `web-quality-gate` y medir rendimiento
   móvil con Lighthouse o `slow-network-check` sobre preview/producción, guardando la
   evidencia en `.astro/` (ignorado por git) y el resumen en el Registro, sin inventar
   métricas.

**Despliegue y verificación post-deploy.**

1. Antes de fusionar: revisión independiente de otra familia (`blind-review`) con
   `APROBADO` y aprobación de Luis; luego push, PR y merge de `chore/launch` a `main`
   (ya autorizados).
2. Tras el merge, comprobar si el sitio producido se actualizó (hay un workflow de
   keepalive, no de deploy; no dar por hecho Workers Builds). Si no se actualizó, pedir
   a Luis desplegar: `npm run build` y `npx wrangler deploy` sin `-c` (usa
   `dist/server/wrangler.json`; `.dev.vars` copiado a `dist/server/` no se sirve), o desde
   el panel de Cloudflare.
3. Sobre producción (`https://one-bemore.neobmo.workers.dev` o dominio final): cabeceras
   en rutas, assets y 404; `http://<host>/<ruta>?x=1` responde `308` con `Location`
   `https://…`; `https://<host>/og-image.png` responde 200 `image/png`; HTML con
   `og:image`/Twitter absolutos y enlace «Privacidad» en todas las páginas; `/privacidad/`
   correcta; Turnstile real carga sin violaciones CSP y el flujo de comentarios se
   completa (puerta de integración de T16); consola limpia también a 375 px. Anotar el
   resultado y la fecha en el Registro.

### Riesgos y decisiones

| Caso | Decisión o comportamiento |
|---|---|
| `run_worker_first: true` | Todo request pasa por el Worker y consume invocación; con 100 000/día y tráfico bajo es aceptable para cubrir assets y 404. Si se acercara al límite, revisar plan o patrones selectivos (perdiendo cabeceras en assets) |
| Entrypoint propio y adaptador | `@astrojs/cloudflare` va fijado `^14.4.9`; el build debe compilar `src/worker.ts` como worker (el `main` del `dist/server/wrangler.json` generado apunta al artefacto compilado) y conservar `run_worker_first: true`. Verificar dev, preview, build y `deploy --dry-run`; no actualizar el adaptador en T15 |
| CSP rompe Turnstile o una animación | `tests/launch-quality.test.mjs` impide nuevos `<script is:inline>` con cuerpo inline; si Turnstile necesita otro origen, añadir solo el que documente Cloudflare, nunca `'unsafe-inline'` en scripts. Verificar el widget en preview con sitekey ficticia y en producción con la real |
| `style-src 'unsafe-inline'` | Necesario para el `<style>` inline de `<Font>` (Astro), CSS pequeño inline y atributos `style` de Shiki/`view-transition-name`; `script-src` sigue sin `'unsafe-inline'` ni `'unsafe-eval'` y no se renderiza HTML de usuario. Quitarlo exigiría externalizar el CSS de la fuente y hashes |
| Redirección HTTPS y proxies | Solo `http:` fuera de loopback; si Cloudflare añade «Always Use HTTPS» o un proxy cambia el esquema, comprobar que no hay bucles; alternativa `cf-visitor` si hiciera falta |
| HSTS | `max-age=31536000` sin subdominios ni preload; no ampliar sin decisión de Luis y dominio propio con todos los subdominios en HTTPS |
| Privacidad desactualizada | El texto sigue al código (hash de IP, token, votos, Turnstile, Supabase); los tests guardan los puntos esenciales y cualquier cambio en datos de comentarios obliga a revisar `/privacidad/` |
| `og:image` genérica y caché social | La imagen por artículo queda para después; tras desplegar, las redes pueden mostrar metadatos viejos hasta refrescar su caché |
| `npm audit` | 13 avisos solo de tooling/build documentados; `--omit=dev` debe ser 13 (mismos avisos); prohibido `--force` o cambios major en T15; revisión posterior al lanzamiento |
| Despliegue no automático | Verificación post-merge obligatoria; si el merge no despliega, `npx wrangler deploy` tras el build o panel de Cloudflare, con Luis. Las comprobaciones de producción no se dan por hechas sin ejecutarse |
| Pie A | Opción A aprobada: enlace «Privacidad» en el pie de todas las páginas; ambas opciones cumplen RF-43 |

## Operación: mantener Supabase despierto (T16)

Supabase pausa los proyectos del plan gratuito tras 7 días sin actividad (pasó el
2026-11-18). Decisión: un cron diario de GitHub Actions
(`.github/workflows/supabase-keepalive.yml`, `23 4 * * *` UTC, fuera de la hora en punto)
llama a `POST /_actions/comments.list/` con el slug `lo-que-provocan-tus-ojos`. Es el mismo
camino REST que una visita real al artículo: no hay secretos en GitHub ni cambios en el
Worker. El job falla si el HTTP no es 2xx (`curl -f`) o si falta `"comments"` en la
respuesta. `workflow_dispatch` permite lanzarlo a mano.

Límites conocidos:

- En un repositorio público, GitHub desactiva los workflows programados tras 60 días sin
  actividad del repositorio (reactivar en Actions → Supabase keepalive → Enable workflow).
- Cualquier visita al artículo también mantiene activo Supabase.
- Si el artículo cambia de slug o pasa a borrador hay que actualizar el slug del workflow;
  `tests/keepalive.test.mjs` lo vigila.
- Rotar `COMMENT_TOKEN_SECRET`: la advertencia está en «Token y almacenamiento»; no se
  repite aquí.
