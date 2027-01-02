import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILDINGS, rectOf } from '../src/golpe/datos/edificios.js';
import { PLANS } from '../src/golpe/datos/planos.js';
import { furnitureOf } from '../src/golpe/datos/interiores.js';
import { THINGS } from '../src/golpe/datos/distritos.js';
import { PLANTS } from '../src/golpe/datos/muebles.js';
import { onRoad } from '../src/golpe/datos/ciudad.js';

const BEDROOMS = ['habitacion', 'dormitorio', 'suite', 'camarote'], BATH = ['vater', 'ducha', 'banera', 'lavabo', 'jacuzzi'];
const rooms = BUILDINGS.flatMap((b) => PLANS[b.id].flatMap((p, lv) => p.rooms.map((r, i) => ({ id: `${b.id} planta ${lv} ${r.type}${i}`, b, type: r.type, list: furnitureOf(b, lv).filter((o) => o.r === i) }))));
const count = (r, k) => r.list.filter((o) => o.kind === k).length;

test('cada dormitorio tiene una cama con su mesilla al lado y nada de baño dentro', () => {
  const bad = []; for (const r of rooms.filter((q) => BEDROOMS.includes(q.type))) {
    const beds = r.list.filter((o) => o.kind === 'cama'), side = r.list.filter((o) => o.kind === 'mesilla');
    if (beds.length !== 1) bad.push(`${r.id}: ${beds.length} camas`);
    if (!side.length || side.some((m) => !beds.some((c) => Math.hypot(m.at[0] - c.at[0], m.at[1] - c.at[1]) < 1.9 && m.rot === c.rot))) bad.push(`${r.id}: mesillas sueltas`);
    if (r.list.some((o) => BATH.includes(o.kind))) bad.push(`${r.id}: baño en el dormitorio`);
  }
  assert.deepEqual(bad, []);
});
test('cada habitación de hotel tiene su propio baño completo y cerrado', () => {
  for (const id of ['hotel', 'hostal']) { const b = BUILDINGS.find((q) => q.id === id); PLANS[id].forEach((p, lv) => { if (!lv) return; const beds = p.rooms.filter((r) => BEDROOMS.includes(r.type)).length, baths = rooms.filter((r) => r.b === b && r.id.startsWith(`${id} planta ${lv} `) && /^bano/.test(r.type)); assert.equal(baths.length, beds); for (const r of baths) for (const k of ['vater', 'lavabo', 'ducha']) assert.ok(count(r, k), `${r.id} sin ${k}`); }); }
});
test('ningún baño repite váter ni ducha y las cocinas van completas', () => {
  const bad = []; for (const r of rooms) { if (/^bano/.test(r.type) && (count(r, 'vater') !== 1 || count(r, 'ducha') > 1 || count(r, 'lavabo') < 1)) bad.push(r.id); if (['cocina', 'loft'].includes(r.type) && count(r, 'cocina') !== 1) bad.push(r.id); }
  assert.deepEqual(bad, []);
});
test('ni palmeras ni árboles en la calzada o metidos en un edificio', () => {
  const all = [...THINGS.filter(([k]) => /palmera|arbol|pino/.test(k)), ...PLANTS], boxes = BUILDINGS.map((b) => rectOf(b, -b.hw, b.hw, 0, b.d));
  const bad = all.filter(([, x, z]) => onRoad(x, z, 0.1) || boxes.some((r) => x > r.x - 0.2 && x < r.x + r.w + 0.2 && z > r.z - 0.2 && z < r.z + r.d + 0.2)).map(([k, x, z]) => `${k} ${x.toFixed(0)},${z.toFixed(0)}`);
  assert.deepEqual(bad, []);
});
test('las paredes de una habitación no se alargan hasta las puertas de la vecina', () => {
  // mismo reparto que usa el decorado: tramos dentro de [0, largo]
  const src = readFileSync(new URL('../src/golpe/mundo/ambiente.js', import.meta.url), 'utf8'), runs = new Function(`${src.match(/export function runs\([\s\S]*?\n(?=\n|export)/)[0].replace('export ', '')}; return runs;`)();
  for (const [len, holes] of [[6, [[1, 2], [8, 9], [14, 15]]], [5, [[-4, -3], [2, 3]]], [7.4, [[2.8, 4.5], [19, 21]]]]) for (const [a, b] of runs(len, holes)) assert.ok(a >= 0 && b <= len && b > a, `${a}-${b} fuera de ${len}`);
});
