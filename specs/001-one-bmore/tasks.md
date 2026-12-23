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
| T15 | Puerta de calidad y revisión independiente | `chore/launch` | Aceptación | pendiente |
| T16 | Renombrar repositorio y desplegar | `chore/launch` | Aceptación | en_progreso |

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

## Necesita a Luis

| Cuándo | Qué |
|---|---|
| T5 | Revisar en navegador la sensación del fondo y el movimiento |
| T12 | Aprobar el proyecto nuevo de Supabase |
| T14 | Aprobar el plan de la interfaz antes de implementar (riesgo alto) y revisar el hilo en navegador |
| T16 | Sitekey y secreta reales, hostnames permitidos del widget (`workers.dev` actual, dominio final y `www` si aplica), prueba en cada hostname y puerta de integración con dominio final y Worker compilado + Supabase real + Turnstile real (list, post visible, voto desde otra red, borrado y cuarentena, con limpieza) |
| T16 | Aprobar push, PR, renombre y despliegue |
| Cuando exista | Enviar el dibujo de su hija para el logo |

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
