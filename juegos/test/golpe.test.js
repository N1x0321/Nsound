import test from 'node:test';
import assert from 'node:assert/strict';
import { W } from '../src/golpe/datos/ciudad.js';
import { buildWalls } from '../src/golpe/datos/muros.js';
import { PROPS, VANS } from '../src/golpe/datos/muebles.js';
import { OBJECTIVES } from '../src/golpe/datos/botin.js';
import { GUARDS, CIVILIANS, COP_SPAWNS } from '../src/golpe/datos/gente.js';
import { SPAWN } from '../src/golpe/datos/refugio.js';
import { grid, flow, move, sees } from '../src/golpe/motor/reglas.js';

const solids = [...buildWalls(), ...PROPS];
const dist = flow(grid(solids), SPAWN.x, SPAWN.z);
const open = (x, z) => dist[Math.floor(z) * W + Math.floor(x)] >= 0;

test('golpe: se llega a todo desde el refugio', () => {
  const bad = OBJECTIVES.filter((o) => ![-1, 0, 1].some((i) => [-1, 0, 1].some((j) => open(o.x + i, o.z + j)))).map((o) => o.id);
  const pts = [...GUARDS.flat(), ...CIVILIANS, ...COP_SPAWNS, ...VANS.map((v) => [v.x, v.z])].filter(([x, z]) => !open(x, z));
  assert.deepEqual([bad, pts.map((p) => p.map((v) => +v.toFixed(1)).join())], [[], []]);
});
test('golpe: las paredes paran el paso y la vista', () => {
  const p = { x: 21.8, z: 20 };
  move(solids, p, 0, -8);
  assert.ok(p.z > 18);
  assert.equal(sees(solids, { x: 21.8, z: 45 }, { x: 12, z: 22 }), false);
  assert.equal(sees(solids, { x: 57, z: 45 }, { x: 66, z: 45 }), true);
});
