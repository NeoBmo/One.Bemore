import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PAPER_TILE, paperOffset } from '../src/lib/paper-field.ts';

test('la hoja llega bajo las barras del navegador, sin descuadrar los puntos', async () => {
  const head = await readFile('src/components/BaseHead.astro', 'utf8');
  const paper = await readFile('src/components/PaperField.astro', 'utf8');
  assert.match(head, /viewport-fit=cover/);
  // Sobresale un mosaico entero por arriba y por abajo.
  assert.match(paper, /inset: calc\(-1 \* var\(--paper-tile\)\) 0;/);
});

test('el papel avanza a 0.35 de la velocidad del texto', () => {
  assert.equal(paperOffset(100), -35);
});

test('el desplazamiento nunca supera el mosaico, así el salto no se ve', () => {
  for (const scrollY of [0, 639, 640, 5000, 123456]) {
    const offset = paperOffset(scrollY);
    assert.ok(offset <= 0 && offset > -PAPER_TILE, `scrollY ${scrollY}: ${offset}`);
  }
});

test('se mueve en píxeles reales de la pantalla: fino en un teléfono y nunca borroso', () => {
  assert.equal(paperOffset(3, 3), -1);
  assert.ok(Math.abs(paperOffset(1, 3) + 1 / 3) < 1e-9);
  assert.equal(paperOffset(1, 1), 0);
});

test('un scroll negativo por rebote en móvil no mueve el papel', () => {
  assert.equal(paperOffset(-40), 0);
});

test('puntos y grano son una sola hoja: caben enteros en el mismo mosaico y se mueven juntos', async () => {
  const tokens = await readFile('src/styles/tokens.css', 'utf8');
  const period = Number(tokens.match(/--dot-period: (\d+)px;/)[1]);
  assert.ok(tokens.includes(`--paper-tile: ${PAPER_TILE}px;`));
  assert.ok(tokens.includes(`width='${PAPER_TILE}' height='${PAPER_TILE}'`), 'el grano no mide un mosaico');
  assert.equal(PAPER_TILE % period, 0, 'los puntos se cortarían al repetir el mosaico');
  const paper = await readFile('src/components/PaperField.astro', 'utf8');
  assert.equal(paper.match(/style\.transform/g).length, 1);
});

test('el papel es decorativo, sin luces y sin filtros vivos', async () => {
  const paper = await readFile('src/components/PaperField.astro', 'utf8');
  assert.match(paper, /class="paper-field" aria-hidden="true"/);
  assert.match(paper, /pointer-events: none/);
  assert.doesNotMatch(paper, /pointermove|touchmove|filter:|<filter/);
});
