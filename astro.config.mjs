import { defineConfig, envField, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

// El código se pega en la hoja como un recorte. La cinta necesita un envoltorio propio: dentro
// del <pre> se movería con el scroll horizontal.
const clipping = {
  root(tree) {
    tree.children = [{ type: 'element', tagName: 'div', properties: { class: 'clipping' }, children: tree.children }];
  },
};

// URL pública del Worker en Cloudflare. Con un dominio propio, SITE_URL la sobrescribe.
export default defineConfig({
  site: process.env.SITE_URL || 'https://one-bemore.neobmo.workers.dev',
  integrations: [mdx(), sitemap()],
  redirects: { '/about': '/sobre-mi/' },
  // El tema por variables deja los colores del código en manos de prose.css.
  markdown: { shikiConfig: { theme: 'css-variables', transformers: [clipping] } },
  compressHTML: true,
  // Los artículos a la vista se descargan antes de tocarlos (unos 10 KB cada uno). Con ahorro
  // de datos o una red 2G, Astro espera al toque para no gastar.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  // El CSS viaja dentro del HTML: la primera página se pinta en una sola ida y vuelta.
  build: { inlineStylesheets: 'always' },
  // Una sola fuente variable para todo el sitio: el peso marca la jerarquía.
  // El archivo es local (Google Fonts, latín, ejes BNCE 0-50 y wght 300-800) porque el
  // proveedor de Fontsource descarga todos los ejes, que pesan un 65 % más.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Shantell Sans',
      cssVariable: '--font-reading',
      fallbacks: ['sans-serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/shantell-sans-latin-bnce-wght.woff2'],
            weight: '300 800',
            style: 'normal',
          },
        ],
      },
    },
  ],
  // Las páginas siguen siendo estáticas; solo las acciones de comentarios corren en el Worker.
  // Las imágenes se procesan en el build, y no hay sesiones: así el Worker no pide
  // servicios extra de Cloudflare (Images y KV) que el blog no usa.
  // Las páginas se generan en Node: la fecha de edición sale de git, y el entorno de Cloudflare
  // no puede ejecutarlo (fallaba en silencio y la fecha nunca aparecía).
  adapter: cloudflare({ imageService: 'compile', prerenderEnvironment: 'node' }),
  // CSP estricta: ningún asset se incrusta en el HTML (scripts, estilos, imágenes).
  // Los scripts se emiten como archivos externos con src, nunca con cuerpo inline.
  vite: {
    // Al generar las páginas en Node, Vite dejaría el CSS sin prefijos: sin -webkit-mask, un Chrome
    // anterior al 120 no pinta los trazos. Son versiones de 2023 en adelante.
    build: { assetsInlineLimit: 0, cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4'] },
  },
  session: false,
  // Variables del servidor. «secret» significa que se leen al atender cada petición,
  // nunca se copian al build. Opcionales: sin ellas los comentarios quedan «no disponibles».
  env: {
    schema: {
      // Sitekey pública: el navegador la necesita para pintar el widget. Se incrusta en el build.
      TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
      SUPABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      COMMENT_TOKEN_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      IP_HASH_SALT: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});