// Quién es quién: recoloreado de la ropa, el pelo y la piel de cada tipo.
import { CW, CH, canvas } from './lienzo.js';

function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
/** Cambia pelo, piel y ropa sin perder las sombras del dibujo. */
export function recolor(img, { hair, skin, cloth, shoes, pants, full, dark, hem = 250 }) {
  const cv = canvas(img.width, img.height), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, cv.width, cv.height), p = data.data;
  const mul = (i, c, k) => { p[i] = Math.min(255, c[0] * k); p[i + 1] = Math.min(255, c[1] * k); p[i + 2] = Math.min(255, c[2] * k); };
  for (let y = 0; y < cv.height; y++) {
    const cy = y % CH;
    for (let x = 0; x < cv.width; x++) {
      const i = (y * cv.width + x) * 4;
      if (p[i + 3] < 8) continue;
      const [h, s, l] = hsl(p[i], p[i + 1], p[i + 2]);
      if (l < 0.07) continue;
      const warm = h > 8 && h < 48 && s > 0.16, hand = cy > 240 && cy < 290 && warm && s > 0.2 && h < 34;
      if (cy < 102 && warm && l < 0.72 && (l < 0.62 || h > 30) && hair) { mul(i, hair, 0.35 + l * 1.5); continue; }
      if (cy >= 385 && shoes) { mul(i, shoes, 0.3 + l * 1.3); continue; }
      if (hand || (warm && l >= 0.55 && s > 0.3 && h < 34 && !(full && cy > 100 && (cy > 112 || Math.abs((x % CW) - 132) > 20)))) { if (skin) mul(i, skin, 0.25 + l * 0.98); continue; }
      if (cy >= 100 && cy < hem && cloth) { if (!(l < 0.2 && s < 0.2 && cy > 236 && !dark) && !(cloth.keep && cloth.keep(h, s, l, cy, x % CW))) mul(i, cloth.c, (cloth.a ?? 0.25) + l * (cloth.k ?? 1.4)); continue; }
      if (cy >= hem && cy < 385 && pants) mul(i, pants, 0.3 + l * 1.7);
    }
  }
  g.putImageData(data, 0, 0);
  return cv;
}

export const KINDS = {
  guard: { sheet: 'elegante', full: true, hair: [38, 30, 30], cloth: { c: [44, 46, 60], a: 0.1, k: 1.25, keep: (h, s, l, y, x) => y < 122 && l > 0.9 && Math.abs(x - 138) < 28 }, gear: 'guard' },
  cop: { sheet: 'cuero', hair: [44, 32, 26], skin: [232, 176, 138], cloth: { c: [46, 92, 196], a: 0.18, k: 1.75, keep: (h, s, l) => l > 0.85 }, shoes: [34, 34, 42], gear: 'cop' },
  swat: { sheet: 'vaquera', cloth: { c: [74, 84, 78], a: 0.2, k: 1.3 }, shoes: [30, 30, 34], pants: [66, 74, 70], gear: 'swat' },
  civ0: { sheet: 'rayas', hair: [60, 36, 24], eyes: '#5a3820' },
  civ1: { sheet: 'verano', hair: [40, 34, 34], skin: [176, 118, 82], cloth: { c: [240, 96, 84], a: 0.1, k: 0.95, keep: (h, s, l) => h > 90 && h < 180 && s > 0.2 }, eyes: '#2c1a12' },
  civ2: { sheet: 'rayo', dark: true, hem: 246, hair: [172, 66, 34], cloth: { c: [150, 110, 220], a: 0.35, k: 2.2, keep: (h, s, l) => l > 0.75 }, pants: [88, 96, 130], eyes: '#2f6a4a' },
  civ3: { sheet: 'cuero', hair: [34, 28, 30], skin: [150, 98, 70], cloth: { c: [214, 150, 48], a: 0.2, k: 1.9, keep: (h, s, l) => l > 0.85 }, shoes: [235, 235, 240], eyes: '#1c120c' },
  civ4: { sheet: 'paja', cloth: { c: [226, 120, 160], a: 0.1, k: 1.05, keep: (h, s, l) => l > 0.92 || (h > 8 && h < 48) }, eyes: '#35506e' },
};
export const CIVS = ['civ0', 'civ1', 'civ2', 'civ3', 'civ4'];
