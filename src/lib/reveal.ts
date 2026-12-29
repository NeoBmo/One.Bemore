// Tope de trazos que se dibujan solos en una página; los demás se ven ya terminados.
export const ANNOTATION_LIMIT = 8;

const STEP = 70;
export const MAX_DELAY = 280;

// Las piezas que entran juntas aparecen una tras otra, sin hacer esperar a la última.
export const revealDelay = (index: number): number => Math.min(index * STEP, MAX_DELAY);

// Lo que ya se ve al cargar no se esconde: evitaría leer y retrasaría la primera pintura.
export const startsHidden = (top: number, viewportHeight: number): boolean => top > viewportHeight;

export const DRAW_TIME = 700;

// Convierte la imagen quieta de un trazo (ink.ts) en la misma imagen dibujándose. No la estira: la
// tinta recorre la línea; una mancha llena, como el resaltador, se descubre de lado a lado.
// Va a 18 fotogramas, como hecha a mano. Al terminar no queda nada puesto: se ve el trazo normal.
// `size` es lo que mide en pantalla: el grosor no escala, y por eso la línea se cuenta en ese tamaño.
export const drawing = (image: string, delay: number, size: [number, number]): string => {
  const box = image.match(/viewBox='\S+ \S+ (\S+) (\S+)'/)!.slice(1).map(Number);
  const length = Math.max(size[0] / box[0], size[1] / box[1]).toFixed(2);
  const [from, to] = image.includes("fill='none'")
    ? [`stroke-dasharray:${length} 99;stroke-dashoffset:${length}`, `stroke-dasharray:${length} 99;stroke-dashoffset:0`]
    : ['clip-path:inset(0 100%25 0 0)', 'clip-path:inset(0)'];
  const motion = `path{animation:d ${DRAW_TIME}ms steps(18) ${delay}ms backwards}@keyframes d{from{${from}}to{${to}}}`;
  return image.replace('%3Cpath', `%3Cstyle%3E${motion}%3C/style%3E%3Cpath pathLength='1'`);
};
