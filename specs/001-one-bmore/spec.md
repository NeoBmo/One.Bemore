# one.bmore: spec

Perfil `con-suite` (`node --test`). Riesgo alto solo en comentarios: datos públicos
escritos por anónimos. La spec va en español porque Luis la revisa y decide sobre ella.

## Objetivo

Blog personal a la antigua con interfaz moderna: se escribe solo con Markdown y se
lee en un cuaderno de papel punteado. Debe ser sencillo de mantener y presumible.

**Fuera de alcance:** escribir artículos (los escribe Luis), panel de administración,
cuentas de usuario y funciones de IA dentro del blog.

## Identidad

| Tema | Decisión |
|---|---|
| Nombre | One.Bemore; el sitio no explica su significado |
| Color | Papel `#f6f1e7` y tinta `#2b2a28` en claro; `#171512` y `#ece6da` en oscuro; gris para lo secundario y rosado para lo que se toca y las marcas del texto. Tema automático según el sistema |
| Fuente | Shantell Sans en todo el sitio, con titulares finos y altos de letra irregular; monoespaciada del sistema solo en bloques de código |
| Principio | Menos es más: no explicar de más al lector |
| Logo | La cara del dibujo de su hija; el nombre la acompaña solo en la portada. El dibujo completo, en `/sobre-mi/` |
| Fondo | Una sola hoja de puntos y grano que se mueve más lento que el texto |
| Estilos | CSS propio con tokens, sin Tailwind; marcos, líneas e iconos dibujados a mano |

> Tabla actualizada al cerrar T15.5 (2026-12-26). Las decisiones D1 a D7 y sus ajustes están en `plan.md`, «Rediseño visual papel (T15.5)».

## Requisitos

### Contenido

- RF-01: EL SISTEMA generará cada artículo desde un archivo Markdown en `src/content/blog`, sin tocar código.
- RF-02: SI el frontmatter no cumple el esquema, ENTONCES EL SISTEMA fallará el build indicando el campo.
- RF-03: EL SISTEMA aceptará `type` con uno de: `reflexion`, `historia`, `curiosidad`, `ensenanza`.
- RF-04: MIENTRAS un artículo tenga `draft: true`, EL SISTEMA lo excluirá de producción, listados y RSS.
- RF-05: CUANDO un artículo tenga `series`, EL SISTEMA enlazará la lección anterior y la siguiente según `order`; fuera de una serie no habrá anterior ni siguiente.
- RF-06: EL SISTEMA mostrará título, fecha de creación y minutos de lectura en cada artículo y tarjeta.
- RF-07: CUANDO un commit cambie un artículo en un día posterior a `pubDate`, EL SISTEMA mostrará la fecha de edición.
- RF-08: SI el commit incluye `[sin-edicion]` o es anterior al 2026-11-08, ENTONCES EL SISTEMA no lo contará como edición.
- RF-09: SI existe `updatedDate` en el frontmatter, ENTONCES EL SISTEMA la usará en lugar de la fecha de git.
- RF-10: CUANDO un artículo tenga `note`, EL SISTEMA la mostrará al pie como «Última anotación», firmada por Luis.

### Navegación

- RF-11: EL SISTEMA mostrará en el inicio el título, una línea que diga qué es el blog, los 3 artículos más recientes como notas dibujadas y un buscador que lleva al archivo con el resultado (ajuste de Luis del 2026-12-26).
- RF-12: EL SISTEMA ofrecerá `/blog/` como lista de 10 artículos que crece con «Ver más».
- RF-13: CUANDO la persona escriba en el buscador, EL SISTEMA filtrará por título y descripción, sin distinguir tildes ni mayúsculas y sin recargar.
- RF-14: CUANDO la persona elija un tipo, EL SISTEMA filtrará por ese tipo y lo reflejará en `?tipo=`.
- RF-15: SI JavaScript no está disponible, ENTONCES EL SISTEMA mostrará la lista completa.
- RF-16: EL SISTEMA ofrecerá `/sobre-mi/`, `/rss.xml` (sin enlace visible), sitemap y una página 404 propia.
- RF-17: CUANDO se visite `/about`, EL SISTEMA redirigirá a `/sobre-mi/`.

### Apariencia y movimiento

