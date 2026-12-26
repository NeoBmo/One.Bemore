// Debe coincidir con --dot-period en tokens.css.
export const DOT_PERIOD = 28;

const SCROLL_SPEED = 0.12;

// La rejilla se repite cada periodo: al volver a 0 el salto no se percibe.
// Devuelve píxeles enteros para que los puntos no se vean borrosos al moverse.
export const dotOffset = (scrollY: number, reducedMotion: boolean): number => {
  if (reducedMotion) return 0;
  const travel = Math.round(Math.max(0, scrollY) * SCROLL_SPEED);
  return 0 - (travel % DOT_PERIOD);
};
