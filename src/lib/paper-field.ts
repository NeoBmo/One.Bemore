// Debe coincidir con --paper-tile en tokens.css: múltiplo de los puntos y tamaño del grano.
export const PAPER_TILE = 224;

// El texto va por delante y el papel lo sigue más despacio: se nota, pero no marea.
const SCROLL_SPEED = 0.35;

// La hoja se repite cada mosaico: al volver a 0 el salto no se percibe. Se redondea al
// píxel físico (`ratio` = devicePixelRatio) para que los puntos no se vean borrosos.
export const paperOffset = (scrollY: number, ratio = 1): number => {
  const travel = Math.round(Math.max(0, scrollY) * SCROLL_SPEED * ratio) / ratio;
  return 0 - (travel % PAPER_TILE);
};
