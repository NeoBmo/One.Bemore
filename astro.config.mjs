import { defineConfig, envField, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

// URL pública del Worker en Cloudflare. Con un dominio propio, SITE_URL la sobrescribe.
export default defineConfig({
  site: process.env.SITE_URL || 'https://one-bemore.neobmo.workers.dev',
  integrations: [mdx(), sitemap()],
  redirects: { '/about': '/sobre-mi/' },
  // El tema por variables deja los colores del código en manos de prose.css.
  markdown: { shikiConfig: { theme: 'css-variables' } },
  compressHTML: true,
  // Una sola fuente variable para todo el sitio: el peso marca la jerarquía.
  // El archivo es local (@fontsource-variable/shantell-sans 6.0.0) porque el proveedor de
  // Fontsource elige la variante con todos los ejes, que pesa más del doble.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Shantell Sans',
      cssVariable: '--font-reading',
      fallbacks: ['sans-serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/shantell-sans-latin-wght-normal.woff2'],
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
  adapter: cloudflare({ imageService: 'compile' }),
  // CSP estricta: ningún asset se incrusta en el HTML (scripts, estilos, imágenes).
  // Los scripts se emiten como archivos externos con src, nunca con cuerpo inline.
  vite: {
    build: { assetsInlineLimit: 0 },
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