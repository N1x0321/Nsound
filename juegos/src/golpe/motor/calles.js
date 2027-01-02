// La red de calles como la usan coches, patrullas y el GPS: carriles, cruces, giros y rutas.
import { CROSSES, STREETS } from '../datos/ciudad.js';

/** Centro del carril derecho de una calle según el sentido. axis: x (corre a lo ancho) o z. */
export const laneOf = (axis, p, dir) => p + (axis === 'x' ? (dir > 0 ? 6.3 : 3.7) : dir > 0 ? 3.7 : 6.3);
const roads = { x: STREETS.h, z: STREETS.v };
export const roadOf = (axis, p, pos) => roads[axis].find((q) => q.p === p && pos >= q.a - 0.5 && pos <= q.b + 0.5);
/** El siguiente cruce de un coche y qué puede hacer en él. */
export function nextCross(c) {
  let best = null, d = Infinity;
  for (const q of CROSSES) { if ((c.axis === 'x' ? q.h : q.v) !== c.road.p) continue; const mid = (c.axis === 'x' ? q.v : q.h) + 5, e = (mid - c.pos) * c.dir; if (e > 5.5 && e < d && mid > c.road.a && mid < c.road.b) { d = e; best = q; } }
  if (!best) return null;
  const arm = { x: { 1: 'e', '-1': 'o' }, z: { 1: 's', '-1': 'n' } }, other = c.axis === 'x' ? 'z' : 'x', ways = [];
  if (best[arm[c.axis][c.dir]]) ways.push(null, null, null);
  for (const dir of [1, -1]) if (best[arm[other][dir]]) ways.push({ axis: other, dir, p: other === 'x' ? best.h : best.v });
  return { mid: (c.axis === 'x' ? best.v : best.h) + 5, way: ways.length && !(c.long && ways[0] === null) ? ways[Math.floor(Math.random() * ways.length)] : null, dead: !ways.length };
}
/** Arco de giro entre dos carriles: punto de esquina, radio y sentidos. */
export function bend(c, way) {
  const u = c.axis === 'x' ? [c.dir, 0] : [0, c.dir], w = way.axis === 'x' ? [way.dir, 0] : [0, way.dir], lane = laneOf(way.axis, way.p, way.dir), corner = c.axis === 'x' ? [lane, c.lane] : [c.lane, lane], right = u[0] * w[1] - u[1] * w[0] > 0, r = right ? 3.5 : 5;
  return { u, w, corner, r, from: (c.axis === 'x' ? corner[0] : corner[1]) - c.dir * r, lane };
}
/** Un punto de carril al azar a cierta distancia de alguien, lejos de los cruces. */
export function spotNear(p, min, max, tries = 24) {
  for (let i = 0; i < tries; i++) {
    const axis = Math.random() < 0.5 ? 'x' : 'z', list = roads[axis].filter((q) => Math.abs(q.p + 5 - (axis === 'x' ? p.z : p.x)) < max && q.a < (axis === 'x' ? p.x : p.z) + max && q.b > (axis === 'x' ? p.x : p.z) - max); if (!list.length) continue;
    const road = list[Math.floor(Math.random() * list.length)], me = axis === 'x' ? p.x : p.z, a = Math.max(road.a + 4, me - max), b = Math.min(road.b - 4, me + max), pos = a + Math.random() * (b - a), dir = Math.random() < 0.5 ? 1 : -1, lane = laneOf(axis, road.p, dir), x = axis === 'x' ? pos : lane, z = axis === 'x' ? lane : pos, d = Math.hypot(x - p.x, z - p.z);
    if (d < min || d > max || CROSSES.some((q) => Math.abs(q.v + 5 - x) < 13 && Math.abs(q.h + 5 - z) < 13)) continue;
    return { axis, road, pos, dir, lane, x, z };
  }
  return null;
}
// ---- GPS: el camino más corto por la red, de cruce a cruce
const nodes = CROSSES.map((q) => ({ x: q.v + 5, z: q.h + 5, q, to: [] }));
for (const [axis, list] of [['x', STREETS.h], ['z', STREETS.v]]) for (const s of list) { const on = nodes.filter((n) => (axis === 'x' ? n.q.h === s.p && n.x > s.a && n.x < s.b : n.q.v === s.p && n.z > s.a && n.z < s.b)).sort((a, b) => (axis === 'x' ? a.x - b.x : a.z - b.z)); on.slice(1).forEach((n, i) => { const m = on[i], d = Math.hypot(n.x - m.x, n.z - m.z); n.to.push([m, d]); m.to.push([n, d]); }); }
/** Punto de la calle más cercana y los cruces entre los que queda. */
function enter(x, z) {
  let best = null;
  for (const [axis, list] of [['x', STREETS.h], ['z', STREETS.v]]) for (const s of list) { const along = axis === 'x' ? x : z, c = Math.max(s.a, Math.min(s.b, along)), px = axis === 'x' ? c : s.p + 5, pz = axis === 'x' ? s.p + 5 : c, d = Math.hypot(px - x, pz - z); if (!best || d < best.d) best = { d, x: px, z: pz, axis, s }; }
  const on = nodes.filter((n) => (best.axis === 'x' ? n.q.h === best.s.p && n.x > best.s.a && n.x < best.s.b : n.q.v === best.s.p && n.z > best.s.a && n.z < best.s.b)), v = (n) => (best.axis === 'x' ? n.x - best.x : n.z - best.z);
  return { ...best, ends: [on.filter((n) => v(n) <= 0).sort((a, b) => v(b) - v(a))[0], on.filter((n) => v(n) > 0).sort((a, b) => v(a) - v(b))[0]].filter(Boolean) };
}
export function route(from, to) {
  const a = enter(from.x, from.z), b = enter(to.x, to.z), far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z); if (a.axis === b.axis && a.s === b.s) return [from, a, b, to];
  const cost = new Map(), back = new Map(), open = new Set(); for (const n of a.ends) { cost.set(n, far(a, n)); open.add(n); }
  while (open.size) { let n = null; for (const o of open) if (!n || cost.get(o) < cost.get(n)) n = o; open.delete(n); for (const [m, d] of n.to) { const c = cost.get(n) + d; if (c < (cost.get(m) ?? Infinity)) { cost.set(m, c); back.set(m, n); open.add(m); } } }
  const end = b.ends.filter((n) => cost.has(n)).sort((p, q) => cost.get(p) + far(p, b) - cost.get(q) - far(q, b))[0]; if (!end) return [from, a, b, to];
  const path = [to, b]; for (let n = end; n; n = back.get(n)) path.push(n); path.push(a, from); return path.reverse();
}
