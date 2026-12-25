import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../src/js/00-core.js');
const LS = globalThis.LS;

// Misma forma que la respuesta real de YouTube Music al buscar «listas destacadas»
const item = (id, title, author, n, url) => ({ musicResponsiveListItemRenderer: {
  navigationEndpoint: { browseEndpoint: { browseId: id } },
  flexColumns: [
    { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: title }] } } },
    { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: author }, { text: ' • ' }, { text: n + ' canciones' }] } } },
  ],
  thumbnail: { musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: 'https://yt3.example/small' }, { url: url || 'https://yt3.example/big' }] } } },
} });
const resp = (...items) => ({ contents: { tabbedSearchResultsRenderer: { tabs: [{ tabRenderer: { content: { sectionListRenderer: { contents: [{ musicShelfRenderer: { contents: items } }] } } } }] } } });

test('parseYtmPlaylists: lee título, nº de canciones, portada y si es oficial', () => {
  const r = LS.parseYtmPlaylists(resp(item('VLRDCLAK5uy_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'Éxitos de Reggaeton 2026', 'YouTube Music', 50), item('VLPLbbbbbbbbbbbbbbbbbb', 'Mi lista', 'Pepe', 12)));
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { id: 'VLRDCLAK5uy_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', title: 'Éxitos de Reggaeton 2026', count: 50, art: 'https://yt3.example/big', official: true });
  assert.equal(r[1].official, false);
});
test('parseYtmPlaylists: sin repetidos, sin ids que no son listas y con basura no falla', () => {
  const dup = item('VLRDCLAK5uy_cccccccccccccc', 'A', 'YouTube Music', 5);
  assert.equal(LS.parseYtmPlaylists(resp(dup, dup)).length, 1);
  assert.equal(LS.parseYtmPlaylists(resp(item('UCxxxxxxxxxxxxxxxxxxxxxxxxx', 'Artista', 'YouTube Music', 1))).length, 0);
  assert.deepEqual(LS.parseYtmPlaylists('no es json'), []);
  assert.deepEqual(LS.parseYtmPlaylists(null), []);
});
test('parseYtmPlaylists: la portada solo se acepta por https', () => {
  const r = LS.parseYtmPlaylists(resp(item('VLRDCLAK5uy_dddddddddddddd', 'B', 'YouTube Music', 3, 'http://inseguro.example/x')));
  assert.equal(r[0].art, '');
});
test('pickOfficialPlaylists: solo oficiales, sin repetir y repartidas entre búsquedas', () => {
  const o = (id) => ({ id, title: id, official: true }), u = (id) => ({ id, title: id, official: false });
  const picked = LS.pickOfficialPlaylists([[u('x'), o('a1'), o('a2'), o('a3')], [o('b1'), o('a1')], []], 4);
  assert.deepEqual(picked.map((p) => p.id), ['a1', 'b1', 'a2', 'a3']);
  assert.deepEqual(LS.pickOfficialPlaylists([[u('x')]], 3), []);
  assert.deepEqual(LS.pickOfficialPlaylists(null, 3), []);
});
