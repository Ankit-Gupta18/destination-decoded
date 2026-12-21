/**
 * Generates a dark "topographic" placeholder cover so a new story looks good
 * before the real photos arrive. Replace the generated cover.jpg with your own photo.
 *
 * Used by `npm run new` and importable from other scripts:
 *   import { writePlaceholderCover } from './placeholder-cover.mjs';
 */
import sharp from 'sharp';

const W = 1600;
const H = 1000;

/** tiny seeded PRNG so the same name always gives the same artwork */
function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function svgFor(seed) {
  const rand = rng(seed);
  const hue = Math.round(8 + rand() * 40); // warm: ember to amber
  const hue2 = (hue + 150 + Math.round(rand() * 60)) % 360; // cool counter-glow
  const cx = W * (0.55 + rand() * 0.3);
  const cy = H * (0.35 + rand() * 0.3);
  const harmonics = [2, 3, 5].map((k) => ({ k, a: 0.05 + rand() * 0.09, p: rand() * Math.PI * 2 }));

  const rings = [];
  for (let i = 1; i <= 16; i++) {
    const base = i * 52;
    const pts = [];
    for (let s = 0; s <= 160; s++) {
      const t = (s / 160) * Math.PI * 2;
      let r = base;
      for (const h of harmonics) r *= 1 + h.a * Math.sin(h.k * t + h.p + i * 0.07);
      pts.push(`${(cx + r * 1.35 * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`);
    }
    const o = (0.1 + (i % 4 === 0 ? 0.14 : 0.04)).toFixed(3);
    rings.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${i % 4 === 0 ? 1.6 : 1}"/>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="g1" cx="${((cx / W) * 100).toFixed(0)}%" cy="${((cy / H) * 100).toFixed(0)}%" r="65%">
      <stop offset="0" stop-color="hsl(${hue} 90% 52%)" stop-opacity="0.9"/>
      <stop offset="0.45" stop-color="hsl(${hue} 80% 34%)" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#0b0b0d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="12%" cy="92%" r="55%">
      <stop offset="0" stop-color="hsl(${hue2} 70% 40%)" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#0b0b0d" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.4"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#0b0b0d"/>
  <rect width="${W}" height="${H}" fill="url(#g2)"/>
  <rect width="${W}" height="${H}" fill="url(#g1)"/>
  ${rings.join('\n  ')}
  <rect width="${W}" height="${H}" fill="url(#v)"/>
</svg>`;
}

export async function writePlaceholderCover(file, seed) {
  await sharp(Buffer.from(svgFor(seed))).jpeg({ quality: 82, mozjpeg: true }).toFile(file);
}

// allow `node scripts/placeholder-cover.mjs out.jpg "seed"`
if (import.meta.url === `file://${process.argv[1]}`) {
  const [out = 'cover.jpg', seed = 'destination-decoded'] = process.argv.slice(2);
  await writePlaceholderCover(out, seed);
  console.log(`✔ wrote ${out}`);
}
