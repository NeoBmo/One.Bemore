import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ANNOTATION_LIMIT, MAX_DELAY, revealDelay, startsHidden } from '../src/lib/reveal.ts';
import { initReveal } from '../src/scripts/reveal.ts';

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

// Dobles mínimos del navegador: una pieza visible, otra bajo la pantalla y diez anotaciones.
const runReveal = (reduced) => {
  const piece = (top) => {
    const classes = new Set();
    return {
      classes,
      style: { setProperty() {} },
      classList: { add: (name) => classes.add(name), contains: (name) => classes.has(name) },
      getBoundingClientRect: () => ({ top }),
    };
  };
  const visible = piece(100);
  const below = piece(2000);
  const annotations = Array.from({ length: 10 }, () => piece(2000));
  const footer = piece(3000);
  const observers = [];
  class Observer {
    constructor(callback, options) {
      Object.assign(this, { callback, options, targets: new Set() });
      observers.push(this);
    }
    observe(target) {
      this.targets.add(target);
    }
    unobserve(target) {
      this.targets.delete(target);
    }
    disconnect() {
      this.targets.clear();
    }
  }
  const watcher = (target) => observers.find(({ targets }) => targets.has(target));
  const enter = (target) => watcher(target)?.callback([{ isIntersecting: true, target }]);
  const saved = { ...globalThis };
  Object.assign(globalThis, {
    window: { IntersectionObserver: Observer, innerHeight: 800 },
    IntersectionObserver: Observer,
    matchMedia: () => ({ matches: reduced }),
    document: {
      querySelectorAll: (selector) => (selector.includes('.card') ? [visible, below] : annotations),
      querySelector: () => footer,
    },
  });
  try {
    initReveal();
    const prepared = [below, ...annotations].filter(watcher).length;
    const line = watcher(annotations[0])?.options.rootMargin;
    enter(below);
    enter(annotations[0]);
    const drawn = () => annotations.filter((item) => item.classes.has('is-visible')).length;
    const beforeEnd = drawn();
    enter(footer);
    return { visible, below, annotations, prepared, line, beforeEnd, atEnd: drawn(), stillWatched: Boolean(watcher(below)) };
  } finally {
    for (const key of ['window', 'IntersectionObserver', 'matchMedia', 'document']) {
      if (key in saved) globalThis[key] = saved[key];
      else delete globalThis[key];
    }
  }
};

test('prepara solo lo que está bajo la pantalla y lo muestra una vez al entrar', () => {
  const { visible, below, annotations, prepared, stillWatched } = runReveal(false);
  assert.deepEqual([...visible.classes], []);
  assert.deepEqual([...below.classes], ['will-reveal', 'is-visible']);
  assert.equal(annotations.filter((item) => item.classes.has('will-draw')).length, ANNOTATION_LIMIT);
  assert.equal(prepared, 1 + ANNOTATION_LIMIT);
  assert.equal(stillWatched, false);
});

test('los trazos esperan a la altura de lectura, no al borde de abajo', () => {
  const bottom = Number(runReveal(false).line.split(' ')[2].replace('%', ''));
  assert.ok(bottom <= -40 && bottom >= -55, `línea de lectura en ${bottom} %`);
});

test('al llegar al final se dibujan los trazos que ya no pueden subir hasta la mitad', () => {
  const { beforeEnd, atEnd } = runReveal(false);
  assert.equal(beforeEnd, 1);
  assert.equal(atEnd, ANNOTATION_LIMIT);
});

test('el artículo entra entero: ni el título viaja aparte ni los subtítulos aparecen después', async () => {
  const read = (file) => readFile(file, 'utf8');
  assert.doesNotMatch(await read('src/layouts/Post.astro'), /view-transition-name/);
  assert.doesNotMatch(await read('src/scripts/navigation.js'), /viewTransitionName/);
  assert.doesNotMatch(await read('src/scripts/reveal.ts'), /\.prose > (h2|blockquote)/);
});

test('con movimiento reducido no prepara ni observa nada', () => {
  const { visible, below, annotations, prepared } = runReveal(true);
  assert.equal(prepared, 0);
  for (const item of [visible, below, ...annotations]) assert.equal(item.classes.has('will-reveal') || item.classes.has('will-draw'), false);
});

test('toda la tarjeta es pulsable: su título no lleva giro, que encerraría el ::after del enlace', async () => {
  for (const [file, title] of [['NoteCard', 'note__title'], ['PostRow', 'card__title']]) {
    const source = await readFile(`src/components/${file}.astro`, 'utf8');
    assert.match(source, new RegExp(`\\.${title} a::after \\{[^}]*inset: 0;`));
    assert.match(source, new RegExp(`\\.${title} \\{[^}]*transform: none;`));
  }
});

test('al tocar un enlace, su trazo se voltea en su sitio y no salta a la izquierda', async () => {
  const sketch = await readFile('src/styles/sketch.css', 'utf8');
  assert.match(sketch, /\.ink-link\.is-going::after \{\s*transform-origin: center;/);
});
