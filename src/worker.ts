import { handle } from '@astrojs/cloudflare/handler';
import { withPageCache } from './lib/page-cache';
import { applySecurityHeaders, httpsRedirect } from './lib/security';

// Entrypoint del Worker. Toda petición pasa por aquí antes de servir páginas,
// assets o acciones, así que las cabeceras cubren también redirecciones y 404.

type WorkerEnv = Parameters<typeof handle>[1];
type WorkerContext = Parameters<typeof handle>[2];

const withSecurityHeaders = (response: Response) => applySecurityHeaders(response, { csp: !import.meta.env.DEV });

// Con `run_worker_first: true`, el handler del adaptador no consulta `ASSETS` en
// desarrollo: `devMatch` devuelve la ruta 404 para cualquier URL desconocida y
// los assets de Vite y `public/` acaban en 404. En `astro dev` se intenta primero
// ASSETS y, si responde 404, se delega en el handler. En producción no se usa.
const devAsset = async (request: Request, env: WorkerEnv): Promise<Response | null> => {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  // Los segmentos que empiezan por punto (`.dev.vars`, `.git`…) no se prueban en Vite, salvo
  // las dependencias que él mismo prepara: sin ellas los comentarios no cargan en desarrollo.
  const path = new URL(request.url).pathname.replace(/^\/node_modules\/\.vite\/deps\//, '/');
  if (path.split('/').some((segment) => segment.startsWith('.'))) return null;
  const asset = await env.ASSETS.fetch(request.url);
  return asset.status === 404 ? null : asset;
};

// Redirecciones de `astro.config.mjs`. Con `run_worker_first`, el handler del
// adaptador no hace match de las rutas redirigidas (son prerender) y busca
// `/about` en ASSETS, cuya petición sigue el 301 de `_redirects` y devuelve 200
// en la URL antigua. Responder aquí conserva el 301 original. Mantener en
// sincronía con `redirects` del config.
const REDIRECTS: Readonly<Record<string, string>> = {
  '/about': '/sobre-mi/',
};

// `/about` y `/about/` van a la misma ruta; la consulta se conserva.
const redirectDestination = (pathname: string): string | null => {
  const clean = pathname.replace(/\/+$/, '') || '/';
  for (const from of Object.keys(REDIRECTS)) {
    if (clean === from) return REDIRECTS[from];
  }
  return null;
};

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: WorkerContext): Promise<Response> {
    const url = new URL(request.url);

    const redirect = httpsRedirect(url);
    if (redirect) {
      // 308 conserva método y cuerpo; la redirección también lleva las cabeceras.
      return withSecurityHeaders(new Response(null, { status: 308, headers: { Location: redirect } }));
    }

    const destination = redirectDestination(url.pathname);
    if (destination) {
      return withSecurityHeaders(new Response(null, { status: 301, headers: { Location: `${destination}${url.search}` } }));
    }

    const response = import.meta.env.DEV
      ? ((await devAsset(request, env)) ?? (await handle(request, env, ctx)))
      : withPageCache(request, await handle(request, env, ctx));
    return withSecurityHeaders(response);
  },
};
