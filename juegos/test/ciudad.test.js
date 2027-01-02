// La ciudad nueva sobre el papel: que no haya huecos raros, nada en medio de la calle y que se entre en todo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BRIDGES, CELLS, CROSSES, DISTRICTS, GW, onRoad, RIVER, STREETS, X0, Z0 } from '../src/golpe/datos/ciudad.js';
import { at, BUILDINGS, rectOf, VILLAS } from '../src/golpe/datos/edificios.js';
import { CITY_SOLIDS, LOTS, THINGS, WALKS_NEW } from '../src/golpe/datos/distritos.js';
import { GARDENS } from '../src/golpe/datos/villas.js';
import { PLACES } from '../src/golpe/datos/lugares.js';
import { furnitureOf, ROOMS } from '../src/golpe/datos/interiores.js';
import { HANG, SIZE } from '../src/golpe/datos/medidas.js';
import { PLANS } from '../src/golpe/datos/planos.js';
import { buildWalls } from '../src/golpe/datos/muros.js';
import { flow, grid, steps } from '../src/golpe/motor/reglas.js';

const far = BUILDINGS.filter((b) => b.far), solids = [...buildWalls().filter((w) => !w.lv), ...CITY_SOLIDS, ...GARDENS.flatMap((g) => g.solids), ...far.flatMap((b) => furnitureOf(b, 0).filter((o) => o.h))], g = grid(solids);
const touch = (a, b, m = 0.05) => a.x < b.x + b.w - m && a.x + a.w > b.x + m && a.z < b.z + b.d - m && a.z + a.d > b.z + m;

test('cada habitación nueva usa muebles que existen', () => {
  for (const [id, floors] of Object.entries(PLANS)) for (const f of floors) for (const r of f.rooms) {
    const t = ROOMS[r.type]; assert.ok(t, `${id}: falta la receta ${r.type}`);
    for (const k of [...t.pared, ...t.centro, ...t.cuelga, ...t.bajo]) assert.ok(SIZE[k] || HANG[k] !== undefined || k === 'consolita', `${r.type}: ${k}`);
  }
});
test('las calles están libres de edificios y de muebles', () => {
  for (const s of [...LOTS.map((l) => l.r), ...GARDENS.map((v) => v.area), ...THINGS.map(([, x, z]) => ({ x, z, w: 0.01, d: 0.01 }))]) {
    for (const q of STREETS.h) assert.ok(!(s.z < q.p + 9.9 && s.z + s.d > q.p + 0.1 && s.x < q.b && s.x + s.w > q.a), `en la calle z=${q.p}: ${JSON.stringify(s)}`);
    for (const q of STREETS.v) assert.ok(!(s.x < q.p + 9.9 && s.x + s.w > q.p + 0.1 && s.z < q.b && s.z + s.d > q.a), `en la calle x=${q.p}: ${JSON.stringify(s)}`);
  }
});
test('nada se monta encima de nada', () => {
  const big = [...LOTS.map((l) => ({ ...l.r, n: l.model })), ...GARDENS.map((v) => ({ ...v.area, n: v.b.id })), ...BUILDINGS.filter((b) => !b.villa).map((b) => ({ ...rectOf(b, -b.hw, b.hw, 0, b.d), n: b.id }))];
  big.forEach((a, i) => big.slice(i + 1).forEach((b) => assert.ok(!touch(a, b), `${a.n} y ${b.n} se pisan en ${a.x.toFixed(0)},${a.z.toFixed(0)}`)));
});
test('entre fachadas no cabe un tanque', () => {
  for (const q of CELLS.filter((c) => ['barrio', 'comercial', 'hoteles', 'centro'].includes(c.kind))) for (const z of [q.z0 + 3.5 + 2, q.z1 - 3.5 - 2]) {
    const row = [...LOTS.map((l) => l.r), ...BUILDINGS.map((b) => rectOf(b, -b.hw, b.hw, 0, b.d)), ...PLACES.filter((p) => p.area).map((p) => p.area)].filter((r) => r.z < z && r.z + r.d > z && r.x < q.x1 && r.x + r.w > q.x0).sort((a, b) => a.x - b.x);
    let from = q.x0 + 3.5; for (const r of row) { assert.ok(r.x - from < 4.2, `hueco de ${(r.x - from).toFixed(1)} m en ${q.kind} ${from.toFixed(0)},${z.toFixed(0)}`); from = Math.max(from, r.x + r.w); } assert.ok(q.x1 - 3.5 - from < 4.2, `hueco de ${(q.x1 - 3.5 - from).toFixed(1)} m al final de ${q.kind} ${from.toFixed(0)},${z.toFixed(0)}`);
  }
});
test('se llega andando a la puerta y al interior de cada local y mansión', () => {
  for (const b of far) {
    const out = at(b, b.villa ? 9 : 0, b.villa ? -12 : -2), f = flow(g, out.x, out.z, 60), miss = [];
    for (const r of PLANS[b.id][0].rooms) { let ok = false; for (let x = r.x0 + 0.5; x < r.x1 && !ok; x += 0.5) for (let d = r.d0 + 0.5; d < r.d1 && !ok; d += 0.5) { const p = at(b, x, d); ok = steps(f, p.x, p.z) >= 0; } if (!ok) miss.push(r.type); }
    assert.deepEqual(miss, [], `${b.id} (${b.look ? 'modelo ' + b.look.model : ''}): no se llega a ${miss}`);
  }
});
test('hay mansiones de todos los modelos y todas amuebladas', () => {
  assert.equal(new Set(VILLAS.map((v) => v.look.model)).size, 6);
  for (const v of VILLAS) v.levels.forEach((_, lv) => { const n = furnitureOf(v, lv).length; assert.ok(n > 45, `${v.id} planta ${lv}: solo ${n} muebles`); });
});
test('los paseos de la gente no atraviesan nada', () => {
  WALKS_NEW.forEach((t, i) => t.forEach(([x, z]) => { const f = flow(g, x, z, 3); assert.ok(steps(f, x, z) === 0 && f.d.filter((v) => v >= 0).length > 12, `paseo ${i} en ${x},${z}`); }));
});

