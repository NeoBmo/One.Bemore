import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DOODLES, MARKS } from '../src/lib/ink.ts';
import { inkArticle } from '../src/lib/ink-article.ts';

const designs = (html) => [...html.matchAll(/data-design="(\d+)"/g)].map((match) => match[1]);

test('cada marca y cada dibujo tienen al menos 5 versiones', () => {
  for (const [name, { drawings }] of Object.entries(MARKS)) assert.ok(drawings.length >= 5, name);
  for (const [name, drawings] of Object.entries(DOODLES)) assert.ok(drawings.length >= 5, name);
});

test('un diseño no se repite hasta gastar los demás', () => {
  const { html } = inkArticle('<del>no</del> '.repeat(MARKS.strike.drawings.length), 'articulo');
  assert.equal(new Set(designs(html)).size, MARKS.strike.drawings.length);
});

test('dos tachones del mismo diseño no salen iguales: cambia el pulso', () => {
  const total = MARKS.strike.drawings.length + 1;
  const { html, css } = inkArticle('<del>no</del> '.repeat(total), 'articulo');
  const list = designs(html);
  assert.equal(list[0], list.at(-1));
  const images = [...css.matchAll(/data-ink="\d+"\]\{--ink-line:(url\("[^"]+"\))/g)].map((match) => match[1]);
  assert.equal(new Set(images.slice(0, total)).size, total);
});

test('el mismo artículo sale igual en cada build, y otro artículo sale distinto', () => {
  const html = '<mark>a</mark><del>b</del><em data-annotate="underline">c</em>';
  assert.deepEqual(inkArticle(html, 'uno'), inkArticle(html, 'uno'));
  assert.notEqual(inkArticle(html, 'uno').css, inkArticle(html, 'dos').css);
});

test('no toca el texto ni el código, y lo decorativo no se anuncia', () => {
  const html = '<p>Hola <del>mundo</del> <i data-doodle="stairs"></i></p><pre><code>&lt;del&gt;x&lt;/del&gt;</code></pre>';
  const inked = inkArticle(html, 'uno').html;
  assert.equal(inked.replace(/<[^>]+>/g, ''), html.replace(/<[^>]+>/g, ''));
  assert.match(inked, /<i data-doodle="stairs"[^>]*aria-hidden="true"/);
  assert.equal(designs(inked).length, 2);
});

test('una marca que no existe detiene el build y dice cuáles hay', () => {
  assert.throws(() => inkArticle('<i data-doodle="unicornio"></i>', 'uno'), /unicornio.*stairs/);
  assert.throws(() => inkArticle('<em data-annotate="brillo">x</em>', 'uno'), /brillo.*underline/);
});

test('la marca se reconoce con otros atributos delante o detrás, y con comillas simples', () => {
  for (const tag of [
    '<em class="x" data-annotate="circle">',
    "<em data-annotate='circle' title=\"a > b\">",
    '<del title="antes">',
    '<mark class="x">',
    '<i class="x" data-doodle="eye">',
  ]) {
    const { html, css } = inkArticle(`${tag}x</em>`, 'uno');
    assert.ok(html.startsWith(tag.slice(0, -1)), tag);
    assert.match(html, /data-ink="1"/, tag);
    assert.match(css, /--ink-line:url/, tag);
  }
  assert.throws(() => inkArticle('<em title="t" data-annotate="nope" class="x">x</em>', 'uno'), /nope/);
});

test('el tema oscuro usa el mismo trazo con otra tinta', () => {
  const { css } = inkArticle('<del>b</del>', 'uno');
  const paths = [...css.matchAll(/ d='([^']+)'/g)].map((match) => match[1]);
  assert.equal(paths.length, 2);
  assert.equal(paths[0], paths[1]);
});

test('por mucho que tiemble el pulso, el círculo cabe en su lienzo y no sale cortado', () => {
  for (const seed of ['uno', 'dos', 'tres', 'sobre-mi', 'atomic-habits']) {
    const { css } = inkArticle('<strong data-annotate="circle">x</strong>'.repeat(10), seed);
    for (const [, box, path] of css.matchAll(/viewBox='([^']+)'.*? d='([^']+)'/g)) {
      const [left, top, width, height] = box.split(' ').map(Number);
      for (const [, x, y] of path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) {
        assert.ok(+x >= left && +x <= left + width, `${seed}: x ${x} fuera de ${box}`);
        assert.ok(+y >= top && +y <= top + height, `${seed}: y ${y} fuera de ${box}`);
      }
    }
  }
});

test('lo que va detrás del texto lo cubre entero: su lienzo no lleva aire', () => {
  const { css } = inkArticle('<del>a</del><mark>b</mark><em data-annotate="underline">c</em>', 'uno');
  const boxes = [...css.matchAll(/viewBox='([^']+)'/g)].map((match) => match[1]);
  assert.ok(boxes.length >= 3 && boxes.every((box) => box.startsWith('0 0 ')), boxes.join(' | '));
});

test('sin marcas no añade estilos', () => {
  assert.deepEqual(inkArticle('<p>Hola</p>', 'uno'), { html: '<p>Hola</p>', css: '' });
});

test('los colores de la tinta son los del tema', async () => {
  const tokens = await readFile('src/styles/tokens.css', 'utf8');
  const [light, dark] = tokens.split('prefers-color-scheme: dark');
  const { css } = inkArticle('<mark>a</mark><del>b</del>', 'uno');
  for (const [theme, name] of [[light, '--color-accent-text'], [light, '--color-highlight'], [dark, '--color-accent-text'], [dark, '--color-highlight']]) {
    const color = theme.match(new RegExp(`${name}: (#[0-9a-f]{6})`))[1];
    assert.ok(css.includes(encodeURIComponent(color)), `${name} ${color}`);
  }
});

test('cada dibujo cae en un sitio distinto, y siempre en el mismo', () => {
  const html = '<p><i data-doodle="eye"></i>Uno</p>'.repeat(4);
  const { css } = inkArticle(html, 'uno');
  const places = css.match(/--drift:[\d.]+;--drop:[\d.]+;--tilt:-?[\d.]+deg/g) ?? [];
  assert.equal(new Set(places).size, 4);
  assert.equal(inkArticle(html, 'uno').css, css);
});
