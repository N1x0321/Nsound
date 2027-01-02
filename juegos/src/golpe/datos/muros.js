// Paredes y obstáculos grandes que salen de los planos de los locales.
import { TALL } from './ciudad.js';
import { rectOf, BUILDINGS, FILL } from './edificios.js';

export function buildWalls() {
  const out = [];
  const add = (b, x0, x1, d0, d1, o = {}) => out.push({ ...rectOf(b, x0, x1, d0, d1), h: b.tall || TALL, b: b.id, l: [x0, x1, d0, d1], ...o });
  for (const b of BUILDINGS) {
    const { hw, d } = b;
    if (b.id === 'mansion') {
      add(b, -hw, -7.4, 0, 0.12, { glass: true }); add(b, -7.4, 0.3, 0, 0.12, { glass: true });
      add(b, 3.3, hw, 0, 0.4);
    } else { add(b, -hw, -b.open, 0, 0.5); add(b, b.open, hw, 0, 0.5); }
    add(b, -hw, -b.in, 0.1, d); add(b, b.in, hw, 0.1, d); add(b, -hw, hw, d - 0.4, d);
    if (b.part && b.door) { const [c, w] = b.door; add(b, -b.in, c - w, b.part, b.part + 0.35, { part: true }); add(b, c + w, b.in, b.part, b.part + 0.35, { part: true }); } else if (b.part) add(b, -b.in, b.in, b.part, b.part + 0.35, { part: true });
  }
  for (const f of FILL) out.push({ ...rectOf(f, f.side < 0 ? -f.w : 0, f.side < 0 ? 0 : f.w, 0.2, f.d), h: 12, fill: true });
  const solid = (x, z, w, d, h, o) => out.push({ x, z, w, d, h, ...o });
  // mansión: tapia con portón, garaje y bar de la piscina
  for (const [x, w] of [[68.6, 18], [107.2, 18.2]]) solid(x, 36.7, w, 0.6, 2.2, { fence: true });
  solid(68.6, 1, 0.5, 36, 2.2, { fence: true }); solid(124.9, 1, 0.5, 36, 2.2, { fence: true }); solid(68.6, 0.6, 56.8, 0.5, 2.2, { fence: true });
  solid(94.2, 4, 7.6, 11, 4, { garage: true }); solid(106.8, 9, 15.4, 9, 3.6, { bar: true });
  return out;
}
