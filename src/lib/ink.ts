// La mano que marca los artículos. Cada marca tiene varios diseños, escritos como puntos, y un
// pulso que los tuerce un poco: dos tachones del mismo diseño tampoco salen iguales.
// Todo ocurre al construir el sitio: el lector recibe solo los trazos que usa esa página.

// Un trazo es una letra y sus puntos «x,y»:
//   c = curva que pasa por los puntos · l = líneas rectas · f = figura rellena
type Drawing = string[];
type Random = () => number;

const zigzag = (from: number, to: number, step: number, top: number, bottom: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => `${from + i * step},${i % 2 ? top : bottom}`).join(' ');

// Rizos sueltos y bajos: debajo se tiene que poder leer la palabra.
const curls = Array.from({ length: 17 }, (_, i) => {
  const turn = (i / 3) * Math.PI * 2;
  return `${(9 + i * 11.4 + Math.cos(turn) * 9).toFixed(0)},${(12 + Math.sin(turn) * 5).toFixed(0)}`;
}).join(' ');

// Marcas del texto. El lienzo se estira hasta el tamaño de la palabra o del párrafo.
export const MARKS = {
  // Tachar: descartar una idea o cambiarla por otra mejor.
  strike: {
    box: [200, 24],
    drawings: [
      ['c 1,19 70,15 140,9 199,3'], // torcido
      ['c 2,9 90,12 198,7', 'c 6,16 100,13 193,18'], // doble
      [`l ${zigzag(2, 198, 14, 5, 19)}`], // garabato
      [`c ${curls}`], // rizos
      ['l 3,8 197,6 8,16 186,17'], // repasado sin levantar la mano
      ['c 3,3 90,11 197,22', 'c 5,21 110,13 195,2'], // equis
    ],
  },
  // Subrayar: la frase que sostiene el párrafo.
  underline: {
    box: [200, 12],
    drawings: [
      ['c 1,6 60,3 130,7 190,4 198,8'], // con gancho
      ['c 2,3 100,5 198,2', 'c 12,9 110,8 180,10'], // doble
      [`c ${zigzag(1, 199, 11, 3, 9)}`], // ondas
      ['l 2,4 196,3 14,8 170,9'], // ida y vuelta
      ['c 1,6 30,5 62,7', 'c 70,5 110,7 128,5', 'c 137,7 170,4 199,6'], // a tramos
    ],
  },
  // Resaltar: el nombre o el concepto que hay que recordar.
  highlight: {
    box: [400, 24],
    drawings: [
      ['f 3,5 120,2 270,4 398,1 395,8 399,14 394,22 260,21 130,23 2,21 6,14 1,9'], // una pasada
      ['f 2,2 210,4 397,2 394,13 200,14 5,12', 'f 9,11 190,10 391,12 399,23 210,21 3,22'], // dos pasadas
      ['f 12,1 398,4 388,23 0,20'], // inclinado
      ['f 1,6 90,3 180,5 300,2 384,3 399,9 380,12 397,18 300,22 120,20 4,23 14,15'], // punta seca
      ['f 4,8 200,5 399,7 396,23 200,21 1,24'], // bajo, casi un subrayado grueso
    ],
  },
  // Encerrar: una palabra que decide.
  circle: {
    box: [200, 80],
    drawings: [
      ['c 118,5 60,3 10,20 5,44 40,72 110,76 185,64 195,36 150,10 88,3'], // óvalo que se pasa
      ['c 60,8 8,30 20,64 110,77 192,56 184,18 100,4 30,14 6,44 50,74 140,75 196,44'], // dos vueltas
      ['l 6,9 192,4 196,70 3,75 9,2'], // recuadro torcido
      ['c 186,20 120,3 30,8 4,40 30,70 120,77 180,66 197,46'], // sin cerrar
      ['c 14,30 24,8 60,14 80,3 116,12 140,2 166,14 192,20 186,42 196,60 160,68 130,77 100,68 60,77 40,66 10,66 14,46 4,38 16,28'], // nube
    ],
  },
  // Abrazar un párrafo: una idea completa que va junta. Es el lado izquierdo; el derecho es su espejo.
  bracket: {
    box: [16, 200],
    drawings: [
      ['l 14,4 4,2 3,100 5,197 15,195'], // corchete
      ['c 14,2 3,50 2,110 6,170 15,198'], // arco largo
      ['c 14,2 7,12 9,60 8,88 2,100 8,112 7,150 8,188 15,198'], // llave
      ['l 15,8 1,10', 'l 5,1 3,199', 'l 0,192 14,190'], // corchete que se pasa en las esquinas
      ['c 4,3 6,60 3,120 5,197', 'c 9,10 8,90 11,140 9,188'], // dos rayas
    ],
  },
  // Paréntesis: algo dicho en voz baja.
  paren: {
    box: [14, 40],
    drawings: [
      ['c 12,1 4,12 3,27 11,39'],
      ['c 13,3 6,13 6,28 13,38', 'c 9,1 2,14 1,26 8,39'], // doble
      ['l 12,2 2,21 11,38'], // en pico
      ['l 12,3 4,2 3,37 12,38'], // cuadrado
      ['c 13,6 9,0 3,10 2,28 6,40 12,36'], // con ganchos
    ],
  },
} satisfies Record<string, { box: [number, number]; drawings: Drawing[] }>;

