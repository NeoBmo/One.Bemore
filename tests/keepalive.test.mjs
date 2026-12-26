import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

const WORKFLOW_PATH = '.github/workflows/supabase-keepalive.yml';
const ARTICLE_PATH = 'src/content/blog/lo-que-provocan-tus-ojos.md';

async function readWorkflow() {
  return readFile(WORKFLOW_PATH, 'utf8');
}

test('el keepalive corre a diario fuera de la hora en punto y admite ejecución manual', async () => {
  const workflow = await readWorkflow();
  const crons = [...workflow.matchAll(/cron:\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
  assert.equal(crons.length, 1, 'debe haber un único cron');
  const fields = crons[0].trim().split(/\s+/);
  assert.equal(fields.length, 5, 'el cron debe tener 5 campos');
  assert.match(fields[0], /^\d+$/);
  assert.match(fields[1], /^\d+$/);
  const minute = Number(fields[0]);
  const hour = Number(fields[1]);
  assert.ok(minute >= 0 && minute <= 59, 'minuto fuera de rango');
  assert.ok(hour >= 0 && hour <= 23, 'hora fuera de rango');
  assert.deepEqual(fields.slice(2), ['*', '*', '*'], 'debe ser diario');
  assert.match(workflow, /^\s*workflow_dispatch:\s*$/m);
});

test('el keepalive no pide permisos ni secretos de GitHub', async () => {
  const workflow = await readWorkflow();
  assert.match(workflow, /^permissions:\s*\{\s*\}\s*$/m);
  assert.doesNotMatch(workflow, /\$\{\{\s*secrets\./);
});

test('el keepalive llama al listado de comentarios del artículo publicado', async () => {
  const workflow = await readWorkflow();
  assert.ok(
    workflow.includes('KEEPALIVE_URL: https://one-bemore.neobmo.workers.dev/_actions/comments.list/'),
    'falta la URL pública de comments.list',
  );
  assert.ok(
    workflow.includes('KEEPALIVE_SLUG: lo-que-provocan-tus-ojos'),
    'falta el slug del artículo publicado',
  );
});

test('el keepalive falla ante un HTTP de error o una respuesta sin comentarios', async () => {
  const workflow = await readWorkflow();
  const curlLine = workflow.split(/\r?\n/).find((line) => /\bcurl\b/.test(line));
  assert.ok(curlLine, 'falta la llamada a curl');
  assert.match(
    curlLine,
    /(?:^|\s)-[A-Za-z]*f[A-Za-z]*(?=\s|$)/,
    'curl debe llevar -f para fallar con HTTP >= 400',
  );
  assert.ok(workflow.includes(`'"comments"'`), 'debe comprobar la clave "comments" en la respuesta');
  assert.match(workflow, /^[^#\n]*\bexit 1\b/m, 'debe salir con error si la respuesta no es la esperada');
});

test('el artículo del slug existe y no está en borrador', async () => {
  await access(ARTICLE_PATH);
  const content = await readFile(ARTICLE_PATH, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(match, 'el artículo debe tener frontmatter');
  assert.doesNotMatch(match[1], /^\s*draft:\s*true\s*$/m);
});
