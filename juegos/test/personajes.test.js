import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { BAG_OF, OUTFITS } from '../src/golpe/datos/conjuntos.js';
import { CAR_SIZE, PARKED_MIX, TRAFFIC } from '../src/golpe/datos/coches.js';
import { DISTRICTS, onRoad } from '../src/golpe/datos/ciudad.js';
import { BUS_STOPS } from '../src/golpe/datos/servicios.js';

const art = new URL('../src/golpe/arte/', import.meta.url), read = (n) => JSON.parse(readFileSync(new URL(n, art)));
const sheets = read('personaje/hojas.json'), people = read('gente/gente.json');

test('cada conjunto trae sus pasos, sus posturas y su mochila o su bolsa', () => {
  const need = ['f0', 'f1', 'e0', 'e1', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'senala', 'lata', 'bebe', 'movil', 'esp'];
  for (const o of Object.keys(OUTFITS)) {
    for (const n of need) assert.ok(sheets[o][n], `${o} sin ${n}`);
    for (const n of ['lataM', 'espM', 'w0M', 'w5M']) assert.ok(sheets[`${o}-m`][n], `${o} con bolso sin ${n}`);
    assert.ok(['mochila', 'bolso'].includes(BAG_OF[o]));
    for (const f of [o, `${o}-m`]) assert.ok(existsSync(new URL(`personaje/${f}.webp`, art)), f);
  }
  for (const n of ['f0', 'e0', 'w0', 'senala', 'cuclillas']) assert.ok(sheets.uniforme[n]);
});

test('guardias, policía, asalto y vecinos tienen todos sus dibujos dentro de la hoja', () => {
  const walk = ['s', 's0', 's5', 'f0', 'f2', 'f4', 'b0', 'b2', 'b4'], armed = ['s0A', 's2A', 's5A', 'f0A', 'f2A', 'f4A', 'b2A'];
  const civs = Object.keys(people).filter((k) => k.startsWith('civ')); assert.ok(civs.length >= 12);
  for (const k of [...civs, 'guard', 'cop', 'swat']) {
    const d = people[k]; for (const n of [...walk, ...(k.startsWith('civ') ? ['lata', 'movil', 'esp', 'relax', 'mando'] : armed)]) assert.ok(d.poses[n], `${k} sin ${n}`);
    for (const [n, [x, y, w, h]] of Object.entries(d.poses)) assert.ok(x >= 0 && y >= 0 && x + w <= d.W && y + h <= d.H, `${k} ${n} se sale`);
  }
  for (const d of ['beagle', 'jack']) for (let i = 0; i < 18; i++) assert.ok(people.perros.poses[d + i], `${d}${i}`);
});

test('el autobús circula y cada barrio tiene su parada en la acera', () => {
  assert.ok(TRAFFIC.slice(0, 6).some(([m]) => m === 'autobus'), 'también en los móviles');
  for (const [m] of [...TRAFFIC, ...PARKED_MIX]) assert.ok(CAR_SIZE[m], m);
  assert.ok(!TRAFFIC.some(([m]) => m === 'swat'), 'el blindado no va en el tráfico');
  assert.ok(BUS_STOPS.length >= DISTRICTS.length); assert.equal(new Set(BUS_STOPS.map((s) => s.name)).size, BUS_STOPS.length);
  for (const s of BUS_STOPS) { assert.ok(!onRoad(s.x, s.z, 0) || onRoad(s.x, s.z + (s.south ? 1.5 : -1.5), 0) === false, `${s.name} en la calzada`); assert.ok(onRoad(s.x, s.z + (s.south ? -4 : 4), 0), `${s.name} lejos de la calle`); }
});
