import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DOT_PERIOD, dotOffset } from '../src/lib/paper-field.ts';

test('los puntos avanzan a 0.12 de la velocidad del scroll', () => {
  assert.equal(dotOffset(100, false), -12);
});

test('el desplazamiento nunca supera un periodo de la rejilla', () => {
  for (const scrollY of [0, 233, 234, 5000, 123456]) {
    const offset = dotOffset(scrollY, false);
    assert.ok(offset <= 0 && offset > -DOT_PERIOD, `scrollY ${scrollY}: ${offset}`);
  }
});

test('un scroll negativo por rebote en móvil no mueve los puntos', () => {
  assert.equal(dotOffset(-40, false), 0);
});

test('con movimiento reducido los puntos quedan quietos', () => {
  assert.equal(dotOffset(5000, true), 0);
});

test('el periodo coincide con el token de CSS', async () => {
  const tokens = await readFile('src/styles/tokens.css', 'utf8');
  assert.ok(tokens.includes(`--dot-period: ${DOT_PERIOD}px;`));
});

test('el papel es decorativo, sin luces y sin filtros vivos', async () => {
  const paper = await readFile('src/components/PaperField.astro', 'utf8');
  assert.match(paper, /class="paper-field" aria-hidden="true"/);
  assert.match(paper, /pointer-events: none/);
  assert.doesNotMatch(paper, /pointermove|touchmove|filter:|<filter/);
});
