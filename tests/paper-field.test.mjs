import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const paper = await readFile('src/components/PaperField.astro', 'utf8');
const tokens = await readFile('src/styles/tokens.css', 'utf8');
const TILE = Number(tokens.match(/--paper-tile: (\d+)px;/)[1]);

test('la hoja llega bajo las barras del navegador, sin descuadrar los puntos', async () => {
  const head = await readFile('src/components/BaseHead.astro', 'utf8');
  assert.match(head, /viewport-fit=cover/);
  // Sobresale un mosaico entero por arriba y por abajo.
  assert.match(paper, /inset: calc\(-1 \* var\(--paper-tile\)\) 0;/);
});

test('el papel avanza a 0.35 de la velocidad del texto y cada vuelta es un mosaico entero', () => {
  const turns = Number(paper.match(/animation: follow linear (\d+);/)[1]);
  const scroll = Number(paper.match(/animation-range: 0px (\d+)px;/)[1]);
  assert.equal((TILE * turns) / scroll, 0.35);
  assert.match(paper, /translateY\(calc\(-1 \* var\(--paper-tile\)\)\)/);
});

test('lo mueve el navegador, sin JavaScript, y se queda quieto si se pide menos movimiento', () => {
  assert.doesNotMatch(paper, /<script/);
  assert.match(paper, /prefers-reduced-motion: no-preference\) \{\s*@supports \(animation-timeline: scroll\(\)\)/);
});

test('con un píxel por punto avanza de píxel en píxel, para no verse borroso', () => {
  assert.equal(Number(paper.match(/steps\((\d+)\)/)[1]), TILE);
});

test('puntos y grano son una sola hoja: caben enteros en el mismo mosaico', () => {
  const period = Number(tokens.match(/--dot-period: (\d+)px;/)[1]);
  assert.ok(tokens.includes(`width='${TILE}' height='${TILE}'`), 'el grano no mide un mosaico');
  assert.equal(TILE % period, 0, 'los puntos se cortarían al repetir el mosaico');
});

test('el papel es decorativo, sin luces y sin filtros vivos', () => {
  assert.match(paper, /class="paper-field" aria-hidden="true"/);
  assert.match(paper, /pointer-events: none/);
  assert.doesNotMatch(paper, /pointermove|touchmove|filter:|<filter/);
});
