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
| 6 | `feat/paper-redesign` | Rediseño visual papel (T15.5, propuesta tras el merge de `chore/launch`) |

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
| T15 | Puerta de calidad y revisión independiente | `chore/launch` | Aceptación, RF-40 a RF-46 | validada |
| T15.5 | Rediseño visual papel | `feat/paper-redesign` | RF-47 a RF-61 | validada |
| T16 | Desplegar y validar integración | `chore/launch` | Aceptación | en_progreso |
| T17 | Ajuste fino: comentarios, imagen, búsqueda y filtro de publicación | `feat/fine-tuning` | Criterios de T17 | en_progreso |
| T17b | Papel vivo: votos por lector, alias fijo, hoja única, navegación ligera y artículos marcados | `feat/living-paper` | RF-18, RF-38, RF-62 a RF-64 y criterios de T17b | en_progreso |
| T18 | Ajuste final: comprobar que el proyecto está terminado | por crear | Criterios de T18 | pendiente |

### Criterios de T18 (hecho cuando)

Pedidos por Luis el 2026-12-27, en este orden:

1. Los cuatro artículos se revisan con Luis, uno por uno, con `docs/marcas.md`.
2. Se publica la ronda, Luis prueba un voto real y, con su confirmación, se borran todos los
   comentarios; después se retira `toggle_vote`.
3. Dependencias sin avisos de seguridad altos (`npm audit`), con el sitio probado después.
4. Menos código donde haga lo mismo, y comentarios que expliquen qué es cada cosa y para qué sirve.
5. Los Markdown del repo sin avisos de markdownlint en VS Code.
6. Lighthouse 100 en las cuatro categorías en móvil, y revisión a mano de teclado, foco,
   contraste y lector de pantalla: el puntaje solo no basta.
7. Cada artículo por debajo de 15 KB contando sus scripts (hoy entre 15,4 y 17,6).

### Criterios de T17b (hecho cuando)

- Dos lectores de la misma red se votan, y el voto sigue ahí al recargar y desde otro teléfono.
- El segundo comentario de un dispositivo no pide nombre y sale con el primero.
- Verificar no mueve la página; si pide un gesto, es una nota superpuesta que Escape cancela.
- Puntos y grano se mueven juntos; tarjetas y notas no llevan cinta y responden al tocarlas.
- El salto entre páginas en red lenta tarda menos que antes, medido con el mismo servidor.
- **Orden para publicar:** 1) aplicar `20261227000000_comments_votes_by_reader.sql` en Supabase;
  2) fusionar (despliega); 3) comprobar un voto real; 4) retirar `toggle_vote` con otra migración.
  Al revés, votar fallaría entre el despliegue y la migración.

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
  `/dist/` siguen en 404 con cabeceras. En `astro dev` con `run_worker_first: true`,
  `src/worker.ts` sirve primero los assets por `ASSETS` solo bajo `import.meta.env.DEV`
  (el handler 14.4.9 devuelve la ruta 404 vía `devMatch` y los dejaba en 404); en
  producción esa rama no se ejecuta.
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
- **Dependencias:** `npm audit --omit=dev` da 13 vulnerabilidades (no 0): son
  dependencias de build empaquetadas por Astro (`@astrojs/cloudflare`/`@astrojs/mdx` vía
  `astro→svgo`) y `wrangler`, sin exposición aparente en el runtime de producción (el
  Worker compilado no las incluye); aceptados por Luis (2026-12-26) para este merge.
  `npm audit` completo se documenta (hoy 13: 7 moderate, 6 high, solo
  tooling/build: wrangler, @cloudflare/vite-plugin, miniflare, ws, css-select, domutils
  vía astro→svgo); no se ejecuta `npm audit fix` ni `--force`; `package.json` y
  `package-lock.json` quedan intactos; la sugerencia «Revisar dependencias de build
  tras el lanzamiento» queda en `spec.md`.
