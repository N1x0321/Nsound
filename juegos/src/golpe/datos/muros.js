// Paredes y obstáculos grandes que salen de los planos de los locales.
import { TALL } from './ciudad.js';
import { rectOf, BUILDINGS, RELIEF, BLOCKS, byId, partOf } from './edificios.js';
import { ENTRANCES, PLANS } from './planos.js';

export function buildWalls() {
  const out = [];
  const add = (b, x0, x1, d0, d1, o = {}) => out.push({ ...rectOf(b, x0, x1, d0, d1), h: b.tall || TALL, b: b.id, l: [x0, x1, d0, d1], ...o });
  for (const b of BUILDINGS) {
    const { hw, d } = b;
    if (b.bunker) { add(b, -hw, hw, 0, 0.5); add(b, -hw, -b.in, 0.1, d); add(b, b.in, hw, 0.1, d); add(b, -hw, hw, d - 0.4, d); continue; }
    // el almacén de la entrada es macizo alrededor del montacoches
    if (b.hatch) { add(b, -hw, -4.5, 0, d, { fill: true }); add(b, 4.5, hw, 0, d, { fill: true }); add(b, -4.5, 4.5, 9.2, d, { fill: true }); continue; }
    if (b.villa) {
      add(b, -hw, -7.4, 0, 0.12, { glass: true }); add(b, -7.4, 0.3, 0, 0.12, { glass: true });
      add(b, 3.3, hw, 0, 0.4);
    } else {
      add(b, -hw, -b.open, 0, 0.5); add(b, b.open, hw, 0, 0.5);
      // escaparate de cristal (o portón de chapa) a cada lado de la puerta
      const e = ENTRANCES.find((q) => q.b === b.id), o = e.look === 'porton' ? { gate: true } : { glass: true, shop: true };
      add(b, -b.open, e.x - e.hw, 0.12, 0.3, o); add(b, e.x + e.hw, b.open, 0.12, 0.3, o);
    }
    add(b, -hw, -b.in, 0.1, d); add(b, b.in, hw, 0.1, d); add(b, -hw, hw, d - 0.4, d);
    if (b.part && b.door) { const [c, w] = b.door; add(b, -b.in, c - w, b.part, b.part + 0.35, { part: true }); add(b, c + w, b.in, b.part, b.part + 0.35, { part: true }); } else if (b.part) add(b, -b.in, b.in, b.part, b.part + 0.35, { part: true });
  }
  // plantas altas: cuatro paredes y un tabique con hueco
  for (const b of BUILDINGS) for (let lv = 1; lv < b.levels.length; lv++) {
    const { part, door: [c, w] } = partOf(b, lv), o = { lv };
    add(b, -b.hw, b.hw, 0, 0.5, { ...o, front: true }); add(b, -b.hw, -b.in, 0.5, b.d, o); add(b, b.in, b.hw, 0.5, b.d, o); add(b, -b.hw, b.hw, b.d - 0.4, b.d, o);
    add(b, -b.in, c - w, part, part + 0.35, { ...o, part: true }); add(b, c + w, b.in, part, part + 0.35, { ...o, part: true });
  }
  // tabiques de cada planta, con el hueco de sus puertas
  for (const [id, floors] of Object.entries(PLANS)) floors.forEach(({ walls }, lv) => { const b = byId[id]; for (const [x0, x1, d0, d1, gaps, axis] of walls) { const [lo, hi] = axis === 'x' ? [x0, x1] : [d0, d1], cuts = [...gaps].sort((p, q) => p[0] - q[0]); let from = lo; const seg = (p, q) => { if (q - p > 0.05) axis === 'x' ? add(b, p, q, d0, d1, { lv, thin: true }) : add(b, x0, x1, p, q, { lv, thin: true }); }; for (const [c, hw] of cuts) { seg(from, c - hw); from = c + hw; } seg(from, hi); } });
  for (const f of RELIEF) out.push({ ...rectOf(f, f.side < 0 ? -f.w : 0, f.side < 0 ? 0 : f.w, 0.2, f.d), h: 12, fill: true });
  for (const f of BLOCKS) out.push({ ...rectOf(f, -f.hw, f.hw, 0, f.d), h: 12, fill: true });
  const solid = (x, z, w, d, h, o) => out.push({ x, z, w, d, h, ...o });
  // mansión: tapia con portón, garaje y bar de la piscina
  for (const [x, w] of [[68.6, 18], [107.2, 18.2]]) solid(x, 36.7, w, 0.6, 2.2, { fence: true });
  solid(68.6, 1, 0.5, 36, 2.2, { fence: true }); solid(124.9, 1, 0.5, 36, 2.2, { fence: true }); solid(68.6, 0.6, 56.8, 0.5, 2.2, { fence: true });
  solid(94.2, 4, 7.6, 11, 4, { garage: true }); solid(106.8, 9, 15.4, 9, 3.6, { bar: true });
  return out;
}
