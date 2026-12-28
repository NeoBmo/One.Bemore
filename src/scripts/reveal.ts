import { ANNOTATION_LIMIT, DRAW_TIME, drawing, revealDelay, startsHidden } from '../lib/reveal.ts';

// El texto de un artículo nunca espera: entra entero con la página.
const PIECES = '.card, .note, .taped, .prose p:has(> img:only-child)';
const ANNOTATIONS = '.prose :is(mark, del, [data-annotate], [data-doodle])';

// Lo que mide el dibujo: el del pseudo-elemento que rodea al texto, el fondo de una línea o el icono.
const sizeOf = (element: HTMLElement): [number, number] => {
  const { content, width, height } = getComputedStyle(element, '::after');
  if (content !== 'none') return [parseFloat(width), parseFloat(height)];
  if (element.dataset.doodle) return [element.offsetWidth, element.offsetHeight];
  const lines = [...element.getClientRects()].reduce((total, line) => total + line.width, 0);
  return [lines, parseFloat(getComputedStyle(element).backgroundSize.split(' ')[1])];
};

// Mientras dura el gesto, la marca usa su dibujo en movimiento; después vuelve al quieto.
const draw = (element: HTMLElement, delay: number) => {
  for (const name of ['--ink-line', '--ink-close']) {
    const image = getComputedStyle(element).getPropertyValue(name);
    if (!image) continue;
    element.style.setProperty(name, drawing(image, delay, sizeOf(element)));
    setTimeout(() => element.style.removeProperty(name), delay + DRAW_TIME + 200);
  }
};

export const initReveal = () => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const show = (elements: HTMLElement[]) =>
    elements.forEach((element, index) => {
      element.style.setProperty('--reveal-delay', `${revealDelay(index)}ms`);
      element.classList.add('is-visible');
      if (element.classList.contains('will-draw')) draw(element, 150 + revealDelay(index));
    });

  const showAt = (rootMargin: string) => {
    const observer = new IntersectionObserver(
      (entries) => {
        const arrived = entries.filter((entry) => entry.isIntersecting).map(({ target }) => target as HTMLElement);
        arrived.forEach((element) => observer.unobserve(element));
        show(arrived);
      },
      { rootMargin },
    );
    return observer;
  };

  const pieces = showAt('0px 0px -8% 0px');

  for (const piece of document.querySelectorAll<HTMLElement>(PIECES)) {
    if (!startsHidden(piece.getBoundingClientRect().top, window.innerHeight)) continue;
    piece.classList.add('will-reveal');
    pieces.observe(piece);
  }

  // El trazo se dibuja donde están los ojos, hacia la mitad de la pantalla: más abajo distrae.
  const readingLine = showAt('0px 0px -45% 0px');
  const annotations = [...document.querySelectorAll<HTMLElement>(ANNOTATIONS)].slice(0, ANNOTATION_LIMIT);
  for (const annotation of annotations) {
    annotation.classList.add('will-draw');
    readingLine.observe(annotation);
  }

  // Los últimos no pueden subir hasta la mitad: se dibujan cuando el final del texto ya se ve.
  const footer = document.querySelector<HTMLElement>('.post__footer, .about__drawing');
  if (!footer || !annotations.length) return;
  const end = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      end.disconnect();
      readingLine.disconnect();
      show(annotations.filter((annotation) => !annotation.classList.contains('is-visible')));
    },
    { threshold: 0.9 },
  );
  end.observe(footer);
};
