import test from 'node:test';
import assert from 'node:assert/strict';
import { at, BUILDINGS, buildingAt, byId } from '../src/golpe/datos/edificios.js';
import { PLANS } from '../src/golpe/datos/planos.js';
import { buildWalls } from '../src/golpe/datos/muros.js';
import { STREET_SOLIDS } from '../src/golpe/datos/calle.js';
import { PROPS, VANS } from '../src/golpe/datos/muebles.js';
import { FURNITURE } from '../src/golpe/datos/interiores.js';
import { OBJECTIVES } from '../src/golpe/datos/botin.js';
import { DEVICES } from '../src/golpe/datos/seguridad.js';
import { CONTRACTS } from '../src/golpe/datos/contratos.js';
import { GUARDS, CIVILIANS, COP_SPAWNS, UPSTAIRS_CIVS, WALKS } from '../src/golpe/datos/gente.js';
import { SPAWN, STREET_DOOR } from '../src/golpe/datos/refugio.js';
import { grid, flow, move, sees, steps } from '../src/golpe/motor/reglas.js';

const all = [...buildWalls(), ...STREET_SOLIDS, ...PROPS, ...FURNITURE.filter((p) => p.h)];
const onLevel = (lv) => all.filter((s) => (s.lv || 0) === lv);
const open = (dist, x, z) => steps(dist, x, z) >= 0;
const near = (dist, x, z) => [-1.3, -0.8, -0.4, 0, 0.4, 0.8, 1.3].some((i) => [-1.3, -0.8, -0.4, 0, 0.4, 0.8, 1.3].some((j) => Math.hypot(i, j) < 1.5 && open(dist, x + i, z + j)));

test('golpe: en la calle se llega a todo', () => {
  const dist = flow(grid(onLevel(0)), STREET_DOOR.x, STREET_DOOR.z, 999);
  const things = [...OBJECTIVES, ...DEVICES].filter((o) => !o.lv && !near(dist, o.x, o.z)).map((o) => o.id);
  const pts = [...GUARDS.filter((g) => !g.lv).flatMap((g) => g.pts), ...CIVILIANS, ...COP_SPAWNS, ...WALKS.flat(), ...VANS.map((v) => [v.x, v.z])].filter(([x, z]) => !open(dist, x, z));
  assert.deepEqual([things, pts.map((p) => p.map((v) => +v.toFixed(1)).join())], [[], []]);
});
test('golpe: en el búnker se llega andando del punto de partida al montacoches y a cada sala', () => {
  const g = grid(onLevel(0)), dist = flow(g, SPAWN.x, SPAWN.z, 99), b = byId.hq, bad = [];
  for (const r of PLANS.hq[0].rooms) { let ok = false; for (let x = r.x0 + 0.5; x < r.x1 - 0.4 && !ok; x += 0.5) for (let d = r.d0 + 0.5; d < r.d1 - 0.4 && !ok; d += 0.5) { const p = at(b, x, d); ok = open(dist, p.x, p.z); } if (!ok) bad.push(r.type); }
  assert.deepEqual(bad, []); assert.ok(!open(dist, STREET_DOOR.x, STREET_DOOR.z), 'solo se sube en el montacoches');
  assert.ok(!GUARDS.some((q) => q.pts.some(([x, z]) => buildingAt(x, z)?.id === 'hq')), 'en casa no hay guardias');
});
test('golpe: en cada planta alta se llega a todo desde el ascensor', () => {
  const bad = [];
  for (const b of BUILDINGS) for (let lv = 1; lv < b.levels.length; lv++) {
    const lift = DEVICES.find((o) => o.b === b.id && o.type === 'ascensor' && o.lv === lv), dist = flow(grid(onLevel(lv)), lift.x, lift.z), here = (o) => o.lv === lv && (o.b === b.id);
    for (const o of [...OBJECTIVES, ...DEVICES].filter(here)) if (!near(dist, o.x, o.z)) bad.push(`${o.id} (planta ${lv})`);
    const room = (x, z) => Math.abs(x - b.cx) < b.hw && Math.abs(z - b.cz) < b.d;
    for (const [x, z] of [...GUARDS.filter((g) => g.lv === lv).flatMap((g) => g.pts), ...UPSTAIRS_CIVS.filter((c) => c.lv === lv).map((c) => [c.x, c.z])]) if (room(x, z) && !open(dist, x, z)) bad.push(`${b.id}${lv}: ${x.toFixed(1)},${z.toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
});
test('golpe: los contratos piden botín que existe y en su local', () => {
  for (const c of CONTRACTS) for (const id of c.goals) assert.equal(OBJECTIVES.find((o) => o.id === id)?.b, c.b, id);
});
test('golpe: las paredes paran el paso y la vista', () => {
  const solids = onLevel(0), p = { x: 21.8, z: 20 };
  move(solids, p, 0, -8);
  assert.ok(p.z > 18);
  assert.equal(sees(solids, { x: 21.8, z: 45 }, { x: 12, z: 22 }), false);
  assert.equal(sees(solids, { x: 57, z: 45 }, { x: 66, z: 45 }), true);
});