// Dibujos al margen, en un lienzo de 48 × 48. El azar elige la versión: todas deben decir lo mismo
// (nada de un corazón roto entre los que significan querer).
export const DOODLES = {
  // Avanzar, señalar.
  arrow: [
    ['c 4,38 14,16 42,14', 'l 32,5 43,14 34,24'],
    ['c 5,10 24,8 24,24 14,28 16,14 36,20 40,40', 'l 31,33 41,42 45,29'], // da una vuelta
    ['l 4,30 14,18 22,32 32,16 43,22', 'l 34,13 44,22 34,29'], // a tropezones
    ['c 24,44 20,26 25,5', 'l 14,17 25,4 36,16'],
    ['l 4,20 30,18 29,9 45,24 30,40 30,30 5,31 4,20'], // hueca
  ],
  // Progreso poco a poco.
  stairs: [
    ['l 3,44 4,35 14,35 14,26 24,26 25,17 34,17 35,7 45,7'],
    ['l 3,45 3,37 11,36 12,30 21,29 21,22 29,22 30,14 38,13 38,6', 'l 34,9 38,3 43,9'], // sube y sigue
    ['l 12,46 17,3', 'l 34,46 30,2', 'l 14,37 33,36', 'l 14,27 32,28', 'l 16,18 31,17', 'l 16,9 31,10'], // de mano
    ['l 2,44 13,44 13,33 24,34 24,23 35,22 35,12 46,12 45,45 2,44', 'l 38,18 42,18', 'l 27,29 31,30'], // de piedra
    ['l 5,40 15,40 15,31 25,31 25,22 35,22', 'c 38,22 38,14 38,12', 'c 38,12 33,9 38,4 43,8 38,12', 'l 32,17 44,16'], // alguien llega
  ],
  // Lo que crece despacio.
  sprout: [
    ['c 24,45 25,32 23,20', 'c 23,26 8,26 6,12 20,11 23,24', 'c 24,20 26,6 42,6 40,20 24,20'],
    ['c 22,45 24,30 24,24', 'c 24,25 12,20 14,8 26,12 24,25', 'c 24,31 38,30 42,20 32,17 24,30', 'c 10,45 24,43 38,46'],
    ['l 12,30 15,45 33,45 36,30 11,30', 'c 24,30 25,20 23,12', 'c 23,18 12,18 11,8 21,8 23,17', 'c 24,15 28,5 37,7 34,16 24,16'], // en maceta
    ['c 24,46 22,30 25,6', 'c 24,38 12,36 10,28 20,28 24,37', 'c 24,30 36,29 38,20 28,20 24,29', 'c 24,20 14,18 14,10 22,12 24,19'],
    ['c 4,36 24,28 44,37', 'c 24,31 24,24 28,18', 'c 28,18 36,20 38,10 28,8 28,18', 'l 14,41 15,42', 'l 28,42 29,43'], // recién salido
  ],
  // Una idea que conviene guardar.
  bulb: [
    ['c 18,34 17,27 10,22 12,8 26,4 38,10 38,22 31,28 30,35', 'l 18,38 31,37', 'l 20,43 29,43'],
    ['c 19,33 18,26 12,20 15,9 25,7 35,11 35,21 30,27 29,33 19,33', 'l 20,38 29,38', 'l 24,1 24,3', 'l 6,6 9,9', 'l 43,6 39,9', 'l 3,20 7,20', 'l 41,20 46,20'], // encendido
    ['c 17,35 18,27 9,20 13,6 28,3 39,13 36,24 30,29 31,35', 'l 20,24 23,18 25,23 28,17 30,23', 'l 17,39 32,38', 'l 21,44 28,43'],
    ['c 19,32 17,26 11,20 12,10 24,4 36,10 37,20 31,26 29,32', 'l 18,32 30,32 29,41 19,41 18,32', 'l 18,36 30,37'],
    ['c 19,34 20,26 13,19 15,8 26,4 36,9 37,19 30,26 29,34', 'l 18,35 31,34', 'l 20,40 30,39', 'c 22,14 24,10 28,10', 'l 41,6 45,2', 'l 42,14 47,14'], // con brillo
  ],
  // No olvidar.
  star: [
    ['l 24,4 30,18 45,19 33,28 38,43 24,34 11,43 15,28 3,19 18,18 25,3'],
    ['l 10,44 24,4 38,43 4,18 45,17 11,45'], // de un solo trazo
    ['l 24,5 24,43', 'l 5,24 43,23', 'l 11,11 37,37', 'l 37,10 10,38'], // asterisco
    ['c 24,3 26,20 45,24 27,27 24,45 21,27 3,24 21,20 24,3'], // destello
    ['l 20,10 25,22 39,22 28,30 33,43 20,36 8,44 12,30 2,23 15,21 20,9', 'l 38,3 40,8 45,9 41,12 42,17 38,14 34,17 35,11 31,8 37,8 38,3'], // y su cría
  ],
  // Cuidado aquí.
  bang: [
    ['l 24,4 23,31', 'l 23,40 24,42'],
    ['l 16,5 18,31', 'l 32,4 30,30', 'l 18,40 18,42', 'l 29,39 30,41'],
    ['l 18,4 31,5 26,31 22,31 18,4', 'c 24,37 20,40 24,44 28,40 24,37'], // hueco
    ['l 24,4 45,42 3,43 25,3', 'l 24,17 24,30', 'l 24,36 25,37'], // señal
    ['l 10,8 14,31', 'l 24,3 24,32', 'l 38,7 33,31', 'l 15,40 16,41', 'l 24,40 24,42', 'l 32,39 32,41'],
  ],
  // El tiempo, los descansos.
  clock: [
    ['c 24,5 8,10 5,26 16,42 32,42 44,28 38,10 22,5', 'l 24,13 24,25 33,29'],
    ['c 24,10 10,13 8,28 18,43 34,41 42,27 36,13 24,10', 'l 25,17 24,27 17,31', 'l 20,4 29,4', 'l 24,4 24,10', 'l 38,8 42,12'], // cronómetro
    ['l 10,4 38,5', 'l 11,44 38,43', 'c 13,5 14,16 24,24 35,33 35,43', 'c 35,5 34,16 24,24 13,33 13,43', 'l 19,41 24,34 30,41'], // de arena
    ['c 24,13 6,13 5,30 14,44 34,44 43,30 40,14 24,13', 'l 24,13 17,7', 'l 24,13 25,4', 'l 24,13 33,7', 'c 14,24 11,30 14,35'], // pomodoro
    ['c 24,9 9,12 8,27 18,42 33,41 41,26 35,12 24,9', 'l 24,16 24,26 31,22', 'c 6,14 4,6 12,5', 'c 36,5 44,6 42,14', 'l 13,40 9,45', 'l 35,40 39,45'], // despertador
  ],
  // Mirar, darse cuenta.
  eye: [
    ['c 3,25 14,12 28,11 45,24 32,36 16,36 3,25', 'c 24,16 18,19 18,27 24,31 30,28 31,20 25,16', 'l 24,23 25,24'],
    ['c 4,27 16,16 32,16 45,27', 'c 4,27 18,38 34,36 45,27', 'c 24,19 18,22 19,30 25,33 31,29 31,22 25,19', 'l 10,16 7,10', 'l 18,12 17,6', 'l 28,12 29,5', 'l 37,15 41,9'], // pestañas
    ['c 4,22 14,33 30,34 45,21', 'l 9,29 5,35', 'l 18,34 16,41', 'l 29,34 31,41', 'l 39,28 43,34'], // cerrado
    ['c 3,26 9,16 20,18 22,27 12,34 3,26', 'c 26,27 30,17 41,17 45,26 36,34 26,27', 'l 12,25 14,26', 'l 35,25 37,26'], // dos
    ['c 3,27 16,15 32,16 45,26 30,37 16,37 3,27', 'c 24,19 18,22 18,30 24,33 30,30 31,22 25,19', 'c 5,13 20,5 42,10'], // con ceja
  ],
  // Querer.
  heart: [
    ['c 24,43 6,28 5,14 16,6 24,17', 'c 24,17 32,5 44,13 42,28 23,44'],
    ['c 24,40 9,28 8,16 17,10 24,18 32,9 41,17 38,28 22,42', 'c 24,35 15,26 15,20'],
    ['c 20,42 5,26 6,14 15,9 21,18 28,9 37,14 35,27 20,42', 'c 38,26 46,17 40,13 36,18'], // y otro
    ['c 24,41 7,27 6,14 16,7 24,17 32,6 43,14 41,28 24,41', 'c 11,17 12,13 16,12', 'l 24,1 24,4', 'l 3,5 6,8', 'l 45,4 42,8'], // late
    ['c 8,38 24,46 40,24 40,10 28,10 26,20 18,12 8,18 14,32 30,40'], // sin levantar la mano
  ],
  // Escribir.
  pencil: [
    ['l 5,43 9,31 34,5 43,14 17,39 5,43', 'l 9,31 17,39', 'l 30,10 38,18'],
    ['l 4,44 7,33 32,7 40,15 15,41 4,44', 'c 20,45 28,41 34,46 44,42'], // escribiendo
    ['l 20,3 29,4 29,34 24,45 19,34 20,3', 'l 19,34 29,34', 'l 20,10 29,10'],
    ['c 44,4 22,8 10,30 6,44', 'c 44,4 40,24 24,32 11,31', 'l 6,44 28,20'], // pluma
    ['l 43,42 32,39 6,12 14,5 40,31 43,42', 'l 32,39 40,31', 'l 11,17 19,10', 'l 3,40 12,44'],
  ],
  // No saber qué viene.
  question: [
    ['c 12,15 14,5 27,3 37,11 33,22 24,27 23,34', 'l 22,41 25,44'],
    ['c 10,17 11,6 24,2 37,8 36,20 25,24 22,36', 'c 23,40 20,42 23,45 26,42 23,40'], // punto hueco
    ['c 5,18 6,9 16,7 21,15 13,23 12,31', 'l 12,38 13,39', 'c 27,14 30,4 41,5 44,14 35,22 33,33', 'l 32,41 33,42'], // dos
    ['c 13,14 17,4 31,4 36,14 28,23 23,26 23,34', 'c 15,12 18,7 30,6 34,14 26,24 25,34', 'l 23,41 25,43'], // repasado
    ['l 12,14 17,5 32,4 37,13 24,25 24,33', 'l 24,40 24,42', 'l 5,24 8,25', 'l 42,27 45,26'], // a tirones
  ],
  // El caos de pensar.
  tangle: [
    ['c 24,24 28,20 30,27 21,31 15,23 22,13 35,17 38,30 26,40 10,34 7,18 20,5 38,7'], // espiral
    ['c 4,30 12,8 24,34 34,10 20,12 14,36 34,38 44,18 28,6 10,16 22,42 44,34'], // enredo
    ['l 4,12 40,8 8,20 43,17 5,28 42,27 9,37 40,37'], // rayón
    ['c 3,24 10,10 18,24 10,36 8,24 24,8 32,24 22,38 20,24 34,10 45,22'], // resorte
    ['c 12,32 3,30 4,21 11,18 13,8 23,7 28,11 37,7 42,14 40,19 46,25 41,32 33,30 27,35 19,31 12,32', 'c 13,37 9,39 12,42 16,40 13,37', 'l 6,45 7,46'], // nube de pensar
  ],
} satisfies Record<string, Drawing[]>;

