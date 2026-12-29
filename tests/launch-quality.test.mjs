import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import test from 'node:test';

const read = (path) => readFile(path, 'utf8');

const stripJsonc = (text) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/,\s*([}\]])/g, '$1');

const walk = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
};

test('wrangler.jsonc usa el worker propio y run_worker_first sin perder el resto', async () => {
  const config = JSON.parse(stripJsonc(await read('wrangler.jsonc')));

  assert.equal(config.main, './src/worker.ts');
  assert.deepEqual(config.assets, {
    directory: './dist/client',
    binding: 'ASSETS',
    run_worker_first: true,
  });
  assert.equal(config.name, 'one-bemore');
  assert.ok(config.compatibility_date);
  assert.ok(Array.isArray(config.compatibility_flags));
  assert.equal(config.observability.enabled, true);
});

test('el worker conserva las redirecciones declaradas en astro.config.mjs', async () => {
  const config = await read('astro.config.mjs');
  const worker = await read('src/worker.ts');
  const block = config.match(/redirects:\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  const entries = [...block.matchAll(/'([^']+)':\s*'([^']+)'/g)].map((match) => [match[1], match[2]]);

  assert.ok(entries.length > 0, 'astro.config.mjs no declara redirects');
  for (const [from, to] of entries) {
    assert.ok(worker.includes(`'${from}': '${to}'`), `falta en src/worker.ts: ${from} -> ${to}`);
  }
});

test('public/og-image.png es un PNG de 1200x630', async () => {
  const png = await readFile('public/og-image.png');

  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(png.subarray(12, 16).toString('ascii'), 'IHDR');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('BaseHead emite og:image absoluta, dimensiones, alt y Twitter/X', async () => {
  const head = await read('src/components/BaseHead.astro');

  assert.match(head, /new URL\('\/og-image\.png', Astro\.site\)/);
  assert.match(head, /property="og:image"\s+content=\{image\}/);
  assert.match(head, /property="og:image:width"\s+content="1200"/);
  assert.match(head, /property="og:image:height"\s+content="630"/);
  assert.match(head, /property="og:image:type"\s+content="image\/png"/);
  assert.match(head, /property="og:image:alt"\s+content=\{imageAlt\}/);
  assert.match(head, /name="twitter:card"\s+content="summary_large_image"/);
  assert.match(head, /name="twitter:title"\s+content=\{pageTitle\}/);
  assert.match(head, /name="twitter:description"\s+content=\{description\}/);
  assert.match(head, /name="twitter:image"\s+content=\{image\}/);
  assert.match(head, /name="twitter:image:alt"\s+content=\{imageAlt\}/);
  assert.match(head, /property="og:type"\s+content=\{type\}/);
  assert.match(head, /property="og:locale"\s+content="es_CO"/);
  assert.match(head, /rel="canonical"/);
});

// Los datos para buscadores (JSON-LD) van en una etiqueta <script>, pero el navegador no los
// ejecuta y la CSP no los bloquea. Todo lo demás sigue prohibido.
const isData = (attrs) => /(?:^|\s)type="application\/ld\+json"/.test(attrs);

test('ningún .astro tiene un script inline con cuerpo: solo el script externo de navegación', async () => {
  const files = (await walk('src')).filter((path) => path.endsWith('.astro'));
  const inline = [];

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    for (const match of source.matchAll(pattern)) {
      const [, attrs, body] = match;
      if (/\bis:inline\b/.test(attrs) && !isData(attrs)) inline.push({ file, attrs, body: body.trim() });
    }
  }

  assert.equal(inline.length, 1, `scripts is:inline encontrados: ${inline.map((item) => item.file).join(', ')}`);
  assert.match(inline[0].attrs, /src=\{navigation\}/);
  assert.equal(inline[0].body, '');
});

test('dist/client/**/*.html no tiene un <script> sin src con cuerpo', async () => {
  // Sin build no hay HTML que revisar: el test pasa sin dist (npm run test no lo rompe).
  const distDir = resolve('dist/client');
  let dirStat;
  try {
    dirStat = await stat(distDir);
  } catch {
    return;
  }
  if (!dirStat.isDirectory()) return;

  const htmlFiles = (await walk(distDir)).filter((path) => path.endsWith('.html'));
  assert.ok(htmlFiles.length > 0, 'dist/client no tiene HTML');
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const file of htmlFiles) {
    const content = await read(file);
    for (const match of content.matchAll(pattern)) {
      const attrs = match[1] ?? '';
      if (/\bsrc=/.test(attrs) || isData(attrs)) continue;
      assert.ok(match[2].trim() === '', `script sin src con cuerpo en ${file}`);
    }
  }
});

test('navigation.js es un script clásico que registra pagereveal', async () => {
  const script = await read('src/scripts/navigation.js');

  assert.match(script, /addEventListener\('pagereveal'/);
  assert.match(script, /transition\.types\.add\('back'\)/);
  assert.doesNotMatch(script, /^\s*(import|export)\b/m);
});

test('/privacidad/ existe en español, usa Page y prose, y dice la verdad del código', async () => {
  const page = await read('src/pages/privacidad.astro');

  assert.match(page, /<Page\b[^>]*title="Privacidad"/);
  assert.match(page, /import '\.\.\/styles\/prose\.css'/);
  assert.match(page, /class="prose"/);
  assert.match(page, /<time datetime="2026-12-26">/);
  assert.match(page, /<html lang="es">|<Page/);

  const required = [
    'Luis Rodríguez',
    'https://github.com/NeoBmo',
    'Colombia',
    'Lector-XXXXXX',
    'IP_HASH_SALT',
    'SHA-256',
    'localStorage',
    'onebemore:token:v1',
    'author_deleted',
    'Turnstile',
    'challenges.cloudflare.com',
    'Cloudflare',
    'Supabase',
    'sa-east-1',
    'Comentario retirado.',
    'Ley 1581 de 2012',
    'Decreto 1377 de 2013',
    'Superintendencia de Industria y Comercio',
    'cookies',
    '5 comentarios',
    '60 votos',
    '10 minutos',
    'https://www.cloudflare.com/privacypolicy/',
    'comment_votes',
    'voter_hash',
    'ip_hash',
    'remoteip',
    'No se guarda nada más en tu navegador',
    'Se elige una vez',
    'reintentar el hilo',
  ];
  for (const text of required) {
    assert.ok(page.includes(text), `falta en /privacidad/: ${text}`);
  }
});

test('Privacidad se enlaza en el pie de la portada y a la vista en los comentarios', async () => {
  const footer = await read('src/components/SiteFooter.astro');
  const page = await read('src/layouts/Page.astro');
  const home = await read('src/pages/index.astro');
  // Fuera del formulario, que se oculta en parte: votar y responder también entregan datos.
  const comments = (await read('src/components/Comments.astro')).replace(/<form[\s\S]*?<\/form>/, '');

  assert.match(footer, /href="\/privacidad\/"/);
  assert.match(footer, />Privacidad</);
  assert.match(comments, /href="\/privacidad\/"/);
  assert.match(home, /<Page[^>]*\sfooter>/);
  assert.match(page, /footer = false/);
  assert.match(page, /\{footer && <SiteFooter \/>\}/);
});

test('el favicon es solo el trazo, sin fondo, y cambia de color con el tema', async () => {
  const icon = await read('public/favicon.svg');
  assert.doesNotMatch(icon, /<rect/);
  assert.match(icon, /stroke:\s*#b0306f/);
  assert.match(icon, /prefers-color-scheme:\s*dark[^}]*#f472b6/);
});
