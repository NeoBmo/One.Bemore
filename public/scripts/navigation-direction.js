// Dirección del viaje entre páginas. Al volver en el historial (o al ir a una página de
// menor profundidad, como del artículo al archivo) se marca «back» y la hoja entra por la izquierda.
window.addEventListener('pagereveal', (event) => {
  const transition = event.viewTransition;
  // La API de navegación es reciente: sin ella, o sin tipos de transición
  // (Chrome 123-124), la hoja entra siempre por la derecha y no hay error.
  const navigation = /** @type {any} */ (window).navigation;
  const activation = navigation && navigation.activation;
  if (!transition || !transition.types || !activation || !activation.from) return;
  const depth = (url) => new URL(url).pathname.split('/').filter(Boolean).length;
  const traversedBack =
    activation.navigationType === 'traverse' && activation.entry.index < activation.from.index;
  const wentUp = depth(activation.entry.url) < depth(activation.from.url);
  if (traversedBack || wentUp) transition.types.add('back');
});