- **Calidad y cierre:** `npm run test`, `npm run lint` y `npm run build` pasan sin
  variables de entorno; verificación visual en escritorio, 375 px y
  `prefers-reduced-motion` con consola limpia; `web-quality-gate` pasado y medición de
  rendimiento móvil (Lighthouse o `slow-network-check`) con evidencia, sin inventar
  métricas; revisión independiente de otra familia (`blind-review`) con veredicto
  `APROBADO` y aprobación de Luis (T15 **validada el 2026-12-26**: texto de
  `/privacidad/` y 13 avisos de auditoría aprobados, revisión APROBADA y recomprobación
  PASS del 25/12); push, PR y merge de `chore/launch` a `main` (autorizados; el merge
  lo ejecuta el coordinador tras el commit documental); tras el merge, verificación
  en producción de cabeceras, 308 http→https,
  404 internos, metadatos, `/privacidad/` y Turnstile; Workers Builds despliega `main`
  automáticamente (confirmado con Luis el 2026-12-26); si el despliegue no ocurre, se
  ejecuta con `npx wrangler deploy` tras el build o desde Cloudflare y se repite la
  verificación; resultados y fecha en Registro.

### Criterios de T15.5 (hecho cuando)

Cada fase (F0 a F4) se cierra con evidencia propia y un sí explícito de Luis antes de
empezar la siguiente. Detalle en `plan.md`, «Rediseño visual papel (T15.5)».

- **F0 — Investigación y `vet`:** veredicto `vet` de Rough Notation con fuentes citadas
  (MIT, `0.5.1`, 3.83 KiB gzip, sin dependencias de ejecución, sin
  `IntersectionObserver` ni `prefers-reduced-motion`, `<style>` inyectado permitido por
  `style-src 'unsafe-inline'`, mantenimiento) y veredicto `vet` del paquete de fuente
  Shantell Sans de Fontsource (OFL-1.1, procedencia, mantenimiento, archivos); Shantell
  Sans confirmada en `fontProviders.fontsource()` con variable `wght` 300–800 normal
  latín (76 596 B) o, si no, alternativa propuesta a Luis; decisión documentada sobre
  itálica (normal con oblicua sintetizada o propuesta de ampliar presupuesto); grano A
  (tile SVG `feTurbulence`) frente a B (PNG/WebP) medido en móvil (bytes y «Paint
  flashing») con patrón de puntos bullet-journal (sin líneas ni cuadrícula); contrastes
  de tokens comprobados (tabla de `plan.md`); D1–D7 ya respondidas por Luis el
  2026-12-26 (D1 a probar, D2 solo automático, D3 Shantell única, D4 condicionada al
  `vet`, D5/D6/D7 aprobadas); `src/` y `package.json` intactos.
- **F1 — Tokens, tema y tipografía:** `tests/theme.test.mjs` pasa: ratios WCAG por tema
  (texto normal ≥ 4.5:1, texto grande/controles/foco ≥ 3:1) y `--color-accent`
  (`#f472b6` en claro, 2.35:1) no se usa en texto, foco ni controles; **Shantell Sans
  única**: `astro.config.mjs` sin iA Writer Quattro y con Shantell Sans variable `wght`
  300–800 normal latín (`fontProviders.fontsource()`, `cssVariable: --font-reading`,
  respaldo solo `sans-serif`), `body`, `.prose` y controles usan `--font-reading`, sin
  `--font-hand` ni segunda familia; guarda de tema solo automático (sin `theme-init.js`,
  sin `localStorage` de tema ni atributo de tema). `dist` solo con Shantell (≈ 74.8 KiB
  woff2; ≤ 115 KiB; sin archivos de iA). Capturas en navegador real (escritorio, 375 px,
  claro y oscuro, consola limpia, sin scroll horizontal, foco visible) **y muestra real
  de artículo largo (escritorio y 375 px, ambos temas) con legibilidad de Shantell
  aprobada por Luis antes de F2**; si no convence, F1 no se cierra y se vuelve a decidir
  con Luis (RF-50, sin reintroducir iA en silencio). Paleta D1 revisada por Luis tras ver
  F1 (ajustes aplicados y contrastes re-medidos). `npm run test`, `npm run lint`,
  `npm run build` y `npm run preview` sin violaciones de CSP.
