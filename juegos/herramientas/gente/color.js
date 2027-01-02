// Recolorea un dibujo del chico: pelo, piel, ropa, pantalón y calzado, sin perder las sombras.
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
/** Cada postura: dónde acaba la ropa de arriba y el centro de la cabeza. */
const SHAPE = { f: [250, 132, 52], e: [250, 132, 50], w0: [250, 139, 55], w1: [250, 131, 55], w2: [250, 126, 53], w3: [250, 126, 56], w4: [250, 127, 57], w5: [250, 127, 56], senala: [256, 160, 66], baile: [262, 151, 78], mando: [286, 118, 150], relax: [278, 202, 154], cuclillas: [330, 118, 199], esp: [258, 132, 58], lata: [250, 132, 50], movil: [250, 132, 50], bebe: [250, 142, 50] };
/** Tiñe los píxeles de una postura dibujada a k puntos por punto de dibujo. light: la ropa original es clara y se distingue por el color. also: prenda que se reconoce por su tono, esté donde esté. */
export function recolor(data, k, pose, { hair, skin, cloth, shoes, pants, dark, light, camo, also, hem = 250 }) {
  const p = data.data, w = data.width, shape = SHAPE[pose] || SHAPE[pose[0]], line = Math.min(384, shape[0] + hem - 250), [, hx, hy] = shape;
  const mul = (i, c, q) => { p[i] = Math.min(255, c[0] * q); p[i + 1] = Math.min(255, c[1] * q); p[i + 2] = Math.min(255, c[2] * q); };
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 8) continue;
    const n = i / 4, x = (n % w) / k, y = Math.floor(n / w) / k, [h, s, l] = hsl(p[i], p[i + 1], p[i + 2]);
    if (l < 0.07) continue;
    const head = ((x - hx) / 38) ** 2 + ((y - hy) / 47) ** 2 < 1, warm = h > 6 && h < 48 && s > 0.16, gold = p[i] - p[i + 2], flesh = !camo && warm && h < 34 && l > 0.28 && s > 0.2 && (!light || gold > 62);
    if (head && hair && warm && l < 0.72 && (l < 0.62 || h > 30) && y < hy + 27) { mul(i, hair, 0.35 + l * 1.5); continue; }
    if (y >= 385 && shoes && (!pants || l > 0.3 || y > 425)) { mul(i, shoes, 0.3 + l * 1.3); continue; }
    if (flesh && y < 385) { if (skin) mul(i, skin, 0.25 + l * 0.98); continue; }
    if (head && y < hy + 38) continue;
    const top = y < line || (light && y < line + 26 && l > 0.55) || also?.(h, s, l);
    if (top && cloth) { if (light ? l > 0.3 : !(l < 0.2 && s < 0.2 && y > line - 14 && !dark)) if (!cloth.keep?.(h, s, l, y - hy + 50, x - hx + 132, Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]))) mul(i, cloth.c, (cloth.a ?? 0.25) + l * (cloth.k ?? 1.4)); continue; }
    if (!top && pants && (y < 385 || (l < 0.42 && y < 424))) mul(i, pants, 0.3 + l * 1.7);
  }
  return data;
}