test('los barrios están separados y unidos por calles', () => {
  const real = DISTRICTS.filter((d) => d.id !== 'palmas2'); real.forEach((a, i) => real.slice(i + 1).forEach((b) => { const gx = Math.max(b.v[0] - a.v.at(-1) - 10, a.v[0] - b.v.at(-1) - 10), gz = Math.max(b.h[0] - a.h.at(-1) - 10, a.h[0] - b.h.at(-1) - 10); assert.ok(Math.max(gx, gz) > 24, `${a.id} y ${b.id} están pegados`); }));
  const f = flow(g, 82, 50, 2000); for (const d of DISTRICTS) { const x = d.v[0] + 5, z = d.h[0] + 5; assert.ok(steps(f, x, z) >= 0, `no se llega a ${d.name} por la calle`); }
});
test('cada calle está libre de punta a punta, puentes incluidos', () => {
  for (const q of STREETS.h) for (let x = q.a + 2; x < q.b - 1; x += 2) { const f = g[Math.floor((q.p + 5 - Z0) / 0.5) * GW + Math.floor((x - X0) / 0.5)]; assert.ok(!f, `cortada z=${q.p} en x=${x}`); }
  for (const q of STREETS.v) for (let z = q.a + 2; z < q.b - 1; z += 2) { const f = g[Math.floor((z - Z0) / 0.5) * GW + Math.floor((q.p + 5 - X0) / 0.5)]; assert.ok(!f, `cortada x=${q.p} en z=${z}`); }
  assert.ok(BRIDGES.length >= 4); for (const h of BRIDGES) assert.ok(onRoad(RIVER.x(h + 5), h + 5)); assert.ok(CROSSES.length > 50);
});
test('el GPS llega por calle a todos los negocios, destinos, carreras y discos', async () => {
  const { DISCS, DROPS, RACES, SERVICES } = await import('../src/golpe/datos/servicios.js'), { route } = await import('../src/golpe/motor/calles.js');
  const f = flow(g, 82, 50, 2000), near = (x, z) => [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].some((i) => [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].some((j) => steps(f, x + i, z + j) >= 0));
  for (const s of SERVICES) { assert.ok(near(s.x, s.z), `mostrador de ${s.name}`); assert.ok(near(s.door.x, s.door.z), `puerta de ${s.name}`); }
  for (const d of DISCS) assert.ok(near(d.x, d.z), `disco ${d.id} en ${d.x},${d.z}`);
  for (const d of DROPS) { assert.ok(near(d.x, d.z), `entrega en ${d.name}`); const p = route({ x: 82, z: 50 }, d); p.slice(2, -1).forEach((q, i) => assert.ok(onRoad((q.x + p[i + 1].x) / 2, (q.z + p[i + 1].z) / 2, 0.5), `ruta a ${d.name} fuera de la calle`)); }
  for (const r of RACES) for (const q of r.points) assert.ok(onRoad(q.x, q.z), r.name);
});
