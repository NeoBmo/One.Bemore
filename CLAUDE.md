# One.Bemore

Blog personal en Astro. Luis escribe los artículos solo en Markdown.

- **Estado y siguiente paso:** `specs/001-one-bmore/tasks.md`, sección «Retoma».
- **Requisitos y decisiones:** `specs/001-one-bmore/spec.md` y `plan.md`.
- **Verificar:** `npm run test`, `npm run lint` y `npm run build`.
- **Publicar un artículo:** añadir un `.md` en `src/content/blog`.

## Reglas del proyecto

- CSS propio con tokens (`src/styles/tokens.css`); sin Tailwind.
- Aspecto de papel dibujado a mano: marcos, líneas e iconos salen de `src/styles/sketch.css`. Tarjetas y notas, sin relleno.
- Paleta mínima: papel, tinta, gris para lo secundario y rosado para lo que se toca y las marcas del texto. Tema claro u oscuro según el sistema, sin selector.
- Una sola fuente (Shantell Sans); titulares finos y altos. Menos es más: no explicar de más al lector.
- Es una experiencia propia: no copiar el estilo del portafolio.
- El sitio no explica el significado de los nombres.
- Animar solo `transform` y `opacity` (excepción: el trazo de las anotaciones), y respetar `prefers-reduced-motion`.
- El contorno de foco es siempre regular y visible; nada queda oculto sin JavaScript.
