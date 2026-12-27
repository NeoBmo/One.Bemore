import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import test from 'node:test';

const tokensCss = await readFile('src/styles/tokens.css', 'utf8');
const [lightCss, darkCss = ''] = tokensCss.split('@media (prefers-color-scheme: dark)');

const colors = (css) =>
  Object.fromEntries([...css.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, name, hex]) => [name, hex]));

const light = colors(lightCss);
const themes = { claro: light, oscuro: { ...light, ...colors(darkCss) } };

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const surfaces = ['color-paper', 'color-paper-raised', 'color-paper-well'];
const pairs = [
  // El texto puede caer encima de un punto del fondo: ese es su peor caso.
  ...['color-ink', 'color-muted', 'color-accent-text'].flatMap((text) =>
    [...surfaces, 'color-dot'].map((surface) => [text, surface, 4.5]),
  ),
  ['color-ink', 'color-highlight', 4.5],
  ['color-on-accent', 'color-accent', 4.5],
  ...surfaces.map((surface) => ['color-control', surface, 3]),
];

for (const [theme, palette] of Object.entries(themes)) {
  test(`tema ${theme}: los pares de color cumplen el contraste WCAG`, () => {
    for (const [front, back, minimum] of pairs) {
      assert.ok(palette[front] && palette[back], `falta ${front} o ${back}`);
      const ratio = contrast(palette[front], palette[back]);
      assert.ok(ratio >= minimum, `${front} sobre ${back}: ${ratio.toFixed(2)}:1, mínimo ${minimum}:1`);
    }
  });
}

test('el tema oscuro redefine todos los colores del claro', () => {
  const same = ['color-accent']; // el rosado de marca es el mismo en ambos
  assert.deepEqual(
    Object.keys(light).filter((name) => !same.includes(name)),
    Object.keys(colors(darkCss)),
  );
});

const styleSources = async () => {
  const files = (await readdir('src', { recursive: true })).filter((file) => /\.(css|astro)$/.test(file));
  return Promise.all(files.map(async (file) => [file, await readFile(`src/${file}`, 'utf8')]));
};

test('el rosado de marca solo rellena fondos: nunca texto, foco ni controles', async () => {
  for (const [file, source] of await styleSources()) {
    for (const line of source.split('\n').filter((text) => text.includes('var(--color-accent)'))) {
      assert.match(line.trim(), /^background:/, `${file}: ${line.trim()}`);
    }
  }
});

test('theme-color acompaña al papel de cada tema', async () => {
  const head = await readFile('src/components/BaseHead.astro', 'utf8');
  assert.ok(head.includes(`content="${themes.claro['color-paper']}" media="(prefers-color-scheme: light)"`));
  assert.ok(head.includes(`content="${themes.oscuro['color-paper']}" media="(prefers-color-scheme: dark)"`));
});

test('el tema es solo automático: sin selector ni persistencia', async () => {
  for (const [file, source] of await styleSources()) {
    assert.doesNotMatch(source, /data-theme|theme-init/, file);
  }
});

test('Shantell Sans variable es la única fuente', async () => {
  const config = await readFile('astro.config.mjs', 'utf8');
  assert.doesNotMatch(config, /iA Writer/);
  assert.deepEqual([...config.matchAll(/^\s+name: '([^']+)'/gm)].map(([, name]) => name), ['Shantell Sans']);
  assert.match(config, /weight: '300 800'/);
  const [, file] = config.match(/src: \['(.+\.woff2)'\]/);
  assert.ok((await stat(file)).size <= 115 * 1024, 'la fuente supera el presupuesto de 115 KiB');
  for (const [name, source] of await styleSources()) assert.doesNotMatch(source, /--font-hand/, name);
});
