# One.Bemore

Blog personal en Astro. Luis escribe los artículos solo en Markdown.

- **Estado y siguiente paso:** `specs/001-one-bmore/tasks.md`, sección «Retoma».
- **Requisitos y decisiones:** `specs/001-one-bmore/spec.md` y `plan.md`.
- **Verificar:** `npm run test`, `npm run lint` y `npm run build`.
- **Publicar un artículo:** añadir un `.md` en `src/content/blog`.

## Reglas del proyecto

- CSS propio con tokens (`src/styles/tokens.css`); sin Tailwind.
- Aspecto de papel dibujado a mano: marcos, líneas e iconos salen de `src/styles/sketch.css`. Tarjetas y notas, sin relleno ni cinta: la cinta es solo para imágenes y bloques de código.
- Paleta mínima: papel, tinta, gris para lo secundario y rosado para lo que se toca y las marcas del texto. Tema claro u oscuro según el sistema, sin selector.
- Una sola fuente (Shantell Sans); titulares finos y altos. Menos es más: no explicar de más al lector.
- Es una experiencia propia: no copiar el estilo del portafolio.
- El sitio no explica el significado de los nombres.
- Animar solo `transform` y `opacity` (excepción: los trazos, que se dibujan como a lápiz y nunca se estiran), y respetar `prefers-reduced-motion`.
- El foco siempre se ve: un trazo continuo de 2 px con esquinas a mano (`base.css`); en campos de texto se enciende y repasa su marco. Nada queda oculto sin JavaScript.
- Fondo: puntos y grano son una sola hoja y se mueven juntos.
- Ligero primero: todo dibujo en SVG, sin dependencias nuevas de cliente, y cada página por debajo de 15 KB comprimidos sin contar la fuente.
- Antes de publicar un artículo, pasarlo por la skill `mi-voz`: ortografía y tildes, sin cambiar ideas. Las marcas y dibujos siguen `docs/marcas.md`: cada uno con significado, hasta 8 marcas y 3 dibujos por artículo.
