// Genera public/og-image.png (1200×630) a partir del trazado de favicon.svg.
// Ejecución puntual: `node scripts/generate-og-image.mjs`. No forma parte del build.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const favicon = await readFile(new URL('public/favicon.svg', root), 'utf8');
const face = favicon.match(/<g color="#f472b6">([\s\S]*?)<\/g>/)?.[1];
if (!face) throw new Error('No se encontró la cara en public/favicon.svg');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#000"/>
  <g color="#f472b6" transform="translate(790 135) scale(0.62)">${face}</g>
  <text x="96" y="300" fill="#ececec" font-family="'iA Writer Quattro', 'Segoe UI', Arial, sans-serif" font-size="76" font-weight="700">One.Bemore</text>
  <text x="96" y="366" fill="#9a9a9a" font-family="'iA Writer Quattro', 'Segoe UI', Arial, sans-serif" font-size="32">Un cuaderno abierto.</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
await writeFile(new URL('public/og-image.png', root), png);
console.log(`public/og-image.png: ${png.length} bytes`);