- RF-18: MIENTRAS se haga scroll, EL SISTEMA moverá la hoja entera (puntos y grano juntos) a 0.35 de la velocidad del contenido, con CSS y sin JavaScript; un navegador sin `animation-timeline` la dejará quieta.
- RF-19: retirado por RF-51 (T15.5): ya no hay luz ni rastro.
- RF-19b: retirado por RF-51 (T15.5): ya no hay onda de luz.
- RF-20: MIENTRAS `prefers-reduced-motion: reduce` esté activo, EL SISTEMA dejará el fondo quieto y sin transiciones de movimiento.
- RF-21: EL SISTEMA animará solo `transform` y `opacity`, y cada animación comunicará un estado.
- RF-22: CUANDO se navegue entre páginas, EL SISTEMA dejará quietos el fondo y la cabecera y moverá la hoja: hacia adelante entra por la derecha y al volver por la izquierda, con el título viajando desde la tarjeta.
- RF-23: EL SISTEMA no tendrá scroll horizontal a 375 px y mantendrá contraste mínimo de 4.5:1 en texto.

### Comentarios

- RF-24: EL SISTEMA mostrará los comentarios solo al final del artículo, plegados bajo una pregunta que depende del `type`; CUANDO alguien abra la sección o llegue con `#comentarios`, EL SISTEMA los cargará.
- RF-25: CUANDO alguien comente o quiera votar por primera vez, EL SISTEMA emitirá un token aleatorio firmado con un secreto del servidor y guardará solo su hash; un token sin firma válida no sirve.
- RF-26: CUANDO un comentario pase los filtros, EL SISTEMA lo publicará al instante.
- RF-27: SI un comentario parece spam, ENTONCES EL SISTEMA lo dejará en `quarantined`, invisible para el público.
- RF-28: CUANDO alguien responda, EL SISTEMA guardará `parent_id` y mostrará sangría hasta 4 niveles.
- RF-29: CUANDO un lector vote, EL SISTEMA guardará un voto `+1` o `-1` por comentario y lector.
- RF-30: EL SISTEMA usará los votos para ordenar, nunca para ocultar.
- RF-31: CUANDO Luis marque `hidden` o `deleted`, EL SISTEMA conservará la rama y mostrará un texto sustituto.
- RF-32: SI Supabase falla, ENTONCES EL SISTEMA mantendrá el artículo legible e indicará que los comentarios no están disponibles.
- RF-33: EL SISTEMA mantendrá la clave secreta solo en el servidor, con RLS activo y sin políticas públicas.
- RF-34: SI el texto tiene menos de 2 o más de 2000 caracteres, o el alias más de 40, ENTONCES EL SISTEMA rechazará el comentario indicando el motivo.
- RF-35: SI una misma IP envía más de 5 comentarios en 10 minutos, ENTONCES EL SISTEMA rechazará los siguientes hasta que pase la ventana.
- RF-36: SI el campo trampa llega relleno, ENTONCES EL SISTEMA responderá como si aceptara el comentario, sin guardarlo.
- RF-37: CUANDO quien comentó lo borre con su token, EL SISTEMA lo marcará como borrado por su autor sin tocar el estado de moderación; nunca volverá a publicarse, aunque Luis lo apruebe, y nadie más podrá borrarlo.
- RF-38: EL SISTEMA no permitirá votar el propio comentario. «Propio» lo decide el token del lector, no la IP: en una misma red leen varias personas. El navegador pide el voto final (1, -1 o 0) y repetir la petición no lo cambia.
- RF-62: CUANDO un lector comente por primera vez, EL SISTEMA fijará su alias; sus siguientes comentarios lo conservarán y el formulario no volverá a pedirlo. Un alias en cuarentena no se fija.
- RF-63: CUANDO un lector identificado abra el hilo, EL SISTEMA le mostrará sus propios votos, leídos del servidor.
- RF-64: CUANDO haya que verificar que no es un bot, EL SISTEMA lo hará sin ocupar la página; SI hace falta un gesto, ENTONCES mostrará una nota superpuesta que se puede cancelar sin perder lo escrito.
- RF-39: EL SISTEMA guardará la IP solo como hash con sal secreta, nunca en claro.

**Moderación automática a cuarentena:** más de un enlace, una palabra de la lista de `banned-words.ts`,
texto mayormente en mayúsculas (más de 20 letras y más del 70 % mayúsculas) o un carácter repetido 8 veces seguidas.
Las respuestas a un comentario en cuarentena tampoco se muestran.

### Lanzamiento y privacidad