- **F2 — Papel, grano, puntos, bordes, rotaciones y cinta:** `tests/paper-field.test.mjs`
  sustituye a `tests/dot-field.test.mjs` (offset por módulo ≤ periodo, scroll negativo,
  cero con `prefers-reduced-motion: reduce`). Guardas estáticas: patrón de puntos tipo
  bullet-journal (rejilla de puntos, sin líneas ni cuadrícula) y grano estático con
  prioridad (estrategia A/B/C elegida en F0); sin luces, rastro ni onda de cursor; sin
  `<filter>` SVG vivo a pantalla completa; sin rotación ni cinta en texto, controles o
  foco; cinta solo como pseudo-elemento decorativo. Navegador real: 375 px sin scroll
  horizontal, «Paint flashing» sin repintar el grano al hacer scroll, consola limpia,
  ambos temas y `prefers-reduced-motion`. `npm run test`, `npm run lint`, `npm run build`
  y `npm run preview` en verde. Luis aprueba la sensación del fondo y del movimiento
  (absorbe la fila T5 de «Necesita a Luis»).
- **F3 — Anotaciones rough, revelado con IO y stepped:** si el `vet` de F0 pasó (D4
  aprobada en principio), `rough-notation@0.5.1` exacta; si no, réplica propia mínima.
  El chunk de anotaciones solo se carga si existe `[data-annotate]` (tope 8 por página,
  excepción D5 aprobada; sin marcas no hay chunk). `tests/annotations.test.mjs` y `tests/reveal.test.mjs`
  pasan (configuración pura, retardos con tope, `animate: false` con movimiento
  reducido). Guardas: SVG de anotación `aria-hidden="true"`, `focusable="false"` y
  `pointer-events: none`; sin `innerHTML` en scripts nuevos, sin CDN y sin orígenes
  nuevos en CSP. Sin JS se ven `<del>` y `<mark>` y todo el contenido; con JS las
  anotaciones no ocultan texto y el árbol de accesibilidad lo anuncia una sola vez.
  `prefers-reduced-motion`: anotación completa de inmediato, sin stepped ni revelado.
  Navegador real en escritorio y 375 px, ambos temas, consola limpia y sin tareas largas
  notables; CSP OK en preview; JS añadido ≤ 5 KiB gzip.
- **F4 — Puerta de calidad y cierre:** `web-quality-gate` pasado y adjunto; Lighthouse
  móvil y `slow-network-check` contra la base de T15 (LCP ≤ +10 %, CLS < 0.1, fuentes
  ≤ 115 KiB, JS añadido ≤ 5 KiB gzip, CSS añadido ≤ 4 KiB gzip) con números reales en
  `.astro/t15-5/`; `npm run test`, `npm run lint`, `npm run build`, `npx wrangler deploy
  --dry-run` en verde; revisión independiente de otra familia (`blind-review`)
  `APROBADO`; `spec.md` (tabla Identidad con paleta revisada, Shantell Sans única, tema
  automático y puntos + grano; RF), `plan.md`, `CLAUDE.md` y Registro actualizados solo
  con lo aprobado; sí final de Luis; push, PR y merge solo si Luis lo
  autoriza; T15.5 `validada` con fecha y verificación en producción anotada si se
  despliega.

### Criterios de T17 (hecho cuando)

Alcance elegido por Luis el 2026-12-26, en este orden:

1. **Comentarios:** interfaz rehecha para que sea intuitiva y encaje con el papel. Antes de
   programar, propuesta visual que Luis elige. No cambia el contrato del servidor.
2. **Favicon e imagen al compartir:** el favicon es solo el trazo de su hija, sin fondo, y se ve
   en pestañas claras y oscuras; `og-image.png` se parece a la portada.
3. **«Ver todo el archivo»** se reconoce como enlace sin pasar el cursor.
4. **Búsqueda:** mira título y descripción, sin distinguir tildes ni mayúsculas.
5. **Notas de portada:** la fecha no se parte en dos líneas en escritorio ni a 375 px.
6. **Filtro antes de publicar:** ningún artículo se publica sin pasar por la skill `mi-voz`:
   ortografía, gramática, voz, estructura y dónde van tachones y marcas. El filtro propone y
   Luis aprueba cada cambio. Primero pasan los 4 artículos actuales («Habitos» → «Hábitos»).

