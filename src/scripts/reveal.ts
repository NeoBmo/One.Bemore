import { ANNOTATION_LIMIT, revealDelay, startsHidden } from '../lib/reveal.ts';

// El texto de un artículo nunca espera: entra entero con la página.
const PIECES = '.card, .note, .taped, .prose p:has(> img:only-child)';
const ANNOTATIONS = '.prose :is(mark, del, [data-annotate], [data-doodle])';

export const initReveal = () => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const show = (elements: HTMLElement[]) =>
    elements.forEach((element, index) => {
      element.style.setProperty('--reveal-delay', `${revealDelay(index)}ms`);
      element.classList.add('is-visible');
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
