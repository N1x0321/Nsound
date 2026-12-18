// Audio sin freno (prueba): decide cuándo vale la pena precargar y cuándo se puede cambiar de reproductor.
// Solo prueba la decisión; el sonido real y el segundo plano en iPhone se comprueban a mano.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../src/js/00-queue.js');
require('../src/js/01-stores.js');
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