### Criterios de T18 (hecho cuando)

Ajuste final. Definición de «proyecto terminado» de Luis (2026-12-26), cada punto con evidencia:

1. **Estándar web:** visual, accesibilidad, SEO, seguridad y legal pasan `web-quality-gate` sin
   ningún `FALLA`, en producción y en dispositivos reales.
2. **Funciones y base de datos:** cada función se prueba de principio a fin en producción, y las
   consultas, permisos y límites están revisados.
3. **Rendimiento:** se aprovecha lo que dan los planes gratuitos en uso (Cloudflare, Supabase y
   GitHub), con sus límites anotados.
4. **Solo lo necesario:** no queda código, dependencia, archivo ni estilo sin uso; lo que se
   envía al navegador es lo mínimo que hace falta.
   Ya medido: el dibujo del logo incrustado son 18 de los 20 KB (gzip) de la portada.
5. **Repositorio limpio:** no se suben la memoria ni los archivos de trabajo de los agentes que
   no aportan al proyecto.

## Necesita a Luis

| Cuándo | Qué |
|---|---|
| T17 | Probar los comentarios plegados y aprobar las correcciones de sus artículos — pendiente |
| Repositorio | Decidir si `CLAUDE.md`, `.claude/` y `specs/` siguen siendo públicos — pendiente |
| T16 | En producción y en dispositivos reales: publicar, responder y borrar un comentario; votar desde otra red (valida T14c); decidir qué comentarios de prueba se borran — pendiente |
| Cuando exista | Enviar el dibujo de su hija para el logo |

## Retoma

1. Lee esta tabla y busca la primera tarea sin `validada`: hoy es T17b
   (`en_progreso`; mira sus criterios y el orden para publicar). T14c y T16 se cierran con
   su prueba de voto real en producción. Después va T18.
2. Cambia a su rama, o créala desde `origin/main`.
3. Lee los requisitos citados en `spec.md`.
4. Ejecuta `npm run test`, `npm run lint` y `npm run build` antes de seguir.

