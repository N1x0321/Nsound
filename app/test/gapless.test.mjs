// Audio sin freno (prueba): decide cuándo vale la pena precargar y cuándo se puede cambiar de reproductor.
// Solo prueba la decisión; el sonido real y el segundo plano en iPhone se comprueban a mano.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../src/js/00-queue.js');
require('../src/js/01-stores.js');
require('../src/js/00-core.js');
require('../src/js/00-personal.js');
require('../src/js/00-core.js');
require('../src/js/00-personal.js');
const LS = globalThis.LS;

const base = { on: true, audioOnly: true, isYt: true, eqOn: false };

test('precarga solo con el ajuste, canciones de YouTube (solo sonido) y sin ecualizador', () => {
  assert.equal(LS.gaplessWanted(base), true);
  assert.equal(LS.gaplessWanted({ ...base, on: false }), false);
  assert.equal(LS.gaplessWanted({ ...base, audioOnly: false }), false);
  assert.equal(LS.gaplessWanted({ ...base, isYt: false }), false);
  assert.equal(LS.gaplessWanted({ ...base, eqOn: true }), false);
  assert.equal(LS.gaplessWanted(undefined), false);
});

test('solo se cambia a la canción que está cargada y lista en el segundo reproductor', () => {
  const ok = { ...base, standbyReady: true, standbyId: 'abc', itemId: 'abc' };
  assert.equal(LS.gaplessSwap(ok), true);
  assert.equal(LS.gaplessSwap({ ...ok, standbyReady: false }), false);      // aún cargando
  assert.equal(LS.gaplessSwap({ ...ok, itemId: 'otra' }), false);           // la cola cambió: se carga normal
  assert.equal(LS.gaplessSwap({ ...ok, standbyId: null }), false);
  assert.equal(LS.gaplessSwap({ ...ok, eqOn: true }), false);               // con ecualizador no se usa
  assert.equal(LS.gaplessSwap({ ...ok, on: false }), false);
});

// ---- Gusto, 2 días de calendario y seguir donde se dejó (prueba) ----
const DAY = 864e5;
const E = (id, artist, at, frac) => ({ item: { src: 'yt', id, title: id, artist }, artist, at, frac });
test('listenWeight: saltarla resta, acabarla suma, sin dato = 1', () => {
  assert.equal(LS.listenWeight(undefined), 1);
  assert.equal(LS.listenWeight(0.05), 0.2);
  assert.equal(LS.listenWeight(0.2), 0.5);
  assert.equal(LS.listenWeight(0.5), 1);
  assert.equal(LS.listenWeight(0.95), 1.5);
});
test('topArtists pondera por lo que se oyó', () => {
  const now = Date.now();
  const top = LS.topArtists([E('a', 'Skipped', now, 0.05), E('b', 'Skipped', now, 0.05), E('c', 'Loved', now, 1)], 0, 5);
  assert.equal(top[0].artist, 'Loved');
});
test('radioGate: hacen falta 6 canciones y 2 días de calendario', () => {
  const d0 = new Date(2026, 11, 10, 22, 0).getTime();            // 10/dic 22:00
  const hist = ['a', 'b', 'c', 'd', 'e', 'f'].map((x, i) => E(x, 'A' + i, d0 + i * 60e3));
  assert.equal(LS.radioGate(hist, new Date(2026, 11, 11, 9, 0).getTime()).ready, false);   // al día siguiente: no
  assert.equal(LS.radioGate(hist, new Date(2026, 11, 11, 23, 59).getTime()).ready, false);
  const g = LS.radioGate(hist, new Date(2026, 11, 12, 0, 1).getTime());                    // 2 días de calendario después: sí
  assert.equal(g.ready, true);
  assert.equal(new Date(g.readyOn).getDate(), 12);
  assert.equal(LS.radioGate(hist.slice(0, 3), new Date(2026, 11, 20).getTime()).ready, false);   // pocas canciones
  assert.equal(LS.radioGate([], Date.now()).ready, false);
});
test('resumeRecord / resumeUsable', () => {
  const it = { src: 'yt', id: 'x', title: 't' };
  assert.equal(LS.resumeRecord(it, 3, 200, 1), null);              // casi al principio
  assert.equal(LS.resumeRecord(it, 195, 200, 1), null);            // casi al final
  const r = LS.resumeRecord(it, 90.7, 200, 1000);
  assert.deepEqual([r.time, r.duration, r.at], [90, 200, 1000]);
  assert.equal(LS.resumeUsable(r, 1000 + 29 * DAY), true);
  assert.equal(LS.resumeUsable(r, 1000 + 31 * DAY), false);
  assert.equal(LS.resumeUsable(null, 5), false);
});