export type MarkKind = keyof typeof MARKS;
export type DoodleKind = keyof typeof DOODLES;

// Azar con memoria: la misma semilla da siempre el mismo dibujo, así el sitio no cambia al reconstruirlo.
export const seeded = (seed: string): Random => {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9;
    const mixed = Math.imul(state ^ (state >>> 13), 3266489917);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
  };
};

const round = (value: number) => Math.round(value * 10) / 10;

// De puntos a trazo, con el pulso de una mano: cada punto se mueve un poco.
const toPath = (stroke: string, shake: [number, number], random: Random): string => {
  const [style, ...pairs] = stroke.split(' ');
  const points = pairs.map((pair) => pair.split(',').map((n, axis) => Number(n) + (random() - 0.5) * shake[axis]));
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  const pair = ([x, y]: number[]) => `${round(x)} ${round(y)}`;
  if (style !== 'c') return `M${points.map(pair).join('L')}${style === 'f' ? 'z' : ''}`;

  // Curva que pasa por todos los puntos (Catmull-Rom escrita como Bézier).
  const curve = points.slice(1).map((end, i) => {
    const start = at(i);
    const lead = start.map((v, axis) => v + (end[axis] - at(i - 1)[axis]) / 6);
    const trail = end.map((v, axis) => v - (at(i + 2)[axis] - start[axis]) / 6);
    return `C${pair(lead)} ${pair(trail)} ${pair(end)}`;
  });
  return `M${pair(points[0])}${curve.join('')}`;
};

