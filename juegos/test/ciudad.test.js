// La ciudad nueva sobre el papel: que no haya huecos raros, nada en medio de la calle y que se entre en todo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CELLS, SOUTH, STREETS } from '../src/golpe/datos/ciudad.js';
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
    for (const z of STREETS.h) assert.ok(!(s.z < z + 9.9 && s.z + s.d > z + 0.1), `en la calle z=${z}: ${JSON.stringify(s)}`);
    if (s.z > -204 && s.z < SOUTH) for (const x of STREETS.v) assert.ok(!(s.x < x + 9.9 && s.x + s.w > x + 0.1), `en la calle x=${x}: ${JSON.stringify(s)}`);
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
