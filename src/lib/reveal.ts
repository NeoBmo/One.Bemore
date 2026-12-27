// Tope de trazos que se dibujan solos en una página; los demás se ven ya terminados.
export const ANNOTATION_LIMIT = 8;

const STEP = 70;
export const MAX_DELAY = 280;

// Las piezas que entran juntas aparecen una tras otra, sin hacer esperar a la última.
export const revealDelay = (index: number): number => Math.min(index * STEP, MAX_DELAY);

// Lo que ya se ve al cargar no se esconde: evitaría leer y retrasaría la primera pintura.
export const startsHidden = (top: number, viewportHeight: number): boolean => top > viewportHeight;
