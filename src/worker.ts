import { handle } from '@astrojs/cloudflare/handler';
import { applySecurityHeaders, httpsRedirect } from './lib/security';

// Entrypoint del Worker. Toda petición pasa por aquí antes de servir páginas,
// assets o acciones, así que las cabeceras cubren también redirecciones y 404.

type WorkerEnv = Parameters<typeof handle>[1];
type WorkerContext = Parameters<typeof handle>[2];

const withSecurityHeaders = (response: Response) => applySecurityHeaders(response, { csp: !import.meta.env.DEV });

// Redirecciones de `astro.config.mjs`. Con `run_worker_first`, el handler del
// adaptador no hace match de las rutas redirigidas (son prerender) y busca
// `/about` en ASSETS, cuya petición sigue el 301 de `_redirects` y devuelve 200
// en la URL antigua. Responder aquí conserva el 301 original. Mantener en
// sincronía con `redirects` del config.
const REDIRECTS: Readonly<Record<string, string>> = {
  '/about': '/sobre-mi/',
};

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: WorkerContext): Promise<Response> {
    const url = new URL(request.url);

    const redirect = httpsRedirect(url);
    if (redirect) {
      // 308 conserva método y cuerpo; la redirección también lleva las cabeceras.
      return withSecurityHeaders(new Response(null, { status: 308, headers: { Location: redirect } }));
    }

    const destination = REDIRECTS[url.pathname.replace(/\/$/, '') || '/'];
    if (destination) {
      return withSecurityHeaders(new Response(null, { status: 301, headers: { Location: destination } }));
    }

    const response = await handle(request, env, ctx);
    return withSecurityHeaders(response);
  },
};
