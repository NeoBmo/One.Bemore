# one.bmore: tareas

Estados: `pendiente → en_progreso → implementada → validada`.
Actualiza esta tabla en el mismo commit que termina cada tarea.

## Ramas

Cada rama nace de la anterior y tendrá su PR hacia `main`, en este orden.

| Orden | Rama | Contiene |
|---|---|---|
| 1 | `chore/reset-base` | Limpieza, Astro al día, planificación |
| 2 | `feat/visual-identity` | Tokens, fuentes, fondo, movimiento |
| 3 | `feat/site-pages` | Esquema, inicio, archivo, artículo |
| 4 | `feat/comments-ui` | Interfaz de comentarios (T14; T11 a T13 ya en `main`) |
| 5 | `chore/launch` | Calidad, renombre y despliegue |

## Tareas

| Id | Tarea | Rama | Requisitos | Estado |
|---|---|---|---|---|
| T1 | Eliminar artefactos anteriores | `chore/reset-base` | Limpieza | implementada |
| T2 | Planificación y documento del proyecto | `chore/reset-base` | Retoma | implementada |
| T3 | Quitar Tailwind y actualizar dependencias | `chore/reset-base` | Identidad | implementada |
| T4 | Tokens, fuentes y estilos base | `feat/visual-identity` | RF-23 | implementada |
| T5 | Fondo de puntos con parallax y luz | `feat/visual-identity` | RF-18 a RF-21 | implementada |
| T6 | Esquema y lógica de artículos con tests | `feat/site-pages` | RF-01 a RF-09 | implementada |
| T7 | Inicio, cabecera y pie | `feat/site-pages` | RF-11, RF-16 | implementada |
| T8 | Archivo con búsqueda y filtro | `feat/site-pages` | RF-12 a RF-15 | implementada |
| T9 | Artículo, anotación y series | `feat/site-pages` | RF-05 a RF-10, RF-22 | implementada |
| T10 | Sobre mí, 404, RSS y redirección | `feat/site-pages` | RF-16, RF-17 | implementada |
| T11 | Dominio de comentarios con tests | `feat/comments` | RF-25 a RF-31, RF-34 a RF-39 | validada |
| T12 | Migración y RLS en Supabase | `feat/comments-backend` | RF-33 | validada |
| T13 | Adaptador, Actions y Turnstile | `feat/comments-server` | RF-26, RF-27, RF-33 | validada |
| T14a | Módulos puros de UI y sitekey con tests | `feat/comments-ui` | RF-24, RF-29, RF-32, RF-34 | validada |
| T14b | Concha, estilos, hilo y formulario principal | `feat/comments-ui` | RF-24, RF-27, RF-32, RF-34, RF-36 | validada |
| T14c | Respuestas, votos, borrado y ramas retiradas | `feat/comments-ui` | RF-28 a RF-32, RF-37, RF-38 | implementada |
| T15 | Puerta de calidad y revisión independiente | `chore/launch` | Aceptación, RF-40 a RF-46 | implementada |
| T16 | Desplegar y validar integración | `chore/launch` | Aceptación | en_progreso |

### Criterios de T14 (hecho cuando)

- **T14a:** `npm run test` pasa con tests de `messages` (incluye `BAD_REQUEST` y
  `SERVICE_UNAVAILABLE`), `votes` (alternar y `scoreAfterToggle`, sin inferencia por delta),
  `storage` (formato de token, corrupción y última escritura), `turnstile-config` (dev,
  producción y clave de prueba) y `findCommentById`, más la guarda contra HTML interpretado;
  `TURNSTILE_SITE_KEY` está en `astro.config.mjs` como pública de cliente opcional,
  `comments.ts` la importa de `astro:env/client` y `turnstile-config.ts` no lee globales de
  Astro; `.dev.vars.example` trae las dos parejas completas; `npm run lint` y
  `npm run build` pasan sin variables de entorno.
- **T14b:** en navegador real con `astro dev` y claves de prueba se ve el hilo con y sin
  `note`, el vacío, el envío visible (token guardado antes de listar), la cuarentena, los
  errores de validación, la trampa (sin nodo inventado), «no disponibles» con reintento y el
  aviso sin JS; una sitekey ficticia con formato real demuestra que la variable llega; a
  375 px no hay scroll horizontal y la consola está limpia en el flujo normal;
  `npm run test`, `npm run lint` y `npm run build` pasan.
- **T14c:** respuestas con sangría máxima de 4 niveles, foco correcto y borrador conservado
  tras un voto; votos con `aria-pressed`, guarda por comentario y retirada; el éxito del
  voto se verifica con dos identidades/IP reales o T14c queda `implementada` pero no
  `validada`, y se dice; borrado con confirmación en línea; comentario retirado que conserva
  la rama bloqueada sin votos ni «Responder»; token y votos con respaldo en memoria; tabla
  de foco y nombres accesibles aplicados; escritorio, 375 px y `prefers-reduced-motion`
  revisados con consola limpia, reiniciando `astro dev` entre escenarios por el límite de
  5 comentarios/10 min; `npm run test`, `npm run lint` y `npm run build` pasan.

