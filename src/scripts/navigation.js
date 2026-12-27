// Viaje entre páginas. Script clásico (no módulo): debe estar listo antes del primer
// fotograma de la página nueva. Tres trabajos, y sin esta API el enlace funciona igual:
//   1. La hoja entra por la derecha al avanzar y por la izquierda al volver.
//   2. El título tocado en una lista viaja hasta el artículo, y de vuelta.
//   3. Lo que se toca sigue moviéndose hasta que llega la página: con mala señal, se nota.
(() => {
  const TITLE = 'post-title';
  let marked = null;

  const markTitle = (url) => {
    if (marked) marked.style.viewTransitionName = '';
    const { pathname } = new URL(url);
    const link = document.querySelector(`[data-post-title] a[href="${CSS.escape(pathname)}"]`);
    marked = link && link.closest('[data-post-title]');
    if (marked) marked.style.viewTransitionName = TITLE;
  };

  const depth = (url) => new URL(url).pathname.split('/').filter(Boolean).length;

  window.addEventListener('pageswap', (event) => {
    if (event.viewTransition && event.activation) markTitle(event.activation.entry.url);
  });

  window.addEventListener('pagereveal', (event) => {
    const transition = event.viewTransition;
    const activation = window.navigation && window.navigation.activation;
    if (!transition || !activation || !activation.from) return;

    markTitle(activation.from.url);
    const traversedBack =
      activation.navigationType === 'traverse' && activation.entry.index < activation.from.index;
    const wentUp = depth(activation.entry.url) < depth(activation.from.url);
    // Chrome 123-124 no tiene tipos: la hoja entra siempre por la derecha, sin error.
    if (transition.types && (traversedBack || wentUp)) transition.types.add('back');
  });

  let going = null;
  const settle = () => {
    if (going) going.classList.remove('is-going');
    going = null;
  };

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (link.target || link.origin !== location.origin || link.pathname === location.pathname) return;
    settle();
    going = link.closest('.sketch') || link;
    going.classList.add('is-going');
  });

  // Al volver, el navegador puede devolver la página tal como quedó.
  window.addEventListener('pageshow', settle);
  // Safari solo aplica :active si alguien escucha el toque.
  document.addEventListener('touchstart', () => {}, { passive: true });
})();
