// Las páginas solo cambian al publicar. Guardarlas 5 minutos evita preguntar al servidor en
// cada salto (y es lo que permite que la descarga anticipada sirva); durante una hora más, se
// muestra la copia y se renueva por detrás.
const PAGE_CACHE = 'public, max-age=300, stale-while-revalidate=3600';

export const withPageCache = (request: Request, response: Response): Response => {
  const isPage = response.headers.get('Content-Type')?.startsWith('text/html');
  if (!['GET', 'HEAD'].includes(request.method) || response.status !== 200 || !isPage) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', PAGE_CACHE);
  return new Response(response.body, { status: 200, headers });
};
