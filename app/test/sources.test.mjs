import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../src/js/00-core.js');
require('../src/js/00-catalog.js');
require('../src/js/00-sources.js');
const LS = globalThis.LS;

test('canciones sin letra: se añade arriba, sin repetidas y con máximo', () => {
  let l = [];
  l = LS.addMissingLyric(l, { key: 'yt:a', artist: 'A', title: 'Uno' });
  l = LS.addMissingLyric(l, { key: 'yt:b', artist: 'B', title: 'Dos' });
  l = LS.addMissingLyric(l, { key: 'yt:a', artist: 'A', title: 'Uno' });
  assert.deepEqual(l.map((e) => e.key), ['yt:a', 'yt:b']);
  for (let i = 0; i < 150; i++) l = LS.addMissingLyric(l, { key: 'k' + i, title: 't' });
  assert.equal(l.length, 100);
  assert.equal(LS.addMissingLyric(l, { title: 'sin clave' }), l);
});

test('canciones sin letra: si aparece la letra, se quita; lista rota se arregla', () => {
  assert.deepEqual(LS.removeMissingLyric([{ key: 'a' }, { key: 'b' }], 'a'), [{ key: 'b' }]);
  assert.deepEqual(LS.normalizeMissingLyrics('roto'), []);
  assert.deepEqual(LS.normalizeMissingLyrics([null, { key: '' }, { key: 'x', artist: 5 }]), [{ key: 'x', artist: '5', title: '' }]);
});

test('comprobaciones: todas bien con respuestas válidas, y una caída no para a las demás', async () => {
  const lyric = JSON.stringify([{ id: 1, syncedLyrics: '[00:01.00] hola\n[00:05.00] adiós', plainLyrics: 'hola\nadiós', duration: 355 }]);
  const radio = JSON.stringify({ contents: { singleColumnMusicWatchNextResultsRenderer: {} } });
  const io = {
    fetchText: async (url) => { if (url.includes('lrclib')) return lyric; if (url.includes('youtube.com/results')) throw new Error('HTTP 429'); return '{}'; },
    postJson: async () => radio,
  };
  const seen = [];
  const rows = await LS.runSourceChecks(io, (r) => seen.push(r.id), (() => { let t = 0; return () => (t += 10); })());
  assert.deepEqual(rows.map((r) => r.id), ['yt', 'ytm', 'radio', 'lyrics', 'mb']);
  assert.deepEqual(seen, rows.map((r) => r.id));
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(by.yt.ok, false); assert.match(by.yt.info, /429/);
  assert.equal(by.ytm.ok, false);
  assert.equal(by.radio.ok, false);
  assert.equal(by.lyrics.ok, true); assert.match(by.lyrics.info, /sincronizada/);
  assert.equal(by.mb.ok, false);
  assert.ok(rows.every((r) => r.ms === 10));
});