### Criterios de T15 (hecho cuando)

- **Cabeceras y worker:** `wrangler.jsonc` usa `main: "./src/worker.ts"` y
  `assets.run_worker_first: true`; `src/lib/security.ts` es puro (sin Astro ni
  Cloudflare) y `tests/security.test.mjs` pasa con TDD cubriendo la CSP exacta
  (Turnstile en `script-src`, `frame-src` y `connect-src`; `'unsafe-inline'` solo en
  `style-src`; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri` y
  `form-action` en `'self'`; sin `unsafe-eval` ni `unsafe-inline` en scripts), el resto
  de cabeceras, la redirección 308 (http público con ruta y consulta; https y loopback
  sin redirigir; puerto 80 fuera) y la aplicación a respuestas 200, 204/304, HEAD, 404 y
  con varias `Set-Cookie` conservando estado, cabeceras y cuerpo. `npm run build`
  compila `src/worker.ts` como worker y deja `dist/server/wrangler.json` con
  `run_worker_first: true` y el `main` apuntando al artefacto compilado; `npx wrangler
  deploy --dry-run` (sin desplegar) termina bien.
- **Dev, preview y rutas:** `npm run dev` sigue sirviendo páginas, assets, fuentes y
  comentarios con la barra de desarrollo usable (CSP omitida solo en `astro dev`);
  `npm run preview` responde con todas las cabeceras en `/`, `/blog/`, `/sobre-mi/`,
  `/privacidad/`, un artículo, `/rss.xml`, `/sitemap-index.xml`, `/robots.txt`,
  `/favicon.svg`, `/og-image.png`, `/_astro/*`, una página 404 y `/_actions/comments.list/`,
  y `/about` redirige con cabeceras; `/.dev.vars`, `/.env`, `/.git/config`, `/server/` y
  `/dist/` siguen en 404 con cabeceras.
- **CSP en navegador real:** en `astro preview` la consola no tiene violaciones de CSP en
  home, archivo, sobre mí, artículo y privacidad; las transiciones de página (adelante,
  atrás y subir) siguen funcionando con `/scripts/navigation-direction.js` (script
  clásico del propio origen que sustituye el cuerpo inline de `BaseHead.astro`);
  `view-transition-name` y la fuente iA Writer Quattro se aplican; el widget de Turnstile carga
  bajo la CSP con una sitekey ficticia de formato real (`0x4…`) en el build (la
  validación con claves reales queda en T16); sin scroll horizontal a 375 px.
- **Privacidad y pie:** `/privacidad/` existe, está en español, se lee sin JS y dice la
  verdad del código: responsable Luis Rodríguez, contacto `https://github.com/NeoBmo`,
  Colombia; datos (alias o `Lector-XXXXXX`, texto, padre, fecha, estado, hash SHA-256 de
  IP con sal, hash del token, votos y eventos por IP que se purgan al votar);
  `localStorage` `onebemore:token:v1` y `onebemore:votes:v1`; sin cookies propias;
  Turnstile solo al interactuar con comentarios; proveedores Cloudflare y Supabase
  (`sa-east-1`); conservación; derechos y contacto (Ley 1581 de 2012, Decreto 1377 de
  2013, SIC). El enlace «Privacidad» es visible y navegable desde home, `/blog/`,
  `/sobre-mi/`, artículos, 404 y la propia política según la opción aprobada por Luis
  (A: pie en todas las páginas; B: pie solo en inicio y enlace en cabeceras y
  comentarios). `tests/launch-quality.test.mjs` guarda el enlace, la ruta, los textos
  esenciales y la ausencia de scripts inline con cuerpo (solo `<script is:inline src>`).
- **`og:image`:** `public/og-image.png` es PNG 1200×630 (comprobado por firma y cabecera
  IHDR en test), generado con `scripts/generate-og-image.mjs` (Sharp ya presente, sin
  dependencia nueva) y servido en `/og-image.png`; `BaseHead.astro` emite `og:image`
  absoluta con `Astro.site`, `og:image:width/height/type/alt`, `twitter:card`
  `summary_large_image`, `twitter:title/description/image/image:alt`; `og:type` sigue
  siendo `article` en artículos; la imagen por artículo sigue en «Después».
- **Dependencias:** `npm audit --omit=dev` da 0 vulnerabilidades y se anota la salida;
  `npm audit` se documenta (hoy 13: 7 moderate, 6 high, solo tooling/build: wrangler,
  @cloudflare/vite-plugin, miniflare, ws, css-select, domutils vía astro→svgo); no se
  ejecuta `npm audit fix` ni `--force`; `package.json` y `package-lock.json` quedan
  intactos; la sugerencia «Revisar dependencias de build tras el lanzamiento» queda en
  `spec.md`.
- **Calidad y cierre:** `npm run test`, `npm run lint` y `npm run build` pasan sin
  variables de entorno; verificación visual en escritorio, 375 px y
  `prefers-reduced-motion` con consola limpia; `web-quality-gate` pasado y medición de
  rendimiento móvil (Lighthouse o `slow-network-check`) con evidencia, sin inventar
  métricas; revisión independiente de otra familia (`blind-review`) con veredicto
  `APROBADO` y aprobación de Luis; push, PR y merge de `chore/launch` a `main` (ya
  autorizados); tras el merge, verificación en producción de cabeceras, 308 http→https,
  404 internos, metadatos, `/privacidad/` y Turnstile; si el merge no despliega solo, se
  despliega con `npx wrangler deploy` tras el build o desde Cloudflare y se repite la
  verificación; resultados y fecha en Registro.

## Necesita a Luis

| Cuándo | Qué |
|---|---|
| T5 | Revisar en navegador la sensación del fondo y el movimiento |
| T12 | Aprobar el proyecto nuevo de Supabase |
| T14 | Aprobar el plan de la interfaz antes de implementar (riesgo alto) y revisar el hilo en navegador |
| T15 | Pie opción A aprobada: enlace «Privacidad» en el pie de todas las páginas | Documentada y código implementado |
| T15 | Texto de `/privacidad/` aprobado y diseño de `og-image.png` confirmado | Verificado en build y preview |
| T15 | Cierre de T15 verificado y registrado | Listo para merge a `main` |
| T16 | Sitekey y secreta reales, hostnames permitidos del widget y puerta de integración | Pendiente de validación en producción (T16) |
| T16 | Confirmar la forma de despliegue y aprobar el despliegue si no es automático | Pendiente de decisión con Luis |
| Cuando exista | Enviar el dibujo de su hija para el logo | — |

## Retoma

1. Lee esta tabla y busca la primera tarea sin `validada`.
2. Cambia a su rama, o créala desde la rama anterior.
3. Lee los requisitos citados en `spec.md`.
4. Ejecuta `npm run test`, `npm run lint` y `npm run build` antes de seguir.

## Registro

| Fecha | Nota |
|---|---|
| 2026-11-07 | Artefactos anteriores eliminados con aprobación de Luis |
| 2026-11-07 | T1 a T10 implementadas; revisión independiente: 7 hallazgos corregidos y verificados en navegador. Pasan a `validada` tras la revisión final de T15 |
| 2026-11-07 | Astro 7 usa Sätteri: los plugins remark exigen otra dependencia. La fecha de edición se lee desde git en `getStaticPaths` |
| 2026-11-07 | Siguiente: T11, dominio de comentarios. T12 y T13 esperan cuentas de Luis |
| 2026-11-07 | Ajustes de Luis: nombre One.Bemore, icono y dibujo de su hija, paleta rosada, sin esquinas redondeadas, rastro táctil, barra reactiva, pie solo en inicio |
| 2026-11-08 | T11 detenida tras 3 intentos: la revisión final pide 2 cambios importantes (enlace con www contado doble; fila contradictoria en plan.md) y 9 sugerencias. Esperando decisión de Luis |
| 2026-11-08 | T11 validada: revisión independiente con Opus APROBADO en la cuarta ronda, con 72 tests. Pendiente para T12: marca de autor del servidor contra suplantación con letras parecidas |
| 2026-11-08 | Rediseño minimalista por feedback de los primeros lectores: una fuente, paleta mínima, inicio plegado, tarjetas, archivo con Ver más, viaje entre páginas. Rama `feat/minimal-redesign` |
| 2026-11-08 | T12: proyecto Supabase `one-bmore-blog` (ref `zbwimwwkxnamyasyupxv`, sa-east-1, plan gratuito) creado con aprobación de Luis. Migración aplicada; 16 comprobaciones en la base pasan |
| 2026-11-11 | T12: tercera migración (lockdown) tras la segunda revisión: permiso global de ejecución cerrado, hashes validados antes de los candados, limpieza global de eventos y candados en espacios separados. Verificado contra la base real |
| 2026-11-11 | T12 validada: revisión independiente con Opus APROBADO tras tres migraciones. Siguiente: T13, adaptador de Supabase y acciones del servidor |
| 2026-11-18 | T13 implementada en `feat/comments-server` con claves de prueba de Turnstile: almacén atómico, adaptador REST de Supabase, 5 acciones y 87 tests. Supabase estaba pausado por inactividad y se reactivó |
| 2026-11-18 | T13: revisión independiente con Opus APROBADO en la segunda ronda (89 tests). Espera la aprobación de Luis para pasar a `validada`. Pendiente para T16: probar REST con la clave `sb_secret_` real antes de desplegar |
| 2026-11-19 | T13 validada con la aprobación de Luis. Siguiente: T14, interfaz de comentarios |
| 2026-12-15 | T14 planificada (RF-24, RF-28 a RF-32) sin tocar el contrato del servidor; rama nueva `feat/comments-ui` desde `origin/main`, que ya contiene T11 a T13. Pendiente de aprobación de Luis antes de implementar (riesgo alto) |
| 2026-12-15 | T14 revisada por dos revisores ciegos: sin inferencia de voto por puntuación, sitekey verificable, secuencia de `post` y ciclo de Turnstile definidos, árbol DOM y foco normativos, verificación de voto real (o no validada) y puerta de integración en T16 |
| 2026-12-16 | T14b/T14c implementadas en `feat/comments-ui`: concha Astro, estilos globales, controlador (list/post/voto/borrado/respuestas), Turnstile explícito perezoso y respaldo en memoria. `npm run test` (110), `npm run lint` y `npm run build` pasan sin variables de entorno; falta verificación en navegador real (coordinator). |
| 2026-12-21 | T14a y T14b validadas con aprobación de Luis: revisión cruzada APROBADA, 115 tests, verificación visual en navegador (.astro/t14-visual y .astro/t14-visual-2) y REST real de Supabase confirmada (lectura y 3 RPC, 0 filas de prueba). T14c sigue implementada hasta el voto con dos IPs reales en la puerta T16. |
| 2026-12-23 | T16: keepalive diario de Supabase con GitHub Actions en `.github/workflows/supabase-keepalive.yml` (llama a `comments.list`, sin secretos en GitHub) y test `tests/keepalive.test.mjs`; la rotación de `COMMENT_TOKEN_SECRET` ya está documentada en plan.md «Token y almacenamiento»; pendientes de T15/T16: voto con éxito desde otra IP (valida T14c), borrado, cuarentena, limpieza de filas, hostnames del widget y prueba en cada hostname, renombre del repositorio y aprobación de push/PR/deploy, y los arreglos de T15 (cabeceras de seguridad y HTTPS, política de privacidad/enlaces legales, `og:image`, pie en `/blog/` y `/sobre-mi/`, rendimiento de campo). |
| 2026-12-24 | T15 implementada: todas las cabeceras de seguridad (CSP, HSTS, X-Frame-Options, etc.) emitidas desde Worker con `run_worker_first: true`; pie opción A con enlace «Privacidad» en todas las páginas (`SiteFooter` + `Page.astro footer = true`); `og:image` PNG 1200×630 generada y servida; `BaseHead.astro` con metadatos `og:image` y `twitter:card`; `src/worker.ts` con httpsRedirect y `applySecurityHeaders`; `src/lib/security.ts` puro sin Astro/Cloudflare; `tests/security.test.mjs` y `tests/launch-quality.test.mjs` con 138 tests passing; `npm run build` y `npm run lint` sin variables de entorno; `npm audit --omit=dev` documenta 13 avisos solo en tooling/build; sin `npm audit fix` ni `--force`; `package.json`/`package-lock.json` intactos. Pendientes reales: verificación en producción tras merge (T16: worker compilado + Supabase real + Turnstile real), validación de hostnames del widget y puerta de integración completa. |
| 2026-12-23 | T15 planificada: RF-40 a RF-46 en `spec.md` y sección «Puerta de calidad (T15)» en `plan.md`. Decisiones: cabeceras de seguridad y CSP desde Worker (`src/worker.ts` + `src/lib/security.ts`) con `assets.run_worker_first: true`; `style-src 'self' 'unsafe-inline'` (el `<style>` inline de `<Font>` de Astro y Shiki/`view-transition-name` lo exigen; scripts siguen estrictos) y `script-src` solo `'self'` + Turnstile, con `pagereveal` movido a `public/scripts/navigation-direction.js` para conservar el registro temprano; HSTS sin subdominios/preload; 308 http→https fuera de loopback; sin CSP en `astro dev`; `/privacidad/` con enlace en todas las páginas (opción A recomendada, B alternativa); `og:image` PNG 1200×630 generada con Sharp ya presente; `npm audit` sin `audit fix` (avisos solo en tooling/build). Renombre ya hecho (`NeoBmo/One.Bemore`); push, PR y merge de `chore/launch` a `main` autorizados al cerrar T15. Pendiente con Luis: pie A/B, texto de privacidad/diseño de `og:image` y si el despliegue es automático o manual; T16 conserva hostnames, claves reales y puerta de integración. |
