import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { withPageCache } from '../src/lib/page-cache.ts';

const response = (type, status = 200) =>
  new Response('x', { status, headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=0, must-revalidate', ETag: '"a"' } });
const cacheOf = (method, res) => withPageCache(new Request('https://a.test/', { method }), res).headers.get('Cache-Control');

test('una página se guarda unos minutos y conserva sus cabeceras', () => {
  const cached = withPageCache(new Request('https://a.test/'), response('text/html; charset=utf-8'));
  assert.match(cached.headers.get('Cache-Control'), /^public, max-age=300, stale-while-revalidate=\d+$/);
  assert.equal(cached.headers.get('ETag'), '"a"');
});

test('errores, acciones y otros archivos conservan su propia política', () => {
  const original = 'public, max-age=0, must-revalidate';
  assert.equal(cacheOf('GET', response('text/html', 404)), original);
  assert.equal(cacheOf('GET', response('application/json')), original);
  assert.equal(cacheOf('POST', response('text/html')), original);
});

// El Worker no se puede importar fuera de Astro: se comprueba que producción pasa por aquí.
test('el Worker aplica la caché a lo que responde el sitio publicado', async () => {
  const worker = await readFile(new URL('../src/worker.ts', import.meta.url), 'utf8');
  assert.match(worker, /:\s*withPageCache\(request, await handle\(request, env, ctx\)\)/);
});