Las decisiones del rediseño están en `plan.md`, «Rediseño visual papel (T15.5)».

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
| 2026-12-23 | T15 planificada: RF-40 a RF-46 en `spec.md` y sección «Puerta de calidad (T15)» en `plan.md`. Decisiones: cabeceras de seguridad y CSP desde Worker (`src/worker.ts` + `src/lib/security.ts`) con `assets.run_worker_first: true`; `style-src 'self' 'unsafe-inline'` (el `<style>` inline de `<Font>` de Astro y Shiki/`view-transition-name` lo exigen; scripts siguen estrictos) y `script-src` solo `'self'` + Turnstile, con `pagereveal` movido a `public/scripts/navigation-direction.js` para conservar el registro temprano; HSTS sin subdominios/preload; 308 http→https fuera de loopback; sin CSP en `astro dev`; `/privacidad/` con enlace en todas las páginas (opción A recomendada, B alternativa); `og:image` PNG 1200×630 generada con Sharp ya presente; `npm audit` sin `audit fix` (avisos solo en tooling/build). Renombre ya hecho (`NeoBmo/One.Bemore`); push, PR y merge de `chore/launch` a `main` autorizados al cerrar T15. Pendiente con Luis: pie A/B, texto de privacidad/diseño de `og:image` y si el despliegue es automático o manual; T16 conserva hostnames, claves reales y puerta de integración. |
| 2026-12-24 | T15 implementada: todas las cabeceras de seguridad (CSP, HSTS, X-Frame-Options, etc.) emitidas desde Worker con `run_worker_first: true`; pie opción A con enlace «Privacidad» en todas las páginas (`SiteFooter` + `Page.astro footer = true`); `og:image` PNG 1200×630 generada y servida; `BaseHead.astro` con metadatos `og:image` y `twitter:card`; `src/worker.ts` con httpsRedirect y `applySecurityHeaders`; `src/lib/security.ts` puro sin Astro/Cloudflare; `astro.config.mjs` con `vite.build.assetsInlineLimit: 0` (ningún `<script>` inline con cuerpo en `dist/client/**/*.html`, todos los scripts externos con `src`); guardia anti-inline en `tests/launch-quality.test.mjs`; redirección `/about` conserva la consulta; fecha de `/privacidad/` al 24 de diciembre (actualizada al 25 en la revisión de textos; ver entrada del 25) y conservación de filas `comment_votes`; `tests/security.test.mjs` y `tests/launch-quality.test.mjs` con 139 tests passing; `npm run build` y `npm run lint` sin variables de entorno; `npm audit --omit=dev` documenta 13 avisos solo en tooling/build; sin `npm audit fix` ni `--force`; `package.json`/`package-lock.json` intactos. Pendientes reales: verificación en producción tras merge (T16: worker compilado + Supabase real + Turnstile real), validación de hostnames del widget y puerta de integración completa. |
| 2026-12-25 | T15 revisión 2/2 (implementada, no validada): texto de `/privacidad/` actualizado con Ley 1581 de 2012 y Decreto 1377 de 2013 (SIC), fecha visible 25 de diciembre, hash SHA-256 del token, `comment_votes` (`voter_hash`, `ip_hash`), `remoteip`, token solo al cargar/recargar/reintentar el hilo y al comentar, votar o borrar, `onebemore:votes:v1` local; workaround en `src/worker.ts` solo-dev (`devAsset` con `import.meta.env.DEV` consulta `ASSETS` en GET/HEAD salvo segmentos con punto) porque el handler 14.4.9 con `run_worker_first: true` deja en 404 los assets de Vite y `public/`; `tests/security.test.mjs` comprueba idempotencia comparando cabeceras sin cookie; `tests/launch-quality.test.mjs` actualizado (fecha 25, textos, guarda anti-inline con fallo sintético comprobado); evidencia fresca en `.astro/t15-impl/`: test 139/139, lint 0 errores/0 warnings, build exit 0, `wrangler deploy --dry-run` exit 0, audit 13 (7 moderate, 6 high, solo tooling/build), preview ALL_OK con cabeceras en 200/404/301 y sin violaciones CSP en 5 páginas, dev con assets y toolbar OK, Turnstile con sitekey ficticia `0x4…` carga bajo CSP (solo aviso 400020 esperado), Lighthouse móvil Accesibilidad/SEO/Best Practices 100 en /, artículo y /privacidad/, slow-network home slow-4g FCP/LCP 1.5 s y fast-3g 2.1 s, artículo 1.3 s/2.2 s (412×915, cpu 1, 1 pasada); `web-quality-gate-2026-12-25.txt` PASA CON PENDIENTES (texto legal borrador, 13 avisos de auditoría, INP/datos de campo y producción en T16); sin push ni PR. |
| 2026-12-26 | T15 validada: revisión independiente APROBADA (`nemotron-3.5-super-vl-free#xhigh`) y recomprobación PASS del 25/12 (139/139 tests, lint 0 errores/0 warnings, build limpio, `wrangler deploy --dry-run` OK, 0 scripts inline, evidencia en `.astro/t15-impl/`); Luis aprobó el texto de `/privacidad/` para v1, los 13 avisos de `npm audit --omit=dev` para este merge y fusionar T15 ahora. Workers Builds despliega `main` (confirmado con Luis). El merge de `chore/launch` a `main` lo ejecuta el coordinador tras el commit documental; la verificación en producción queda en T16. |
| 2026-12-26 | T15.5 planificada (sin tocar código ni dependencias): RF-47 a RF-61 y criterios en `spec.md`; sección «Rediseño visual papel (T15.5)» en `plan.md` con intención 80/20, arquitectura de dos capas (papel + contenido), presupuesto de rendimiento, fases F0–F4 con puerta de Luis y pre-mortem. Mini-investigaciones con fuentes del 26/12: Rough Notation `0.5.1` MIT (~3.83 KiB gzip, sin dependencias de ejecución, sin `IntersectionObserver` ni `prefers-reduced-motion`, anima con `stroke-dashoffset` e inyecta `<style>` admitido por CSP); Shantell Sans en Fontsource (OFL-1.1, variable `wght` normal latín 76 596 B; iA actual 38 296 B; total ≈ 112.2 KiB ≤ 115); contrastes WCAG calculados (`#f472b6` sobre hueso 2.35:1 → solo decoración; texto `#b0306f` 5.33:1; grafito 12.74:1; tinta oscura 14.66:1). Decisiones D1–D7 pendientes del sí de Luis; sin commit de código. |
| 2026-12-26 | T15.5: decisiones de Luis (sustituyen la recomendación del planner donde difieran). **D1** paleta aprobada para probar («me parece perfecta, pero probemos y luego vemos si la ajustamos»), con revisión obligatoria tras ver F1 en navegador real. **D2** tema solo automático por `prefers-color-scheme`: sin selector manual, sin `localStorage`, sin script de tema; vía B descartada por coste. **D3** Shantell Sans única y se elimina iA Writer Quattro (sustituye los dos papeles y el fallback a iA de RF-50; riesgo nº 1: legibilidad en texto largo, vigilado con muestra real de artículo largo en escritorio y 375 px que Luis aprueba en la puerta de F1 antes de F2; si no convence, se para y decide con Luis, sin reintroducir iA en silencio). Fondo: patrón de **puntos tipo bullet-journal** (rejilla de puntos, sin líneas ni cuadrícula) con **grano de papel prioritario** (`feTurbulence` u otra estrategia medida en F0), `PaperField` con paralaje sobrio sin luces ni rastro. **D4** Rough Notation aprobada en principio, condicionada al `vet` de F0 (MIT, ~3.83 KiB gzip, Vite, sin CDN; si no pasa, réplica propia mínima). **D5** (excepción `stroke-dashoffset`, tope 8 por página) y **D7** (bordes asimétricos, redondeo ≤ 2 px decorativo) sin objeción; D6 mantenida con la precisión de puntos + grano. Actualizados `spec.md` (RF-47 a RF-61 y criterios), `plan.md` (D1–D7 con estado, F1 reescrita, presupuesto de una sola familia ≈ 74.8 KiB, riesgos), `tasks.md` y «Necesita a Luis» (solo lo vivo: `vet` de F0 —Rough Notation y fuente Shantell—, muestras de F1 y puertas F2–F4). Solo documentación: sin código ni cambios en `package.json`, `.dev.vars`, `README.md` ni `MEMORY.md`. |
| 2026-12-26 | PR #9 fusionado (`b709d50`) y producción verificada el 26/12: las seis cabeceras exactas en 21 respuestas, 308 http→https, `/privacidad/` enlazada en todas las páginas, `og:image`, navegador escritorio/375 px y `prefers-reduced-motion` PASS; evidencia en `.astro/t15-prod/`. Excepción Turnstile aceptada por Luis (ver plan «Excepción Turnstile (aceptada 2026-12-26)»): sin `'unsafe-eval'` en `script-src`; el envío y el voto reales quedan en la puerta T16. Pendientes honestos: métricas de campo LCP/INP no verificadas por la herramienta (CLS 0 y el resto 100 en lab), y revisión legal humana sobre el enlace a `/privacidad/` dentro del formulario de comentarios y el registro de consentimiento (hoy: enlace en el pie y consentimiento por conducta inequívoca). |
| 2026-12-26 | T15.5 F0 cerrada y F1 implementada con autorización de Luis para empezar: trazos propios en vez de Rough Notation (D4), Shantell Sans local de 76 596 B, paleta papel con tema automático y `tests/theme.test.mjs`. Evidencia: 146 tests, `astro check` 0/0, build y preview con CSP sin mensajes de consola, 6 páginas sin scroll horizontal a 375 px. Sin revisión independiente todavía (F4). F1 espera el sí de Luis |
| 2026-12-26 | T15.5 F1 aprobada por Luis (paleta y fuente) con ajustes: titulares finos y altos, letras irregulares y controles dibujados a mano. F2 implementada: `PaperField` (puntos y grano), `sketch.css`, cinta y giros en imágenes. Evidencia: 147 tests, `astro check` 0/0, 6 páginas sin scroll horizontal a 375 px, ambos temas, paralaje quieto con movimiento reducido, CLS 0 en un artículo. Sin medir: «Paint flashing», móvil real y Turnstile. F2 espera el sí de Luis |
| 2026-12-26 | T15.5 F2 aprobada por Luis con ajustes: tarjetas sin relleno, nombre del logo solo en portada e iconos a mano. F3 implementada: `src/lib/reveal.ts`, `src/scripts/reveal.ts` (526 B gzip), anotaciones en `sketch.css` y hover por pasos. Evidencia: 152 tests, `astro check` 0/0, build; con un artículo temporal (borrado), 8 de 12 anotaciones se dibujan y las otras 4 salen completas; con movimiento reducido no se prepara ninguna; CLS 0; 375 px sin scroll horizontal. Sin comprobar: móvil real, lector de pantalla, hover en directo y tareas largas. F3 espera el sí de Luis |
| 2026-12-26 | T15.5 F3 aprobada por Luis, que elige la portada «cuaderno» (3 últimos artículos) y guiar a la búsqueda. Implementada: `NoteCard.astro` y buscador en `index.astro`; sustituye «Lo último» plegado (RF-11). Evidencia: 152 tests, `astro check` 0/0, build; buscar «habitos» desde la portada abre el archivo con 1 resultado; 375, 660 y 1280 px sin scroll horizontal; consola limpia. Espera el sí de Luis |
| 2026-12-26 | T15.5 F4: `web-quality-gate` PASA CON PENDIENTES. Lighthouse móvil: accesibilidad 100 en claro en las 6 páginas probadas y también en oscuro en portada, archivo, artículo y guía; rendimiento 96–97, SEO y buenas prácticas 100 en portada, archivo y artículo. `slow-network-check` (slow-4g, CPU ×4, mediana de 3, ambas versiones en la misma máquina): LCP de portada 1.6 → 1.1 s y de artículo 1.8 → 1.2 s; CLS 0; fuente 103 KiB; CSS +2.2 KiB gzip y JS −0.1 KiB. Sin JS, 320 px, teclado en portada y `wrangler deploy --dry-run` correctos. Corregido: fondo al imprimir (PDF de 16 a 0.7 MB) e iconos con contraste forzado. Revisión ciega: 1.ª `CAMBIOS_NECESARIOS` (tarjetas pulsables solo en el título, por el giro de los `h2`), 2.ª `APROBADO`; la hizo Claude porque OpenCode agotó su cuota, así que no es de otra familia. 154 tests. Legal: `NO VERIFICADO` en esta fase. Sin verificar: móvil real, lector de pantalla, Turnstile con el tema nuevo, «Ver más» y datos de campo |
| 2026-12-26 | T15.5 validada por Luis, que autoriza push, PR, fusión y despliegue para probar en dispositivos reales y retoma T16. Define T17 (ajuste fino) y T18 (ajuste final, con su definición de «proyecto terminado»). `MEMORY.md` pasa a `.gitignore`; nunca se había subido |
| 2026-12-26 | T16: PR #10 fusionado (`b586b3b`) y desplegado por Workers Builds. Producción: rutas 200, archivos internos 404, 308 a HTTPS, cabeceras y CSP presentes, consola limpia; Lighthouse móvil 95–96 en rendimiento y 100 en accesibilidad, SEO y buenas prácticas; el hilo carga desde Supabase con 4 comentarios; el cron keepalive pasó lanzado a mano. Sin probar: envío, voto, borrado y cuarentena, porque piden pasar Turnstile y lo hace Luis |
| 2026-12-26 | T17, puntos 2 a 5 implementados: favicon con solo el trazo, `og-image.png` desde `scripts/og-image.html`, enlace suelto con trazo y flecha, búsqueda en título y descripción, y fecha corta en las notas. Punto 6: ortografía de «hábitos atómicos» corregida, sin el resto del filtro. Punto 1: tres propuestas esperan la elección de Luis. 157 tests, `astro check` 0/0. Sin revisión independiente todavía |
| 2026-12-26 | T17, punto 1: Luis elige la conversación (A), con pregunta según el tipo de artículo y la sección plegada al final. Sin abrirla no se descarga su código (29 KB) ni se consulta Supabase |
| 2026-12-26 | T17: PR #11 fusionado (`8252f84`) y desplegado. Al probarlo en sus teléfonos, Luis pide T17b |
| 2026-12-26 | T17b: los votos fallaban porque `toggle_vote` rechazaba a cualquiera con la IP del autor (14 intentos, 0 guardados). Pasan a depender del token con `set_vote`; la migración se aplica antes de desplegar. Requisito cambiado, y con él sus tests: el voto declara el valor final y la misma red puede votar |
| 2026-12-26 | T17b: la revisión independiente con Opus pide cambios. Mayor: dos votos seguidos de un lector nuevo creaban dos identidades y el primero quedaba huérfano; ahora solo una acción puede crearla (`src/lib/comments/ui/identity.ts`, con test visto en rojo y prueba en navegador). También: logo y dibujo con colores forzados, foco visible al publicar, voto en curso si el hilo se repinta, y Escape desde cualquier punto. Se borraron dos tests que buscaban texto de `submitReply` y `closeReply`: esas funciones ya no existen |
| 2026-12-26 | T17b: `comments_votes_by_reader` ensayada en Supabase con transacción revertida (12 casos: misma red, repetición, cambio, retirada, voto propio, límite, permisos) y aplicada con el sí de Luis. `toggle_vote` sigue hasta comprobar un voto real |
| 2026-12-27 | T17b publicado: PR #12 fusionado (`8fa4656`), rutas y cabeceras comprobadas en producción. Luis avisa de opciones cortadas en celulares: el selector de tipo recortaba «Curiosidades» en todos los anchos. Corregido en `fix/mobile-overflow`; 9 páginas medidas a 320, 360, 390 y 430 px, y a 360 con letra al 130 %, sin cortes ni scroll horizontal |
| 2026-12-27 | PR #13 fusionado (`605a537`) y medido en producción. Ajustes de Luis en `feat/reading-details`: hoja de papel bajo las barras translúcidas del navegador, flecha en lugar de «Archivo» en los artículos, entrada del artículo en una sola pieza, trazos a media pantalla y pie solo en la portada. Las notas nuevas (corchetes, llave, tachados, dibujos) esperan su elección |
| 2026-12-27 | Luis pide que las marcas parezcan de una persona caótica: `src/lib/ink.ts` define 6 marcas y 11 dibujos con 5 o más versiones, y `ink-article.ts` los reparte en el build. Guía en `docs/marcas.md`. Los artículos se revisan con él antes de cambiarlos. T18 queda definida |
| 2026-12-28 | Luis nota un desfase en su computadora (180 Hz, 1 píxel por punto) y no en el teléfono. Dos causas medidas: el papel se movía con JavaScript, detrás del texto, y cada trazo se repintaba en cada cuadro. Ahora el papel va con `animation-timeline` y el trazo a 18 fotogramas: en el mismo recorrido, pintar baja de 378 a 58 ms. Los tests del papel cambian porque la fórmula pasa de `paper-field.ts` al CSS; la velocidad exigida es la misma. Falta que Luis lo confirme en su equipo. El texto de «Sobre mí» pasa a Markdown |
| 2026-12-28 | PR #14 fusionado (`9e8af50`) y comprobado en producción: rutas, cabeceras, papel, trazos y enlaces. Primera de dos subidas; Luis prueba en sus dispositivos y navegadores. La segunda lleva «Sobre mí» y los artículos marcados, cuando los apruebe |
| 2026-12-28 | Luis pide coherencia: las marcas «se estiran, no se dibujan». Ahora todo trazo se dibuja (marcas, enlaces, buscador, foco de los campos) y los comentarios responden al pasar y al tocar como las tarjetas. Dibujos al margen, cada uno en su sitio. En borrador |
| 2026-12-28 | «Hábitos atómicos» aprobado por Luis: eslogan tachado con «ya cambió», apunte «esto es lo que yo rescaté» y cita final nueva, con sus palabras. Los votos negativos se siguen mostrando (decisión suya). Sigue «Lo que provocan tus ojos» |
| 2026-12-28 | Guía de Markdown reescrita (Luis la dejó a criterio del agente; falta su visto bueno): cada símbolo y cómo queda. RF-07 no se cumplía: el build corría sin git y nunca salía «editado el»; ahora las páginas se generan en Node y con el día local. Falta comprobarlo en Cloudflare al publicar |
