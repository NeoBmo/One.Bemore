import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ANNOTATION_LIMIT, MAX_DELAY, revealDelay, startsHidden } from '../src/lib/reveal.ts';

test('el retardo escalona las piezas que entran juntas y tiene tope', () => {
  assert.equal(revealDelay(0), 0);
  assert.ok(revealDelay(1) > 0);
  assert.equal(revealDelay(500), MAX_DELAY);
});

test('solo se esconde lo que aún no se ve: lo visible al cargar no parpadea', () => {
  assert.equal(startsHidden(200, 800), false);
  assert.equal(startsHidden(900, 800), true);
});

test('el tope de anotaciones animadas por página es 8 (D5)', () => {
  assert.equal(ANNOTATION_LIMIT, 8);
});

test('sin JavaScript nada queda oculto: solo el script pone las clases de espera', async () => {
  const css = await readFile('src/styles/sketch.css', 'utf8');
  const script = await readFile('src/scripts/reveal.ts', 'utf8');
  for (const rule of css.matchAll(/([^{}]+)\{[^{}]*opacity: 0;/g)) assert.match(rule[1], /\.will-(reveal|draw)|\bfrom\s*$/);
  assert.match(script, /classList\.add\('will-reveal'\)/);
  assert.doesNotMatch(script, /innerHTML/);
});

test('con movimiento reducido el script no prepara ni anima nada', async () => {
  const script = await readFile('src/scripts/reveal.ts', 'utf8');
  assert.match(script, /prefers-reduced-motion: reduce/);
});
