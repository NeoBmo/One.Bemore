// Reparte los trazos de ink.ts por un artículo ya convertido a HTML. Devuelve el mismo HTML con
// cada marca numerada y el CSS con el dibujo que le tocó a cada número.
import { DOODLES, MARKS, seeded, toImage, type DoodleKind, type MarkKind } from './ink.ts';

// Un fondo SVG no puede leer variables de CSS: repite dos colores de tokens.css (lo vigila un test).
const INK = { light: '#b0306f', dark: '#f472b6' };
const HIGHLIGHT = { light: '#f8c9dc', dark: '#8f2f67' };

// Estas van detrás del texto como fondo y lo siguen de una línea a otra; las demás son máscaras.
const BEHIND_TEXT: readonly string[] = ['strike', 'underline', 'highlight'];

// Las etiquetas que Markdown ya sabe escribir no necesitan atributo.
const BY_TAG: Record<string, MarkKind> = { del: 'strike', mark: 'highlight' };

// Toda etiqueta que se abre, con sus atributos en cualquier orden.
const TAG = /<(\w+)((?:\s(?:"[^"]*"|'[^']*'|[^>"'])*)?)>/g;
const ASKED = /\sdata-(annotate|doodle)=["']([^"']*)["']/;

const pick = <T extends string>(name: string, options: Record<T, unknown>): T => {
  if (Object.hasOwn(options, name)) return name as T;
  throw new Error(`No existe la marca «${name}». Hay: ${Object.keys(options).join(', ')}`);
};

export const inkArticle = (html: string, seed: string): { html: string; css: string } => {
  const random = seeded(seed);
  // Otra baraja para el sitio de cada dibujo: moverlos no cambia los trazos ya repartidos.
  const loose = seeded(`${seed}, donde caiga`);
  // Cuánto se aleja, cuánto baja (de 0 a 1) y cuánto se tuerce. Las medidas las pone sketch.css.
  const spot = () =>
    `--drift:${loose().toFixed(2)};--drop:${loose().toFixed(2)};--tilt:${(loose() * 28 - 14).toFixed(1)}deg`;
  const decks = new Map<string, number[]>();
  const rules: string[] = [];
  const darkRules: string[] = [];
  let count = 0;

  // Como una baraja: se reparte entera antes de volver a empezar, siempre en el mismo orden.
  const deal = (kind: string, size: number): number => {
    const deck = decks.get(kind) ?? Array.from({ length: size }, (_, i) => i).sort(() => random() - 0.5);
    const design = deck.shift()!;
    decks.set(kind, [...deck, design]);
    return design;
  };

  const inked = html.replace(TAG, (tag, name: string, attributes: string) => {
    const [, type, value] = attributes.match(ASKED) ?? [];
    if (!type && !Object.hasOwn(BY_TAG, name)) return tag;

    const id = ++count;
    const rule = (variables: string) => `[data-ink="${id}"]{${variables}}`;
    const number = (design: number) => `${tag.slice(0, -1)} data-ink="${id}" data-design="${design}"`;

    if (type === 'doodle') {
      const drawings = DOODLES[pick<DoodleKind>(value, DOODLES)];
      const design = deal(value, drawings.length);
      rules.push(rule(`--ink-line:${toImage(drawings[design], [48, 48], random, { stretch: false })};${spot()}`));
      return `${number(design)} aria-hidden="true">`;
    }

    const kind = type ? pick<MarkKind>(value, MARKS) : BY_TAG[name];
    const { box, drawings } = MARKS[kind];
    const design = deal(kind, drawings.length);
    const draw = (options = {}) => toImage(drawings[design], box as [number, number], random, options);

    if (BEHIND_TEXT.includes(kind)) {
      const color = kind === 'highlight' ? HIGHLIGHT : INK;
      const image = draw({ color: color.light });
      rules.push(rule(`--ink-line:${image}`));
      // El mismo trazo con otra tinta: al comprimir la página, la copia casi no pesa.
      const night = image.replaceAll(encodeURIComponent(color.light), encodeURIComponent(color.dark));
      darkRules.push(rule(`--ink-line:${night}`));
    } else {
      const pair = kind === 'bracket' || kind === 'paren' ? `;--ink-close:${draw({ mirror: true })}` : '';
      rules.push(rule(`--ink-line:${draw({ airy: kind === 'circle' })}${pair}`));
    }
    return `${number(design)}>`;
  });

  const dark = darkRules.length ? `@media(prefers-color-scheme:dark){${darkRules.join('')}}` : '';
  return { html: inked, css: rules.join('') + dark };
};