- RF-40: CUANDO una petición llegue por HTTP a un host público, EL SISTEMA responderá con un 308 a la misma URL en HTTPS conservando ruta y consulta.
- RF-41: EL SISTEMA enviará en toda respuesta las cabeceras de seguridad: Content-Security-Policy restrictiva (scripts propios y de Turnstile, estilos propios con `'unsafe-inline'` solo en CSS, imágenes propias y `data:`, fuentes propias y `frame-ancestors 'none'`), HSTS sin subdominios ni preload, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva y `X-Frame-Options: DENY`.
- RF-42: SI se solicita una ruta inexistente o un archivo interno (`.dev.vars`, `.env`, `.git`, `/server/`, `/dist/`), ENTONCES EL SISTEMA responderá 404 con las mismas cabeceras de seguridad.
- RF-43: EL SISTEMA ofrecerá `/privacidad/` en español y enlazará a ella desde el pie de la portada y al pie de los comentarios abiertos, que es donde se entregan datos (ajuste de Luis del 2026-12-27: el pie solo va en la portada).
- RF-44: EL SISTEMA publicará `/og-image.png` de 1200×630 y declarará `og:image` y las tarjetas de Twitter/X (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`) con URL absoluta.
- RF-45: EL SISTEMA detallará en `/privacidad/` los datos que trata (alias, texto, hash de IP con sal, hash del token, votos y almacenamiento local), sus fines, el responsable y contacto, proveedores, conservación y derechos conforme a la legislación colombiana.
- RF-46: EL SISTEMA no usará cookies propias, analítica ni rastreadores de terceros; Turnstile solo se cargará al interactuar con los comentarios.

### Rediseño visual papel (T15.5)

Requisitos actualizados con las decisiones de Luis del 2026-12-26 (D1–D7 en `plan.md`): D1 paleta aprobada para probar con revisión tras F1; D2 tema solo automático; D3 Shantell Sans única (se elimina iA Writer Quattro); patrón de puntos tipo apunte con grano prioritario; D4 condicionada al `vet` de F0; D5, D6 y D7 aprobadas. La aprobación sigue siendo por fases: cada puerta F0–F4 necesita el sí explícito de Luis sobre el resultado real.

- RF-47: EL SISTEMA ofrecerá tema claro de papel hueso (`#f6f1e7`, grafito `#2b2a28`, muted `#5f5a52`, rosado de texto `#b0306f`; `#f472b6` solo decoración o resaltado) y tema oscuro de tinta cálida (`#171512`, hueso `#ece6da`, muted `#a39c8f`, rosado `#f472b6`), con contraste mínimo 4.5:1 en texto normal y 3:1 en texto grande y en controles o foco, y seguirá exclusivamente `prefers-color-scheme`. La paleta queda aprobada para probar (D1) y se revisa con Luis tras ver F1 en navegador real.
- RF-48: (Descartado por coste, D2 del 2026-12-26.) El selector manual de tema y su persistencia en `localStorage` no se implementan: el tema es solo automático por `prefers-color-scheme` (RF-47), sin script de tema.
- RF-49: EL SISTEMA usará Shantell Sans (fuente variable, subconjunto latín, autoalojada) como única familia del sitio en titulares, subtítulos, etiquetas, cifras, párrafos, listas, comentarios, formularios y controles, con tamaños legibles, pesos variables (300–800), interlineado generoso y márgenes anchos como compensación de legibilidad; los bloques de código usarán la monoespaciada del sistema y el único respaldo si la webfont falla será `sans-serif` del sistema. No se usará iA Writer Quattro.
- RF-50: SI Shantell Sans no supera en F1 la prueba de legibilidad sobre una muestra real de artículo largo (escritorio y 375 px) o el presupuesto de peso, ENTONCES EL SISTEMA detendrá la fase y no introducirá otra fuente en silencio: se vuelve a decidir con Luis (ajustes tipográficos o alternativa) y se deja constancia de la decisión.
- RF-51: EL SISTEMA sustituirá el fondo de puntos con luces actual por dos capas vivas: un fondo de papel (color hueso o tinta cálida, patrón de puntos tenue tipo bullet-journal —rejilla de puntos, sin líneas ni cuadrícula— y grano de papel prioritario para dar textura y evitar el fondo liso digital) y el contenido encima; sin luces, rastro ni onda de cursor. El grano se resuelve con `feTurbulence` u otra estrategia medida en F0 y no repinta al hacer scroll.
- RF-52: MIENTRAS se haga scroll y `prefers-reduced-motion: no-preference` esté activo, EL SISTEMA desplazará la hoja entera, puntos y grano juntos, a 0.35 de la velocidad del contenido mediante `transform`; con `prefers-reduced-motion: reduce` quedará quieta (ajuste de Luis en T17b: antes solo se movían los puntos, a 0.12).
- RF-53: CUANDO una página muestre imágenes de contenido o bloques de código, EL SISTEMA los presentará con cinta adhesiva semitransparente de bordes irregulares, en diagonal y con ángulo variado pero coherente, y con micro-rotaciones decorativas de hasta ±1.5°; también podrá inclinar titulares (hasta 0.7°) y las notas de la portada (hasta 1.2°), por ajuste de Luis; nunca rotará texto corrido ni controles, ni provocará scroll horizontal a 375 px.
- RF-54: EL SISTEMA aplicará bordes asimétricos y redondeos minúsculos de hasta 2 px solo a piezas decorativas y tarjetas, y dibujará con trazo irregular los bordes de tarjetas, controles y separadores y el subrayado de los enlaces, y mostrará el foco con un trazo continuo de 2 px de esquinas a mano, sin el contorno del navegador (ajustes de Luis del 2026-12-26).
- RF-55: CUANDO una sección o anotación entre en el viewport, EL SISTEMA la revelará una sola vez con `IntersectionObserver`, de forma escalonada y usando `transform` y `opacity`; sin JavaScript el contenido será visible en su estado final y con `prefers-reduced-motion: reduce` aparecerá sin movimiento. El texto de un artículo no se revela por partes: entra entero con la página, y las anotaciones se dibujan hacia la mitad de la pantalla (ajuste de Luis del 2026-12-27).
- RF-56: EL SISTEMA aplicará anotaciones a mano, según `docs/marcas.md`, sobre elementos semánticos (`<mark>`, `<del>`, `<ins>`, `<em>`, `<strong>`, `<ruby>`, `<aside>`) o neutros si solo decoran (`<span>`, `<div>`, `<i>`), con fondos y pseudo-elementos CSS que no añaden contenido, manteniendo el texto legible y anunciado una sola vez por lector de pantalla; sin JavaScript se verá el estilo nativo o estático y nunca texto oculto.
- RF-57: CUANDO una anotación rough entre en viewport, EL SISTEMA la dibujará una sola vez recorriendo la línea como un lápiz, sin estirarla, limitado a anotaciones decorativas (excepción D5 aprobada, con tope de 8 anotaciones por página) y con `prefers-reduced-motion: reduce` la mostrará completa de inmediato.
- RF-58: EL SISTEMA aplicará un efecto *stepped* (transición por pasos) al hover y la pulsación de elementos interactivos, usando solo `transform` y `opacity`, y lo desactivará con `prefers-reduced-motion: reduce`.
- RF-59: EL SISTEMA respetará el presupuesto de rendimiento: fuentes totales ≤ 115 KiB woff2 (con Shantell Sans variable `BNCE` y `wght`, latín, 103 KiB, como única familia; sin iA Writer Quattro), JavaScript añadido ≤ 5 KiB gzip, CLS < 0.1, LCP móvil sin regresión superior al 10 % sobre la línea base de T15 y grano de papel sin repintado al hacer scroll.
- RF-60: EL SISTEMA conservará las garantías vigentes: CSP sin scripts inline ni orígenes nuevos de script, sin cookies propias ni rastreadores, sin scroll horizontal a 375 px, consola limpia, buscador, comentarios y enlaces legales intactos, y `prefers-reduced-motion` respetado en toda animación nueva.
- RF-65: CUANDO un artículo use una marca o un dibujo, EL SISTEMA le dará una de sus cinco o más versiones, sin repetir hasta gastarlas y con un trazo ligeramente distinto cada vez; el reparto se hace en el build, es estable entre builds y la página solo lleva los trazos que usa (`docs/marcas.md`).
- RF-61: EL SISTEMA no modificará los artículos ni añadirá anotaciones o tachones al contenido existente sin aprobación de Luis; las capacidades de anotación quedarán disponibles para el Markdown que él marque (`<mark>`, `<del>` y atributos de anotación).

**Criterios de aceptación de T15.5 (verificables):**

1. `npm run test`, `npm run lint` y `npm run build` pasan sin variables de entorno; `npm run preview` no muestra violaciones de CSP con los scripts nuevos del propio origen.
2. Tests nuevos en la suite (`node --test`): contraste calculado desde los tokens de ambos temas (texto ≥ 4.5:1, texto grande y controles/foco ≥ 3:1, rosado de texto claro ≥ 4.5:1); tipografía (Shantell Sans única en `astro.config.mjs`, tokens y `body`/`.prose`/controles, sin iA Writer Quattro y con respaldo solo `sans-serif` del sistema); tema solo automático (sin script de tema ni `localStorage` de tema); `paper-field` (desplazamiento y apagado con movimiento reducido, patrón de puntos sin líneas ni cuadrícula); revelado y anotaciones (configuración pura, estado final con movimiento reducido, sin texto duplicado); guardas estáticas (sin scripts inline con cuerpo, sin orígenes nuevos en CSP, sin `innerHTML` en scripts nuevos, tarjetas pulsables en toda su superficie).
3. Navegador real en escritorio y 375 px, tema claro y oscuro (automático por `prefers-color-scheme`): sin scroll horizontal, consola limpia, foco visible en ambos temas y contraste comprobado.
4. Con JavaScript desactivado: páginas completas, tachones (`<del>`) y resaltados (`<mark>`) visibles, sin secciones ocultas por animaciones.
5. Con `prefers-reduced-motion: reduce`: sin paralaje, sin revelado animado, sin efecto stepped y anotaciones completas desde el primer pintado.
6. Rendimiento medido contra la línea base de T15 (Lighthouse o `slow-network-check` móvil, capturas de repintado al hacer scroll): fuentes ≤ 115 KiB woff2, JS añadido ≤ 5 KiB gzip, CLS < 0.1, LCP ≤ +10 % sobre la base y sin repintado del grano.
7. Accesibilidad: lector de pantalla o árbol de accesibilidad anuncia una sola vez el texto tachado/resaltado; anotaciones y cinta son decorativas; foco y controles cumplen contraste en ambos temas.
8. `vet` de la fuente Shantell Sans con veredicto positivo en F0 y trazos propios en lugar de Rough Notation (D4); cada fase (F0 a F4) cerrada con aprobación explícita de Luis; en la puerta de F1, Luis aprueba en navegador real la paleta (revisión tras F1) y la legibilidad de Shantell Sans en una muestra real de artículo largo (escritorio y 375 px, claro y oscuro); si la muestra no convence, la fase se detiene y se vuelve a decidir con Luis (RF-50); `web-quality-gate` pasado; revisión independiente de otra familia (`blind-review`) `APROBADO`; aprobación final de Luis antes de merge o despliegue.

## Criterios de aceptación

1. `npm run test`, `npm run lint` y `npm run build` pasan.
2. Añadir un `.md` válido publica un artículo sin más cambios.
3. Verificado en navegador real: escritorio, 375 px, `prefers-reduced-motion` y consola sin errores.
4. El sitio pasa `web-quality-gate` antes de publicarse.
5. Comentarios: revisión independiente con la capacidad más alta y aprobación de Luis.
6. En producción, todas las rutas y respuestas llevan las cabeceras de seguridad, `http://` redirige con 308 a HTTPS, `/privacidad/` es accesible desde la portada y desde los comentarios abiertos, y `/og-image.png` responde 200.
7. `npm audit --omit=dev` da 13 avisos (solo tooling/build: wrangler, @cloudflare/vite-plugin, miniflare, ws, css-select, domutils vía astro→svgo); los avisos de `npm audit` (7 moderate, 6 high) se documentan sin cambios major ni `--force` en T15. Son dependencias de build empaquetadas por Astro y wrangler, sin exposición aparente en el runtime de producción; aceptados por Luis (2026-12-26) para este merge.

## Sugerencias

| Sugerencia | Estado |
|---|---|
| Última anotación como raíz del hilo | v1 |
| Archivo por año, anterior y siguiente, RSS visible | v1 |
| Colofón en `/sobre-mi/` que explique cómo está hecho | v1 |
| Imagen social genérica (`og:image`) | v1 (T15) |
| Fuente propia con la letra de Luis | Después; pasa por `vet` |
| Imagen social por artículo | Después |
| Revisar dependencias de build tras el lanzamiento | Después; 13 avisos de `npm audit` solo en herramientas de build |
| Lista de sitios recomendados | Después; necesita sus enlaces |
| Página `/ahora`, botones 88x31 | Después |
| Aviso a Luis cuando entre un comentario | Después; es el mayor riesgo de abrirlos |