// Un dibujo como imagen para CSS. En una máscara el color da igual; en un fondo lo pone `color`.
export const toImage = (
  drawing: Drawing,
  [width, height]: [number, number],
  random: Random,
  { color = '#000', mirror = false, stretch = true, airy = false } = {},
): string => {
  // En lo muy ancho o muy alto el pulso se nota en el lado corto; si no, el trazo se deformaría.
  const shake: [number, number] = [Math.min(width * 0.06, 9), Math.min(height * 0.12, 7)];
  const filled = drawing[0].startsWith('f');
  const d = drawing.map((stroke) => toPath(stroke, stretch ? shake : [2.6, 2.6], random)).join('');
  const weight = round(1.5 + random() * 0.9);
  const paint = filled
    ? `fill='${color}'`
    : `fill='none' stroke='${color}' stroke-width='${weight}' stroke-linecap='round' stroke-linejoin='round' vector-effect='non-scaling-stroke'`;
  // Lo que rodea una palabra pide un borde de aire: sin él, el pulso lo saca del lienzo y sale cortado.
  const air = (side: number) => (airy ? side * 0.08 : 0);
  const view = [-air(width), -air(height), width + 2 * air(width), height + 2 * air(height)].map(round).join(' ');
  const fit = stretch ? ` preserveAspectRatio='none'` : '';
  const flip = mirror ? ` transform='matrix(-1 0 0 1 ${width} 0)'` : '';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${view}'${fit}><path${flip} d='${d}' ${paint}/></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/[<>#%]/g, encodeURIComponent)}")`;
};
