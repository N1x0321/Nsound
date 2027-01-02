// La tienda del búnker: todo lo que se vende existe, cuesta, se explica y se nota.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAR_SIZE } from '../src/golpe/datos/coches.js';
import { SHOP, tagOf } from '../src/golpe/datos/tienda.js';

const src = (n) => readFileSync(new URL(`../src/golpe/${n}`, import.meta.url), 'utf8');
const shop = Object.fromEntries(SHOP.map((s) => [s.id, s]));

test('cada pieza tiene precio, explicación y nombre de compra propio', () => {
  const tags = new Set();
  for (const s of SHOP) {
    assert.ok(s.name && s.hint, s.id);
    for (const [id, it] of Object.entries(s.items)) {
      assert.ok(Number.isInteger(it.price) && it.price >= 0, `${id} sin precio`); assert.ok(it.note?.length > 10, `${id} sin explicación`); assert.ok(it.name || it.model, `${id} sin nombre`);
      const tag = tagOf(s, id); assert.ok(!tags.has(tag), `${tag} repetido`); tags.add(tag);
    }
  }
});
test('siempre hay algo gratis con lo que empezar', () => {
  for (const id of ['armas', 'acabados', 'panuelos']) assert.ok(Object.values(shop[id].items).some((i) => i.price === 0), id);
});
test('cada pieza tiene su modelo en tres dimensiones', () => {
  const code = src('mundo/escaparate.js');
  for (const id of [...Object.keys(shop.armas.items), ...Object.keys(shop.equipo.items)]) assert.match(code, new RegExp(`^  ${id}\\(o`, 'm'), `${id} sin modelo`);
  for (const id of Object.keys(shop.panuelos.items)) assert.match(code, new RegExp(`\\b${id}: '#`), `pañuelo ${id} sin tela`);
  for (const [id, r] of Object.entries(shop.vehiculos.items)) assert.ok(CAR_SIZE[r.model], `${id} sin medidas`);
});
test('cada mejora cambia algo en la partida', () => {
  const rules = ['partida', 'tiros', 'entorno', 'gente', 'acciones', 'dibujo'].map((n) => src(`motor/${n}.js`)).join('\n');
  for (const id of Object.keys(shop.equipo.items)) assert.match(rules, new RegExp(`has\\('${id}'\\)`), `${id} no hace nada`);
});
test('el expositor está en el arsenal del búnker', () => {
  assert.match(src('datos/planos.js') + src('datos/refugio.js') + src('datos/interiores.js') + src('datos/muebles.js'), /expositor/); assert.match(src('mundo/objetos/tienda.js'), /^ {2}expositor\(o\)/m);
});
