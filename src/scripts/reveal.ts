import { ANNOTATION_LIMIT, revealDelay, startsHidden } from '../lib/reveal.ts';

const PIECES = '.card, .note, .prose > h2, .prose > blockquote, .taped, .prose p:has(> img:only-child)';
const ANNOTATIONS = '.prose :is(mark, del, [data-annotate])';

export const initReveal = () => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }, index) => {
          const element = target as HTMLElement;
          element.style.setProperty('--reveal-delay', `${revealDelay(index)}ms`);
          element.classList.add('is-visible');
          observer.unobserve(element);
        });
    },
    { rootMargin: '0px 0px -8% 0px' },
  );

  for (const piece of document.querySelectorAll<HTMLElement>(PIECES)) {
    if (!startsHidden(piece.getBoundingClientRect().top, window.innerHeight)) continue;
    piece.classList.add('will-reveal');
    observer.observe(piece);
  }

  [...document.querySelectorAll<HTMLElement>(ANNOTATIONS)].slice(0, ANNOTATION_LIMIT).forEach((annotation) => {
    annotation.classList.add('will-draw');
    observer.observe(annotation);
  });
};
