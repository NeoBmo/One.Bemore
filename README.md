<p align="center">
  <a href="https://one-bemore.neobmo.workers.dev">
    <img src="assets/banner.svg" width="100%" alt="Una cara sonriente con piernas, dibujada a mano por una niña, baila junto al nombre One.Bemore sobre papel oscuro punteado.">
  </a>
</p>

# One.Bemore

**Un cuaderno abierto: lo que aprendo y lo que no dejo de pensar, escrito con calma para leer sin prisa.**

[Léelo en vivo](https://one-bemore.neobmo.workers.dev)

Es mi blog personal. Escribo reflexiones, historias, curiosidades y enseñanzas, y cada texto
abre una conversación: se puede comentar sin crear una cuenta. No hay anuncios ni
analítica.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/portada-oscuro.webp">
  <img src="assets/portada-claro.webp" width="100%" alt="Portada del blog: el título «Un cuaderno abierto», tres notas dibujadas a mano con los últimos artículos y un buscador.">
</picture>

## Cómo funciona

Cada artículo es un archivo Markdown. Al subirlo, Astro genera todas las páginas de una vez y un
Worker de Cloudflare las entrega ya hechas, con sus cabeceras de seguridad y su caché. Lo único
que se calcula en cada visita son los comentarios.

```mermaid
flowchart LR
  A[Artículo en Markdown] --> B[Astro genera las páginas]
  B --> C[El Worker las entrega]
  D[Comentario] --> E[El Worker valida y modera] --> F[(Supabase)]
```

## Las decisiones

- **Todo está dibujado a mano.** Los marcos, los iconos y los subrayados son trazos SVG con
  defectos a propósito. Las marcas de un artículo se dibujan al leerlo, como a lápiz: cada una
  tiene varias versiones y no se repiten hasta gastarlas. Sin librerías de interfaz.
- **Leer va primero.** El texto está en el HTML y se lee aunque JavaScript no cargue. El tema
  claro u oscuro sigue al sistema, y quien pide menos movimiento no ve desplazamientos.
- **Comentar no pide datos personales.** Cada lector recibe un alias y un token firmado; la base
  de datos solo guarda su huella. Lo sospechoso espera en cuarentena hasta que yo lo reviso, y
  los votos ordenan, nunca ocultan.
- **La fecha de edición no se escribe.** Sale del historial de Git, así que no se olvida ni se
  inventa.

## Pruébalo

Necesitas [Node](https://nodejs.org) 24 o superior.

```bash
git clone https://github.com/NeoBmo/One.Bemore.git
cd One.Bemore
npm install
npm run dev
```

Abre `http://localhost:4321`. El blog funciona sin configurar nada más.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local, con los cambios al instante |
| `npm run test` | Tests de la lógica y de las reglas del sitio |
| `npm run lint` | Revisión de tipos |
| `npm run build` | Genera el sitio en `dist/` |

<details>
<summary>Probar también los comentarios</summary>

Copia `.dev.vars.example` como `.dev.vars` y completa lo que indica. Sin base de datos, los
comentarios viven en memoria y se borran al reiniciar.

| Variable | Para qué |
|---|---|
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Comprobar que comenta una persona |
| `COMMENT_TOKEN_SECRET` | Firmar el token de cada lector |
| `IP_HASH_SALT` | Guardar la huella de la IP en vez de la IP |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Base de datos; opcionales en local |

Las tablas y sus permisos están en `supabase/migrations/`.

</details>

<details>
<summary>Escribir un artículo</summary>

Crea un archivo en `src/content/blog/`. Su nombre es la dirección: `mi-articulo.md` se publica en
`/blog/mi-articulo/`.

```yaml
---
title: 'Título del artículo'
description: 'Una o dos líneas para la tarjeta y los buscadores.'
pubDate: 'Dec 29 2026'
type: reflexion # reflexion | historia | curiosidad | ensenanza
note: 'Última anotación, abre el hilo de comentarios.' # opcional
series: 'Markdown' # opcional, para mini cursos
order: 1 # obligatorio si hay series
draft: false # true lo oculta al publicar
---
```

Subrayados, tachones, notas al margen y dibujos se explican en la [guía de marcas](docs/marcas.md).
Si un commit no cambia el contenido de un artículo, añade `[sin-edicion]` a su mensaje y la fecha
de edición no se mueve.

</details>

<details>
<summary>Estructura del proyecto</summary>

| Ruta | Contenido |
|---|---|
| `src/content/` | Los artículos y el texto de «Sobre mí» |
| `src/pages/`, `src/layouts/`, `src/components/` | Rutas, plantillas y piezas |
| `src/styles/` | Colores y medidas (`tokens.css`), trazos a mano (`sketch.css`) y estilos |
| `src/scripts/` | Lo poco que corre en el navegador |
| `src/lib/` | La lógica: fechas, trazos, buscadores y seguridad |
| `src/lib/comments/`, `src/actions/` | Comentarios: reglas, base de datos y servidor |
| `src/worker.ts` | Entrada en Cloudflare: cabeceras de seguridad y caché |
| `supabase/migrations/` | Tablas y permisos de los comentarios |
| `tests/` | Tests con `node:test`, sin librerías |

</details>

## Créditos

La cara del logo y el dibujo de «Sobre mí» son de mi hija. La letra es
[Shantell Sans](https://github.com/arrowtype/shantell-sans), con licencia SIL Open Font License.

Hecho por Luis Rodríguez · [neobmo.github.io](https://neobmo.github.io)
