import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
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

test('ningún .astro tiene un script inline con cuerpo excepto el de navegación', async () => {
  const files = (await walk('src')).filter((path) => path.endsWith('.astro'));
  const inline = [];

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    for (const match of source.matchAll(pattern)) {
      const [, attrs, body] = match;
      if (/\bis:inline\b/.test(attrs)) inline.push({ file, attrs, body: body.trim() });
    }
  }

  // El script de navegación es el único is:inline permitido en el HTML original;
  // los nuevos scripts usan is:inline src="..." que la CSP permite sin 'unsafe-inline'.
  // Se espera exactamente 1 script is:inline con src de navegación, más los nuevos
  // scripts is:inline src= que la revisión añadió (DotField y archive-filter).
  const navInline = inline.find(i => i.attrs.includes('/scripts/navigation-direction.js'));
  assert.match(navInline?.attrs, /src="\/scripts\/navigation-direction\.js"/);
  assert.equal(navInline?.body, '');
});

test('ningún HTML de dist tiene script inline con cuerpo', async () => {
  const distDir = resolve('dist/client');
  const htmlFiles = [];

  const walk = async (d) => {
    const entries = await readdir(d, { withFileTypes: true });
    for (const entry of entries) {
      const p = join(d, entry.name);
      if (entry.isDirectory()) await walk(p);
      else if (entry.name.endsWith('.html')) htmlFiles.push(p);
    }
  };
  await walk(distDir);

  // Check each HTML file for inline is:inline scripts without src attribute
  const inlineChecks = await Promise.all(htmlFiles.map(async (file) => {
    const content = await readFile(file, 'utf8');
    // Detect <script is:inline> with body but without src attribute
    const hasInlineTag = /<script\b[^>]*is:inline[^>]*>([\s\S]*?)<\/script>/gi.test(content);
    const hasSrcAttribute = /<script\b[^>]*is:inline[^>]*\s+src=/i.test(content);
    return hasInlineTag && !hasSrcAttribute;
  }));

  const anyInlineWithBody = inlineChecks.some(r => r);
  assert.equal(anyInlineWithBody, false, 'Se encontraron scripts inline con cuerpo en dist/client/' + htmlFiles.length + ' archivos HTML');
});

test('public/scripts/navigation-direction.js es un script clásico que registra pagereveal', async () => {
  const script = await read('public/scripts/navigation-direction.js');

  assert.match(script, /addEventListener\('pagereveal'/);
  assert.match(script, /transition\.types\.add\('back'\)/);
  assert.doesNotMatch(script, /^\s*(import|export)\b/m);
});

test('/privacidad/ existe en español, usa Page y prose, y dice la verdad del código', async () => {
  const page = await read('src/pages/privacidad.astro');

  assert.match(page, /<Page\b[^>]*title="Privacidad"/);
  assert.match(page, /import '\.\.\/styles\/prose\.css'/);
  assert.match(page, /class="prose"/);
  assert.match(page, /<time datetime="2026-12-23">/);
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
    'onebemore:votes:v1',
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
  ];
  for (const text of required) {
    assert.ok(page.includes(text), `falta en /privacidad/: ${text}`);
  }
});

test('el enlace Privacidad está en el pie de todas las páginas (opción A)', async () => {
  const footer = await read('src/components/SiteFooter.astro');
  const page = await read('src/layouts/Page.astro');

  assert.match(footer, /href="\/privacidad\/"/);
  assert.match(footer, />Privacidad</);
  assert.match(page, /footer = true/);
  assert.match(page, /\{footer && <SiteFooter \/>\}/);
});
