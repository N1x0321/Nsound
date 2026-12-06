import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
require('../src/js/00-core.js');
require('../src/js/00-import.js');
require('../src/js/00-catalog.js');
require('../src/js/00-queue.js');
require('../src/js/00-personal.js');
require('../src/js/00-media.js');
require('../src/js/01-stores.js');
const LS = globalThis.LS;

// Mismos 21 casos que tools/test_title_regex.py, MetadataMatcherTests.swift y MetadataMatcherTests.cs
const CASES = [
  ['Song Name (Official Video)', 'Song Name', [], 'original'],
  ['Song Name [Official Music Video] [4K]', 'Song Name', [], 'original'],
  ['Song Name (Lyrics)', 'Song Name', [], 'original'],
  ['Song Name - Official Audio', 'Song Name', [], 'original'],
  ['Song Name (2011 Remaster)', 'Song Name', [], 'original'],
  ['Song Name - Remastered 2009', 'Song Name', [], 'original'],
  ['Song Name - 2015 Remaster', 'Song Name', [], 'original'],
  ['Song Name (feat. Artist B)', 'Song Name', ['Artist B'], 'original'],
  ['Song Name ft. Artist B & Artist C', 'Song Name', ['Artist B', 'Artist C'], 'original'],
  ['Song Name (feat. Artist B) [Official Video]', 'Song Name', ['Artist B'], 'original'],
  ['Song Name (Artist X Remix)', 'Song Name', [], 'remix'],
  ['Song Name - Club Mix', 'Song Name', [], 'remix'],
  ['Song Name (Live at Wembley)', 'Song Name', [], 'live'],
  ['Song Name - En Vivo', 'Song Name', [], 'live'],
  ['Song Name (Acoustic Version)', 'Song Name', [], 'acoustic'],
  ['Song Name (Radio Edit)', 'Song Name', [], 'edit'],
  ['Song Name (feat. B) (Live) [HD]', 'Song Name', ['B'], 'live'],
  ['Livewire', 'Livewire', [], 'original'],
  ['Remix Culture', 'Remix Culture', [], 'original'],
  ['Bailando con Lobos', 'Bailando con Lobos', [], 'original'],
  ['Señorita (Video Oficial)', 'Señorita', [], 'original'],
];

test('limpieza de títulos: 21 casos borde', () => {
  for (const [raw, title, featuring, version] of CASES)
    assert.deepEqual(LS.cleanTitle(raw), { title, featuring, version }, raw);
});

test('adivinar artista y título de un vídeo', () => {
  assert.deepEqual(LS.guessTrack('Queen - Bohemian Rhapsody (Official Video Remastered)', 'Queen Official'), { artist: 'Queen', title: 'Bohemian Rhapsody' });
  assert.deepEqual(LS.guessTrack('Love of My Life', 'Queen Official'), { artist: 'Queen', title: 'Love of My Life' });
  assert.deepEqual(LS.guessTrack('Blinding Lights (Official Audio)', 'TheWeekndVEVO'), { artist: 'TheWeeknd', title: 'Blinding Lights' });
  assert.deepEqual(LS.guessTrack('Song', 'Artist - Topic'), { artist: 'Artist', title: 'Song' });
});

test('duraciones', () => {
  assert.equal(LS.parseLength('3:25'), 205);
  assert.equal(LS.parseLength('1:02:03'), 3723);
  assert.equal(LS.parseLength('EN DIRECTO'), 0);
  assert.equal(LS.parseLength(null), 0);
  assert.equal(LS.formatTime(205), '3:25');
  assert.equal(LS.formatTime(3723), '1:02:03');
  assert.equal(LS.formatTime(NaN), '0:00');
});

const HTML = `<html><script>var ytInitialData = {"contents":{"list":[
  {"videoRenderer":{"videoId":"abcdefghijk","title":{"runs":[{"text":"Canción uno"}]},
    "ownerText":{"runs":[{"text":"Canal A"}]},"lengthText":{"simpleText":"3:25"},"publishedTimeText":{"simpleText":"hace 5 d"}}},
  {"shelf":{"items":[{"videoRenderer":{"videoId":"ABC_def-123","title":{"simpleText":"Directo"},
    "longBylineText":{"runs":[{"text":"Canal B"}]}}}]}},
  {"videoRenderer":{"videoId":"abcdefghijk","title":{"runs":[{"text":"Duplicado"}]}}},
  {"videoRenderer":{"videoId":"malo","title":{"runs":[{"text":"Id inválido"}]}}}
]}};</script></html>`;

test('análisis de resultados de YouTube', () => {
  const r = LS.parseYouTube(HTML);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { id: 'abcdefghijk', title: 'Canción uno', channel: 'Canal A', duration: 205, published: 'hace 5 d' });
  assert.equal(r[1].channel, 'Canal B');
  assert.equal(LS.isLive(r[1]), true);
  assert.deepEqual(LS.parseYouTube('<html></html>'), []);
  assert.deepEqual(LS.parseYouTube('var ytInitialData = {roto};</script>'), []);
  assert.equal(LS.isValidVideoId("');alert(1)//"), false);
});

test('URL de búsqueda con filtros', () => {
  assert.equal(LS.searchUrl(' rock ', {}), 'https://www.youtube.com/results?search_query=rock');
  assert.ok(LS.searchUrl('rock', { videosOnly: true }).endsWith('&sp=EgIQAQ%3D%3D'));
  assert.ok(LS.searchUrl('rock', { thisWeek: true }).endsWith('&sp=EgQIAxAB'));
});

test('filtro música / vídeo', () => {
  const v = (title, duration) => ({ id: 'abcdefghijk', title, duration });
  const cases = [
    ['Queen - Love of My Life', 217, true, true],
    ['Queen - Love of My Life (Official Audio)', 217, true, false],
    ['Queen - Love of My Life (Lyrics)', 217, true, false],
    ['Piano tutorial: Love of My Life', 300, false, true],
    ['Best rock mix 2026', 300, false, true],
    ['Remix Culture - DJ Snake', 200, true, true],
    ['Rock hits - 2 hours', 7200, false, true],
    ['Álbum completo de rock', 300, false, false],
    ['Cómo tocar la canción', 300, false, true],
    ['Canción larga', 900, false, true],
    ['Directo permanente', 0, false, false],
  ];
  for (const [title, d, song, video] of cases) {
    assert.equal(LS.isSong(v(title, d)), song, 'canción: ' + title);
    assert.equal(LS.isVideo(v(title, d)), video, 'vídeo: ' + title);
  }
});

test('mezcla de estanterías', () => {
  const V = (id, title, duration) => ({ id: id.padEnd(11, 'x'), title, duration });
  const a = [V('a1', 'Velada combate', 600), V('a2', 'Directo', 0), V('a3', 'Resumen', 900)];
  const b = [V('b1', 'Serie tráiler', 120), V('a1', 'Velada combate', 600), V('b2', 'Short', 20), V('b3', 'Canción (Official Audio)', 200)];
  assert.deepEqual(LS.mergeShelf([a, b], 10).map((x) => x.id), ['a1xxxxxxxxx', 'b1xxxxxxxxx', 'a3xxxxxxxxx']);
  assert.equal(LS.mergeShelf([a, b], 1).length, 1);
  assert.deepEqual(LS.mergeShelf([], 5), []);
  assert.ok(LS.SHELVES.length >= 5 && LS.SHELVES.every((s) => s.queries.length > 0));
});

test('letras sincronizadas', () => {
  const lines = LS.parseLrc('[00:12.50] Hola\n[ar: Artista]\n[01:02.5][00:05] Coro\nsin marca\n[00:20:30]Fin');
  assert.equal(lines.length, 4);
  assert.deepEqual(lines[0], { time: 5, text: 'Coro' });
  assert.equal(lines[1].time, 12.5);
  assert.ok(Math.abs(lines[2].time - 20.3) < 1e-9);
  assert.equal(lines[3].time, 62.5);
  const l = LS.parseLrc('[00:05] a\n[00:10] b\n[00:15] c');
  assert.deepEqual([2, 5, 14.9, 999].map((p) => LS.lyricIndexAt(l, p)), [-1, 0, 1, 2]);

  const json = [{ duration: 200, plainLyrics: 'solo texto', syncedLyrics: null },
    { duration: 260, plainLyrics: 'x', syncedLyrics: '[00:01.00] lejos' },
    { duration: 201, plainLyrics: 'x', syncedLyrics: '[00:01.00] cerca' }];
  const best = LS.pickLyrics(json, 200);
  assert.equal(best.synced, true);
  assert.equal(best.lines[0].text, 'cerca');
  const plain = LS.pickLyrics([{ duration: 200, plainLyrics: 'uno\ndos' }], 200);
  assert.equal(plain.synced, false);
  assert.equal(plain.lines.length, 2);
  assert.equal(LS.pickLyrics('[]', 200), null);
  assert.equal(LS.pickLyrics('no es json', 200), null);
});

test('ecualizador: ajustes predefinidos', () => {
  assert.equal(LS.EQ_LABELS.length, 10);
  for (const [name, bands] of Object.entries(LS.EQ_PRESETS)) {
    assert.equal(bands.length, 10, name);
    assert.ok(bands.every((b) => b >= -12 && b <= 12), name);
    assert.equal(LS.eqMatch(bands), name);
  }
  assert.equal(LS.eqMatch([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), LS.EQ_CUSTOM);
});

test('bloqueo de anuncios', () => {
  const cases = [
    ['https://googleads.g.doubleclick.net/pagead/id', true],
    ['https://www.youtube.com/pagead/adview?x=1', true],
    ['https://www.youtube.com/api/stats/ads?ver=2', true],
    ['https://www.youtube.com/iframe_api', false],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', false],
    ['https://rr1---sn-abc.googlevideo.com/videoplayback?id=1', false],
    ['https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg', false],
    ['https://notdoubleclick.net.example.com/x', false],
    ['no es una url', false],
  ];
  for (const [url, blocked] of cases) assert.equal(LS.isAdUrl(url), blocked, url);
});

// ---------- Almacenamiento ----------
function fakeStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
}

test('ajustes: se corrigen valores fuera de rango y archivos rotos', () => {
  const st = fakeStorage();
  const s = LS.createStores(st);
  assert.equal(s.settings.get().volume, 80);
  assert.equal(s.settings.get().adBlock, true);
  s.settings.set({ eqEnabled: true, eqBands: [30, -30, 1.4, NaN], volume: 250, eqPreset: 'No existe' });
  const again = LS.createStores(st).settings.get();
  assert.equal(again.eqEnabled, true);
  assert.deepEqual(again.eqBands, [12, -12, 1, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(again.volume, 100);
  assert.equal(again.eqPreset, LS.EQ_CUSTOM);
  assert.equal(LS.createStores(fakeStorage({ 'ls.settings': '{ roto' })).settings.get().volume, 80);
});

test('ajustes: el modo ligero empieza apagado y se guarda', () => {
  const st = fakeStorage();
  assert.equal(LS.createStores(st).settings.get().lite, false);
  LS.createStores(st).settings.set({ lite: true });
  assert.equal(LS.createStores(st).settings.get().lite, true);
  assert.equal(LS.createStores(fakeStorage({ 'ls.settings': '{"lite":"si"}' })).settings.get().lite, false);
});

test('biblioteca, listas y descargas se guardan y se recuperan', () => {
  const st = fakeStorage();
  const item = { src: 'yt', id: 'abcdefghijk', title: 'Canción', sub: 'Canal', duration: 205, thumb: 'x', extra: 'se descarta' };
  const s = LS.createStores(st);
  assert.equal(s.library.toggle(item), true);
  assert.equal(LS.createStores(st).library.has(item), true);
  assert.equal(LS.createStores(st).library.items()[0].extra, undefined);
  assert.equal(s.library.toggle(item), false);

  const p = s.playlists.create('  Favoritas  ');
  assert.equal(p.name, 'Favoritas');
  assert.equal(s.playlists.toggle(p.id, item), true);
  assert.equal(LS.createStores(st).playlists.has(p.id, item), true);
  assert.equal(s.playlists.toggle(p.id, item), false);
  assert.equal(s.playlists.toggle('no-existe', item), false);
  s.playlists.remove(p.id);
  assert.equal(LS.createStores(st).playlists.all().length, 0);

  s.downloads.add({ id: 'v1', title: 'Vídeo', url: 'https://x/y.mp4', bytes: 5 });
  assert.equal(LS.createStores(st).downloads.find('v1').bytes, 5);
  s.downloads.remove('v1');
  assert.equal(LS.createStores(st).downloads.all().length, 0);
});

test('caché con caducidad: guarda, caduca y se limita', () => {
  const m = new Map();
  const st = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  let t = 1000;
  const c = LS.createCache(st, { ttl: 100, max: 3, now: () => t });
  c.set('a', [1]);
  assert.deepEqual(c.get('a'), [1]);
  assert.deepEqual(LS.createCache(st, { ttl: 100, now: () => t }).get('a'), [1]);   // sobrevive a reabrir la app
  t += 101;
  assert.equal(c.get('a'), undefined);                                               // caducada
  t += 1; c.set('b', 1); t += 1; c.set('c', 2); t += 1; c.set('d', 3); t += 1; c.set('e', 4);
  assert.equal(c.size(), 3);                                                         // máximo 3: se van las más antiguas
  assert.equal(c.get('b'), undefined);
  assert.equal(c.get('e'), 4);
  c.set('grande', 'x'.repeat(90000));
  assert.equal(c.get('grande'), undefined);                                          // nada enorme
  assert.equal(LS.createCache(st, {}).get('zzz'), undefined);
  m.set('ls.cache', '{ roto');
  assert.equal(LS.createCache(st, {}).size(), 0);                                    // archivo roto: se ignora
});

test('diagnóstico de páginas de YouTube sin vídeos', () => {
  assert.match(LS.diagnoseYouTube(''), /vacía/);
  assert.match(LS.diagnoseYouTube('<a href="https://consent.youtube.com/m">'), /consentimiento/);
  assert.match(LS.diagnoseYouTube('<p>Our systems have detected unusual traffic</p>'), /robot/);
  assert.match(LS.diagnoseYouTube('<html>nada</html>'), /otro formato/);
  assert.match(LS.diagnoseYouTube('var ytInitialData = {};'), /sin vídeos/);
});

test('ajustes: estilo Nsound por defecto, Clásico se conserva y lo raro se corrige', () => {
  const m = new Map();
  const st = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  const s = LS.createStores(st);
  assert.equal(s.settings.get().look, 'nsound');
  s.settings.set({ look: 'clasico' });
  assert.equal(LS.createStores(st).settings.get().look, 'clasico');
  assert.equal(LS.normalizeSettings({ look: 'raro' }).look, 'nsound');
  for (const [id, name, bg, accent] of LS.LOOKS) {
    assert.equal(LS.normalizeSettings({ look: id }).look, id);
    assert.match(bg, /^#[0-9a-f]{6}$/i); assert.match(accent, /^#[0-9a-f]{6}$/i); assert.ok(name);
  }
  assert.equal(new Set(LS.LOOKS.map((l) => l[0])).size, LS.LOOKS.length);
});

test('YouTube Music: canciones con artista, álbum, duración y carátula', () => {
  const song = (id, title, parts, art) => ({ musicResponsiveListItemRenderer: {
    playlistItemData: { videoId: id },
    thumbnail: { musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/x=w60-h60-l90-rj' }, { url: art }] } } },
    flexColumns: [
      { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: title }] } } },
      { musicResponsiveListItemFlexColumnRenderer: { text: { runs: parts.flatMap((t, i) => (i ? [{ text: ' • ' }, { text: t }] : [{ text: t }])) } } },
    ] } });
  const json = { contents: { tabbedSearchResultsRenderer: { tabs: [{ tabRenderer: { content: { sectionListRenderer: { contents: [
    { musicShelfRenderer: { contents: [
      song('BSTsnWoslP4', 'Bohemian Rhapsody', ['Queen', 'A Night At The Opera', '5:55'], 'https://lh3.googleusercontent.com/abc=w226-h226-l90-rj'),
      song('2iyV1rsnCzQ', 'Single suelto', ['Artista', '3:30'], ''),
      song('malo', 'Id inválido', ['X', '1:00'], ''),
      song('BSTsnWoslP4', 'Repetida', ['Queen', '5:55'], ''),
    ] } }] } } } }] } } };
  const r = LS.parseYtMusic(JSON.stringify(json));
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { id: 'BSTsnWoslP4', title: 'Bohemian Rhapsody', channel: 'Queen', album: 'A Night At The Opera', duration: 355, art: 'https://lh3.googleusercontent.com/abc=w544-h544' });
  assert.equal(r[1].album, ''); assert.equal(r[1].duration, 210); assert.equal(r[1].art, '');
  assert.deepEqual(LS.parseYtMusic('{ roto'), []);
  assert.deepEqual(LS.parseYtMusic('{}'), []);
  const body = JSON.parse(LS.musicSearchBody('  queen '));
  assert.equal(body.query, 'queen'); assert.equal(body.params, LS.MUSIC_SONGS_PARAMS); assert.equal(body.context.client.clientName, 'WEB_REMIX');
  assert.equal(LS.genreQuery('Éxitos', 2026), 'éxitos 2026'); assert.equal(LS.genreQuery('Lo-fi', 2026), 'lofi'); assert.equal(LS.genreQuery('Otro', 2026), 'Otro');
  for (const g of LS.GENRES) assert.ok(LS.genreQuery(g, 2026).length > 2, g);
});

test('importar: enlaces válidos y rechazos claros', () => {
  const p = LS.parseImportLink;
  assert.deepEqual([p('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x').service, p('https://open.spotify.com/intl-es/track/3zOYmiNOuyDL0ClxJcEJ0T').kind], ['spotify', 'track']);
  assert.equal(p('https://open.spotify.com/artist/06HL4z0CvFAxyc27GXpf02').fetchUrl, 'https://open.spotify.com/embed/artist/06HL4z0CvFAxyc27GXpf02');
  assert.match(p('https://open.spotify.com/album/abc1234567890').error, /álbumes/);
  assert.equal(p('https://www.deezer.com/es/playlist/1313621735').fetchUrl, 'https://api.deezer.com/playlist/1313621735');
  assert.match(p('https://www.deezer.com/es/artist/27').fetchUrl, /\/artist\/27\/top/);
  assert.equal(p('https://youtu.be/dQw4w9WgXcQ').kind, 'track');
  assert.equal(p('https://www.youtube.com/playlist?list=PLabcdef123456').kind, 'playlist');
  assert.match(p('https://www.youtube.com/@canal').error, /canales/);
  assert.equal(p('https://music.apple.com/es/playlist/x/pl.abc').kind, 'playlist');
  assert.match(p('https://music.apple.com/es/album/x/123').error, /álbumes/);
  assert.equal(p('https://soundcloud.com/forss/flickermood').kind, 'track');
  assert.match(p('https://soundcloud.com/forss/sets/s').error, /SoundCloud/);
  assert.match(p('hola').error, /enlace/);
  assert.match(p('https://example.com/x').error, /no compatible/);
  assert.match(p('javascript:alert(1)').error, /enlace/);
});

test('importar: lectura de Spotify, Deezer, YouTube y SoundCloud', () => {
  const sp = '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: { state: { data: { entity: { name: 'Mi lista', trackList: [{ title: 'A', subtitle: 'X' }, { title: 'A', subtitle: 'X' }, { title: 'B', subtitle: 'Y' }] } } } } } }) + '</script>';
  const r = LS.parseImported({ service: 'spotify', kind: 'playlist' }, sp);
  assert.equal(r.name, 'Mi lista'); assert.deepEqual(r.tracks, [{ title: 'A', artist: 'X' }, { title: 'B', artist: 'Y' }]);
  const dz = LS.parseImported({ service: 'deezer', kind: 'playlist' }, JSON.stringify({ title: 'L', tracks: { data: [{ title: 'T', artist: { name: 'Z' } }] } }));
  assert.deepEqual(dz.tracks, [{ title: 'T', artist: 'Z' }]);
  const yt = 'var ytInitialData = ' + JSON.stringify({ a: { playlistHeaderRenderer: { title: { simpleText: 'PL' } }, b: [{ playlistVideoRenderer: { title: { runs: [{ text: 'Song' }] }, shortBylineText: { runs: [{ text: 'Band - Topic' }] } } }] } }) + ';</script>';
  assert.deepEqual(LS.parseImported({ service: 'youtube', kind: 'playlist' }, yt), { name: 'PL', tracks: [{ title: 'Song', artist: 'Band' }] });
  assert.deepEqual(LS.parseImported({ service: 'soundcloud', kind: 'track' }, JSON.stringify({ title: 'Flickermood by Forss', author_name: 'Forss' })).tracks, [{ title: 'Flickermood', artist: 'Forss' }]);
  assert.deepEqual(LS.parseImported({ service: 'spotify', kind: 'track' }, 'basura').tracks, []);
  assert.equal(LS.parseImported({ service: 'deezer', kind: 'playlist' }, JSON.stringify({ title: 'L', tracks: { data: Array.from({ length: 700 }, (_, i) => ({ title: 't' + i, artist: { name: 'a' } })) } })).tracks.length, LS.IMPORT_MAX);
});

test('importar: elegir la canción correcta', () => {
  const res = [{ title: 'Loser (Live)', channel: 'Otro grupo' }, { title: 'Loser', channel: 'Tame Impala' }];
  assert.equal(LS.pickImportMatch({ title: 'Loser', artist: 'Tame Impala' }, res), res[1]);
  assert.equal(LS.pickImportMatch({ title: 'Inexistente', artist: 'Nadie' }, res), null);
});

test('cola: añadir, quitar, mover y vaciar', () => {
  const k = (n) => ({ key: 'k' + n });
  const q = [k(1), k(2), k(3)];
  let r = LS.queueAdd(q, 0, k(9), 'next');
  assert.deepEqual(r.queue.map((x) => x.key), ['k1', 'k9', 'k2', 'k3']); assert.equal(r.index, 0);
  r = LS.queueAdd(r.queue, 0, k(9), 'end');                       // ya estaba: se mueve, sin duplicados
  assert.deepEqual(r.queue.map((x) => x.key), ['k1', 'k2', 'k3', 'k9']);
  r = LS.queueAdd(q, 1, k(1), 'next');                            // una anterior que se vuelve a pedir: pasa a continuación
  assert.deepEqual(r.queue.map((x) => x.key), ['k2', 'k1', 'k3']); assert.equal(r.index, 0);
  assert.deepEqual(LS.queueAdd(q, 1, k(2), 'end').queue.map((x) => x.key), ['k1', 'k2', 'k3']);   // la actual no se duplica
  assert.deepEqual(LS.queueAdd([], -1, k(5), 'next'), { queue: [k(5)], index: 0 });
  r = LS.queueRemove(q, 1, 0); assert.deepEqual([r.queue.length, r.index], [2, 0]);   // quitar una anterior reajusta el índice
  assert.equal(LS.queueRemove(q, 1, 1).queue.length, 3);          // la actual no se quita
  assert.deepEqual(LS.queueMove(q, 0, 2, -1).queue.map((x) => x.key), ['k1', 'k3', 'k2']);
  assert.deepEqual(LS.queueMove(q, 0, 1, -1).queue.map((x) => x.key), ['k1', 'k2', 'k3']);        // no pasa por encima de la actual
  assert.deepEqual(LS.queueClearUpcoming(q, 1).queue.map((x) => x.key), ['k1', 'k2']);
});

test('pantalla de bloqueo: artista, álbum y carátula limpios', () => {
  const m = LS.mediaMeta({ src: 'yt', title: 'Q Hubo Amor', artist: 'Ovy On The Drums', sub: 'Ovy On The Drums · Q Hubo Amor (Medellín)', thumb: 'https://lh3.googleusercontent.com/x=w544-h544' });
  assert.deepEqual([m.title, m.artist, m.album, m.artwork[0].sizes], ['Q Hubo Amor', 'Ovy On The Drums', 'Q Hubo Amor (Medellín)', '544x544']);
  const v = LS.mediaMeta({ src: 'yt', title: 'Video', artist: 'Canal - Topic', sub: 'Canal - Topic', thumb: 'https://i.ytimg.com/vi/abc/mqdefault.jpg' });
  assert.deepEqual([v.artist, v.album, v.artwork[0].sizes], ['Canal', '', '320x180']);
  assert.deepEqual(LS.mediaMeta({ title: 'x', thumb: 'http://inseguro/x.jpg' }).artwork, []);
  assert.equal(LS.mediaMeta(null).title, '');
  assert.deepEqual(LS.mediaPosition(5, 100), { duration: 100, position: 5, playbackRate: 1 });
  assert.equal(LS.mediaPosition(5, 0), null);
  assert.equal(LS.mediaPosition(500, 100).position, 100);
  assert.equal(LS.mediaPosition(NaN, 100), null);
});

test('color de la carátula y pulso', () => {
  const solid = (r, g, b, n = 50) => Array.from({ length: n }, () => [r, g, b, 255]).flat();
  assert.ok(Math.abs(LS.coverColor(solid(220, 20, 20)).h - 0) <= 1 || LS.coverColor(solid(220, 20, 20)).h >= 359);
  assert.ok(Math.abs(LS.coverColor(solid(20, 40, 220)).h - 232) <= 8);
  assert.equal(LS.coverColor(solid(128, 128, 128)).h, null);                 // gris: sin color
  assert.equal(LS.coverColor(solid(5, 5, 5)).h, null);                       // casi negro (barras): sin color
  const mix = [...solid(20, 200, 40, 40), ...solid(120, 120, 120, 200), ...solid(0, 0, 0, 200)];
  const c = LS.coverColor(mix);
  assert.ok(c.h > 100 && c.h < 140 && c.s >= 40 && c.s <= 85 && c.l >= 28 && c.l <= 44, JSON.stringify(c));   // domina el verde
  assert.equal(LS.coverColor([]).h, null);
  for (let t = 0; t < 10; t += 0.37) { const e = LS.pulseAt(t, 7); assert.ok(e >= 0 && e <= 1); }
  assert.equal(LS.pulseAt(1.23, 5), LS.pulseAt(1.23, 5));                    // estable por canción
  assert.equal(LS.normalizeSettings({}).reactive, true);
  assert.equal(LS.normalizeSettings({ reactive: false }).reactive, false);
});

test('importar desde archivo: CSV de Exportify, JSON de Spotify y texto', () => {
  const csv = 'Track URI,Track Name,Album Name,Artist Name(s),Release Date\n' +
    'spotify:track:1,"Hola, mundo",A,"Artista Uno;Artista Dos",2020\nspotify:track:2,Segunda,B,Otro,2021\nspotify:track:2,Segunda,B,Otro,2021\n';
  const r = LS.parseImportFile('Mi lista.csv', csv);
  assert.equal(r.playlists[0].name, 'Mi lista');
  assert.deepEqual(r.playlists[0].tracks, [{ title: 'Hola, mundo', artist: 'Artista Uno' }, { title: 'Segunda', artist: 'Otro' }]);
  const json = JSON.stringify({ playlists: [{ name: 'Rock', items: [{ track: { trackName: 'T1', artistName: 'A1' } }, { track: null }, { track: { trackName: 'T2', artistName: 'A2' } }] }, { name: 'Vacía', items: [] }] });
  const j = LS.parseImportFile('Playlist1.json', json);
  assert.equal(j.playlists.length, 1); assert.equal(j.playlists[0].tracks.length, 2);
  const t = LS.parseImportFile('x.txt', 'Queen - Bohemian Rhapsody\nAC/DC - Back In Black\n');
  assert.deepEqual(t.playlists[0].tracks[0], { title: 'Bohemian Rhapsody', artist: 'Queen' });
  assert.ok(LS.parseImportFile('x.txt', 'hola\nadiós').error);
  assert.ok(LS.parseImportFile('x.json', '{ roto').error);
  const big = 'Track Name,Artist Name(s)\n' + Array.from({ length: 900 }, (_, i) => `Canción ${i},Artista ${i % 7}`).join('\n');
  const b = LS.parseImportFile('grande.csv', big);
  assert.equal(b.playlists[0].tracks.length, 500); assert.equal(b.playlists[0].total, 900); assert.equal(LS.IMPORT_MAX, 500);
});

test('lista: añadir varias de una vez sin repetir', () => {
  const mem = {}; const storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const st = LS.createStores(storage);
  const p = st.playlists.create('X');
  const mk = (n) => ({ src: 'yt', id: 'id' + n, title: 't' + n, artist: 'a', sub: 'a', duration: 100, thumb: '', kind: 'track', key: 'yt:id' + n });
  assert.equal(st.playlists.addMany(p.id, [mk(1), mk(2), mk(2)]), 2);
  assert.equal(st.playlists.addMany(p.id, [mk(2), mk(3)]), 1);
  assert.equal(st.playlists.find(p.id).items.length, 3);
  assert.equal(st.playlists.addMany('nope', [mk(9)]), 0);
});

test('copia de la biblioteca: exportar, restaurar y limpiar', () => {
  const it = (n, extra) => Object.assign({ src: 'yt', id: 'id' + n, title: 'Tema ' + n, sub: 'A · B', duration: 120, thumb: 'https://i.ytimg.com/x.jpg', artist: 'A', kind: 'track' }, extra);
  const b = LS.buildBackup([it(1), it(2), { src: 'xx', id: 'malo', title: 't' }], [{ name: 'Mi lista', items: [it(3)] }], new Date('2026-11-12T10:00:00Z'));
  assert.equal(b.library.length, 2); assert.equal(b.playlists[0].items.length, 1); assert.equal(b.nsound, 1);
  assert.equal(LS.backupFileName(new Date('2026-11-12T10:00:00Z')), 'nsound-biblioteca-2026-11-12.json');
  const back = LS.parseBackup(JSON.stringify(b));
  assert.deepEqual([back.library.length, back.playlists.length, back.playlists[0].name, back.playlists[0].items[0].id], [2, 1, 'Mi lista', 'id3']);
  assert.equal(LS.parseBackup('{ roto'), null);
  assert.equal(LS.parseBackup(JSON.stringify({ playlists: [] })), null);                    // no es una copia de Nsound
  const sucio = LS.parseBackup(JSON.stringify({ nsound: 1, library: [it(9, { thumb: 'javascript:alert(1)', url: 'http://x', title: '  X  ' }), it(10, { id: '../../etc' })], playlists: [] }));
  assert.equal(sucio.library.length, 1); assert.equal(sucio.library[0].thumb, ''); assert.equal(sucio.library[0].url, ''); assert.equal(sucio.library[0].title, 'X');
  // añadir a la biblioteca de golpe, sin repetir
  const mem = {}; const st = LS.createStores({ getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } });
  assert.equal(st.library.addMany([it(1), it(2), it(2)]), 2); assert.equal(st.library.addMany([it(2), it(3)]), 1); assert.equal(st.library.items().length, 3);
});

test('reanudar sola solo tras bloquear, no con la pausa de los cascos', () => {
  const base = { playing: false, hidden: true, userPause: false, hasNow: true, tries: 0, time: 40, duration: 200, hiddenAt: 1000, now: 2500 };
  assert.equal(LS.shouldAutoResume(base), true);                                    // el sistema pausa justo al bloquear
  assert.equal(LS.shouldAutoResume({ ...base, now: 1000 + 12000 }), false);         // pausa de los cascos pasados unos segundos: se respeta
  assert.equal(LS.shouldAutoResume({ ...base, userPause: true }), false);           // la pidió el usuario
  assert.equal(LS.shouldAutoResume({ ...base, hidden: false }), false);             // pantalla encendida
  assert.equal(LS.shouldAutoResume({ ...base, playing: true }), false);
  assert.equal(LS.shouldAutoResume({ ...base, time: 199 }), false);                 // la canción terminó
  assert.equal(LS.shouldAutoResume({ ...base, tries: 3 }), false);                  // máximo de reintentos
  assert.equal(LS.shouldAutoResume({ ...base, hasNow: false }), false);
});

test('Catálogo: normaliza nombres y limpia el canal de YouTube Music', () => {
  assert.equal(LS.normName('Rosalía'), LS.normName('ROSALIA'));
  assert.equal(LS.cleanArtistName('Bad Bunny - Topic'), 'Bad Bunny');
  assert.equal(LS.cleanArtistName('ShakiraVEVO'), 'Shakira');
});

test('Catálogo: elige solo el artista que coincide exactamente', () => {
  const json = { artists: [
    { id: 'x1', name: 'Feid Tribute', score: 100 },
    { id: 'a1', name: 'Feid', score: 100, type: 'Person', area: { name: 'Colombia' }, 'life-span': { begin: '2008-01-01' }, tags: [{ name: 'reggaeton', count: 5 }, { name: 'pop', count: 9 }] },
  ] };
  const a = LS.pickArtist(json, 'FEID');
  assert.equal(a.mbid, 'a1'); assert.equal(a.country, 'Colombia'); assert.equal(a.begin, '2008'); assert.deepEqual(a.tags, ['pop', 'reggaeton']);
  assert.equal(LS.pickArtist(json, 'Otro artista pequeño'), null);
  assert.equal(LS.pickArtist({ artists: [{ id: 'z', name: 'Feid', score: 40 }] }, 'Feid'), null);   // puntuación baja: no se arriesga
  assert.equal(LS.pickArtist(null, 'Feid'), null);
});

test('Catálogo: discografía sin directos ni repetidos, lo nuevo primero', () => {
  const r = LS.parseReleaseGroups({ 'release-groups': [
    { id: '1', title: 'Viejo', 'first-release-date': '2015-05-01', 'primary-type': 'Album', 'secondary-types': [] },
    { id: '2', title: 'En vivo', 'first-release-date': '2020-01-01', 'primary-type': 'Album', 'secondary-types': ['Live'] },
    { id: '3', title: 'Nuevo', 'first-release-date': '2023-02-03', 'primary-type': 'EP' },
    { id: '4', title: 'viejo', 'first-release-date': '2016', 'primary-type': 'Album' },
  ] });
  assert.deepEqual(r.map((x) => x.id), ['3', '1']);
  assert.equal(r[0].year, '2023'); assert.equal(r[0].type, 'EP');
  assert.match(LS.coverUrl('abc', 500), /^https:\/\/coverartarchive\.org\/release-group\/abc\/front-500$/);
});

test('Catálogo: la dirección de artista se codifica y se recupera', () => {
  const h = LS.artistHash('AC/DC & Co');
  assert.equal(LS.artistFromParts(h.replace(/^#\//, '').split('/')), 'AC/DC & Co');
});

test('Catálogo: el limitador separa las peticiones al menos 1 s', async () => {
  let t = 100000; const waits = [];
  const lim = LS.makeLimiter(1000, () => t, async (ms) => { waits.push(ms); t += ms; });
  await Promise.all([lim(async () => 'a'), lim(async () => 'b'), lim(async () => 'c')]);
  assert.deepEqual(waits, [1000, 1000]);
});

test('recentQuery: cada género pide lo nuevo del año', () => {
  for (const g of LS.GENRES) assert.match(LS.recentQuery(g, 2026), /2026/, g);
  assert.notEqual(LS.recentQuery('Reggaetón', 2026), LS.recentQuery('Rock', 2026));
});

test('bgSteps: pasos según el fabricante, con respaldo para los demás', () => {
  assert.match(LS.bgSteps('OPPO', 'OPPO').name, /Oppo/);
  assert.match(LS.bgSteps('realme', 'realme').name, /Realme/);
  assert.match(LS.bgSteps('Xiaomi', 'Redmi').name, /Xiaomi/);
  assert.match(LS.bgSteps('samsung', 'samsung').name, /Samsung/);
  assert.match(LS.bgSteps('HUAWEI', 'HONOR').name, /Huawei/);
  assert.match(LS.bgSteps('vivo', 'vivo').name, /Vivo/);
  assert.equal(LS.bgSteps('Motorola', 'motorola').name, 'Tu móvil');
  assert.equal(LS.bgSteps(undefined, undefined).name, 'Tu móvil');
  for (const m of ['OPPO', 'Xiaomi', 'samsung', 'HUAWEI', 'vivo', 'Motorola']) assert.ok(LS.bgSteps(m, m).steps.length >= 1, m);
});

// ---------- YouTube Music: artistas y álbumes completos ----------
const run = (text, extra) => ({ text: { runs: [{ text }, ...(extra || []).flatMap((t) => [{ text: ' • ' }, { text: t }]) ] } });
const flex = (text, extra) => ({ musicResponsiveListItemFlexColumnRenderer: run(text, extra) });
const thumb = (url) => ({ musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: 'https://x/a=w60-h60' }, { url }] } } });

test('parseYtmAlbums: álbumes con identificador, tipo, artista y año (solo los que se pueden abrir)', () => {
  const json = { r: [
    { musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_AAAA1111bbbb' } }, thumbnail: thumb('https://lh3.googleusercontent.com/z=w226-h226'),
      flexColumns: [{ musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: 'Un Verano Sin Ti' }] } } }, { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: 'Álbum' }, { text: ' • ' }, { text: 'Bad Bunny' }, { text: ' • ' }, { text: '2022' }] } } }] } },
    { musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: 'UCnoesunalbum1234567890' } }, flexColumns: [flex('Un artista')] } },
    { musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_AAAA1111bbbb' } }, flexColumns: [flex('Repetido')] } },
  ] };
  const a = LS.parseYtmAlbums(json);
  assert.equal(a.length, 1);
  assert.deepEqual([a[0].id, a[0].title, a[0].kind, a[0].artist, a[0].year], ['MPREb_AAAA1111bbbb', 'Un Verano Sin Ti', 'Álbum', 'Bad Bunny', '2022']);
  assert.match(a[0].art, /=w544-h544$/);
  assert.deepEqual(LS.parseYtmAlbums('no es json'), []);
});

test('parseYtmArtists: solo artistas (UC…)', () => {
  const json = { r: [
    { musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: 'UCiY3z8HAGD6BlSNKVn2kSvQ' } }, flexColumns: [flex('Bad Bunny')] } },
    { musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_AAAA1111bbbb' } }, flexColumns: [flex('Un álbum')] } },
  ] };
  assert.deepEqual(LS.parseYtmArtists(json).map((x) => [x.id, x.name]), [['UCiY3z8HAGD6BlSNKVn2kSvQ', 'Bad Bunny']]);
});

test('parseYtmTracks: todas las canciones de un álbum, con duración, artista y portada del contexto', () => {
  const row = (vid, title, dur) => ({ musicResponsiveListItemRenderer: { playlistItemData: { videoId: vid }, flexColumns: [flex(title), flex('Bad Bunny')],
    fixedColumns: [{ musicResponsiveListItemFixedColumnRenderer: { text: { runs: [{ text: dur }] } } }] } });
  const json = { shelf: { contents: [row('p38WgakuYDo', 'Moscow Mule', '4:06'), row('a5rlgE6dcBY', 'Después de la Playa', '3:51'), row('p38WgakuYDo', 'Repetida', '1:00'), { musicResponsiveListItemRenderer: { flexColumns: [flex('Sin id')] } }] } };
  const t = LS.parseYtmTracks(json, { artist: 'Bad Bunny', album: 'Un Verano Sin Ti', art: 'https://lh3/cover' });
  assert.equal(t.length, 2);
  assert.deepEqual([t[0].id, t[0].title, t[0].channel, t[0].duration, t[0].album, t[0].art], ['p38WgakuYDo', 'Moscow Mule', 'Bad Bunny', 246, 'Un Verano Sin Ti', 'https://lh3/cover']);
});

test('parseYtmArtistPage: más escuchadas, «todas las canciones» y discos con su tipo', () => {
  const song = { musicResponsiveListItemRenderer: { playlistItemData: { videoId: 'Cr8K88UcO0s' }, flexColumns: [flex('Tití Me Preguntó'), flex('Bad Bunny', ['Un Verano Sin Ti'])] } };
  const two = (id, title, sub) => ({ musicTwoRowItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: id } }, title: { runs: [{ text: title }] }, subtitle: { runs: sub.flatMap((t, i) => (i ? [{ text: ' • ' }, { text: t }] : [{ text: t }])) }, thumbnailRenderer: thumb('https://lh3/c=w226-h226') } });
  const json = { page: [
    { musicShelfRenderer: { contents: [song], bottomEndpoint: { browseEndpoint: { browseId: 'VLOLAK5uy_nWWprd6NhURfcj1M4T7LBIxbeGaYwZ8cY' } } } },
    { musicCarouselShelfRenderer: { contents: [two('MPREb_AAAA1111bbbb', 'Un Verano Sin Ti', ['2022']), two('MPREb_BBBB2222cccc', 'Soy Peor', ['Single', '2016']), two('UCotroartista1234567890', 'No es un disco', ['Artista'])] } },
  ] };
  const p = LS.parseYtmArtistPage(json, 'Bad Bunny');
  assert.equal(p.songs.length, 1);
  assert.equal(p.allSongsId, 'VLOLAK5uy_nWWprd6NhURfcj1M4T7LBIxbeGaYwZ8cY');
  assert.deepEqual(p.releases.map((r) => [r.id, r.kind, r.year]), [['MPREb_AAAA1111bbbb', 'Álbum', '2022'], ['MPREb_BBBB2222cccc', 'Single', '2016']]);
});

test('pickAlbum: el álbum que coincide con título y artista (no uno de otro artista)', () => {
  const list = [
    { id: 'MPREb_1', title: 'Un Verano Sin Ti Piano Version', artist: 'Pollonuel' },
    { id: 'MPREb_2', title: 'Un Verano Sin Ti', artist: 'Bad Bunny' },
    { id: 'MPREb_3', title: 'Un Verano Sin Ti', artist: 'Imitador' },
  ];
  assert.equal(LS.pickAlbum(list, 'Un Verano Sin Ti', 'Bad Bunny').id, 'MPREb_2');
  assert.equal(LS.pickAlbum(list, 'Otro disco', 'Bad Bunny'), null);
  assert.ok(LS.isBrowseId('MPREb_NMmY1n1NJFS') && LS.isBrowseId('UCiY3z8HAGD6BlSNKVn2kSvQ') && !LS.isBrowseId('x'));
  assert.ok(LS.musicBrowseBody('MPREb_NMmY1n1NJFS').includes('MPREb_NMmY1n1NJFS'));
});

test('parseYtmChartArtists: el ranking de artistas, en orden, sin repetir y con foto', () => {
  const art = (id, name, url) => ({ musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: id } }, thumbnail: thumb(url), flexColumns: [flex(name)] } });
  const json = { charts: [
    art('UCbBaYg2UToDaoOwo-R6xi4g', 'Anuel AA', 'https://lh3/anuel=w226-h226'),
    art('UCiY3z8HAGD6BlSNKVn2kSvQ', 'Bad Bunny', 'https://lh3/bb=w226-h226'),
    art('UCiY3z8HAGD6BlSNKVn2kSvQ', 'Bad Bunny (repetido)', 'https://lh3/x'),
    { musicResponsiveListItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: 'MPREb_AAAA1111bbbb' } }, flexColumns: [flex('Un álbum')] } },
  ] };
  const r = LS.parseYtmChartArtists(json);
  assert.deepEqual(r.map((x) => x.name), ['Anuel AA', 'Bad Bunny']);
  assert.match(r[0].art, /=w544-h544$/);
  assert.deepEqual(LS.parseYtmChartArtists('no es json'), []);
  assert.equal(LS.CHARTS_BROWSE_ID, 'FEmusic_charts');
});

test('país del ranking: por el idioma del sistema, con España de respaldo', () => {
  assert.equal(LS.userCountry(['es-MX', 'en-US']), 'MX');
  assert.equal(LS.userCountry('es_AR'), 'AR');
  assert.equal(LS.userCountry(['es', 'en']), 'ES');
  assert.equal(LS.userCountry(undefined), 'ES');
  assert.ok(JSON.parse(LS.musicBrowseBody('FEmusic_charts', 'MX')).formData.selectedValues[0] === 'MX');
  assert.equal(JSON.parse(LS.musicBrowseBody('MPREb_NMmY1n1NJFS')).formData, undefined);
  assert.equal(JSON.parse(LS.musicBrowseBody('MPREb_NMmY1n1NJFS', 'xx')).formData, undefined);
});

test('éxitos por país: nombre del país y elección de la lista oficial', () => {
  assert.equal(LS.countryName('CO'), 'Colombia');
  assert.equal(LS.countryName('es'), 'España');
  assert.equal(LS.countryName('ZZ'), 'ZZ');
  const two = (id, title) => ({ musicTwoRowItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: id } }, title: { runs: [{ text: title }] } } });
  const lists = LS.parseYtmChartLists({ x: [two('VLOLAK5uy_kcnWWQfQbentpiyNPEME69IkaOUqsq4Jw', 'Las 20 tendencias en Colombia'), two('VLPL4fGSI1pDJn6J8V3F1Nfgigbyrhd2fhgI', 'Top diario de vídeos musicales en Colombia'),
    two('VLPL4fGSI1pDJn4ObZYxzctc1AM45GSWm2DC', 'Los 100 vídeos musicales más populares en Colombia'), two('MPREb_AAAA1111bbbb', 'Un álbum')] });
  assert.equal(lists.length, 3);
  assert.equal(LS.pickHitsList(lists).title, 'Los 100 vídeos musicales más populares en Colombia');
  assert.equal(LS.pickHitsList(lists.slice(0, 2)).title, 'Top diario de vídeos musicales en Colombia');
  assert.equal(LS.pickHitsList(lists.slice(0, 1)).title, 'Las 20 tendencias en Colombia');
  assert.equal(LS.pickHitsList([]), null);
});

test('estanterías de Vídeos por país: renovables, con el país y con lo de siempre en España', () => {
  const co = LS.shelvesFor('CO', 'Colombia'), es = LS.shelvesFor('ES', 'España');
  assert.equal(co.length, 8);
  assert.match(co[0].title, /Colombia/);
  assert.ok(co.filter((s) => s.queries.some((q) => q.week)).length >= 5, 'varias estanterías se renuevan cada semana');
  assert.ok(co.every((s) => s.queries.length >= 1 && s.queries.every((q) => typeof q.q === 'string' && q.q.trim().length > 3)));
  assert.ok(es.find((s) => s.title === 'Eventos del año').queries.some((q) => /Velada/.test(q.q)));
  assert.ok(es.find((s) => s.title === 'YouTubers').queries.some((q) => q.q === 'Ibai'));
  assert.ok(!co.find((s) => s.title === 'YouTubers').queries.some((q) => q.q === 'Ibai'));
  assert.ok(LS.shelvesFor('MX', '').every((s) => s.queries.length >= 1));
});

// ---------- Repetir y aleatorio ----------
const mk = (n) => Array.from({ length: n }, (_, i) => ({ key: 'k' + i }));
test('repetir: lista → canción → apagado', () => {
  assert.deepEqual(['off', 'all', 'one'].map(LS.nextRepeat), ['all', 'one', 'off']);
  assert.equal(LS.nextRepeat(undefined), 'all');
});

test('siguiente sin aleatorio: avanza, y al final solo repite la lista si está activado', () => {
  const q = mk(3);
  assert.equal(LS.pickNextIndex(q, 0, { repeat: 'off' }).index, 1);
  assert.equal(LS.pickNextIndex(q, 2, { repeat: 'off' }).index, -1);
  assert.equal(LS.pickNextIndex(q, 2, { repeat: 'all' }).index, 0);
  assert.equal(LS.pickNextIndex(q, 2, { repeat: 'one' }).index, -1);      // «repetir canción» lo gestiona el final de la canción, no el botón siguiente
  assert.equal(LS.pickNextIndex([], 0, {}).index, -1);
});

test('aleatorio: no repite hasta haber sonado todas y respeta repetir la lista', () => {
  const q = mk(5);
  let seen = [], idx = 0; const heard = new Set([0]);
  for (let i = 0; i < 4; i++) {
    const r = LS.pickNextIndex(q, idx, { shuffle: true, repeat: 'off', seen });
    assert.ok(r.index >= 0 && !heard.has(r.index), 'no repite ' + r.index);
    heard.add(r.index); idx = r.index; seen = r.seen;
  }
  assert.equal(heard.size, 5);
  assert.equal(LS.pickNextIndex(q, idx, { shuffle: true, repeat: 'off', seen }).index, -1);        // todas sonadas: se acaba
  const again = LS.pickNextIndex(q, idx, { shuffle: true, repeat: 'all', seen });
  assert.ok(again.index >= 0 && again.index !== idx);                                                // con repetir lista, vuelve a empezar
  assert.deepEqual(again.seen, [q[idx].key]);
  assert.equal(LS.pickNextIndex(q, 0, { shuffle: true, rand: () => 0.999 }).index, 4);              // el azar elige entre las que faltan
  assert.equal(LS.pickNextIndex(mk(1), 0, { shuffle: true, repeat: 'all' }).index, 0);               // una sola canción
});

// ---------- Géneros con listas oficiales de YouTube Music ----------
test('géneros: cada uno tiene su categoría y «Éxitos» va aparte', () => {
  for (const g of LS.GENRES.slice(1)) assert.ok(LS.genreSource(g), g);
  assert.equal(LS.genreSource(LS.GENRES[0]), null);
  const body = JSON.parse(LS.musicCategoryBody('ggMPabc'));
  assert.equal(body.browseId, 'FEmusic_moods_and_genres_category');
  assert.equal(body.params, 'ggMPabc');
});

test('géneros: categorías de «Moods y géneros»', () => {
  const nav = (name, id, params) => ({ musicNavigationButtonRenderer: { buttonText: { runs: [{ text: name }] }, clickCommand: { browseEndpoint: { browseId: id, params } } } });
  const cats = LS.parseYtmMoodCategories({ x: [nav('Dance y electrónica', 'FEmusic_moods_and_genres_category', 'ggMPabc'), nav('Otra', 'FEotro')] });
  assert.equal(cats.length, 1);
  assert.equal(LS.findCategory(cats, 'dance y electronica').params, 'ggMPabc');
  assert.equal(LS.findCategory(cats, 'Jazz'), null);
  assert.deepEqual(LS.parseYtmMoodCategories('no es json'), []);
});

test('géneros: la lista oficial actual, nunca clásicos ni de usuarios', () => {
  const L = (id, title) => ({ id, title });
  const dance = [L('VLRDCLAK5uy_billion', 'Billion Views Club - EDM'), L('VLPLcomunidad', 'Éxitos actuales del dance de un usuario'), L('VLRDCLAK5uy_actual', 'Éxitos actuales del dance'), L('VLRDCLAK5uy_hits', 'Dance Hits')];
  assert.equal(LS.pickGenrePlaylist(dance, LS.genreSource('Electrónica').prefer).id, 'VLRDCLAK5uy_actual');
  const rock = [L('VLRDCLAK5uy_a', 'Rock clásico para sentirse bien'), L('VLRDCLAK5uy_b', 'Grandes clásicos del rock'), L('VLRDCLAK5uy_c', "Maximum Decibels: Today's Rock Hits")];
  assert.equal(LS.pickGenrePlaylist(rock, LS.genreSource('Rock').prefer).id, 'VLRDCLAK5uy_c');
  const latin = [L('VLRDCLAK5uy_1', 'Latin Now'), L('VLRDCLAK5uy_2', 'Hot Reggaeton')];
  assert.equal(LS.pickGenrePlaylist(latin, LS.genreSource('Reggaetón').prefer).id, 'VLRDCLAK5uy_2');
  assert.equal(LS.pickGenrePlaylist(latin, LS.genreSource('Latino').prefer).id, 'VLRDCLAK5uy_1');
  assert.equal(LS.pickGenrePlaylist([L('VLRDCLAK5uy_old', 'Hip hop de los 2000'), L('VLRDCLAK5uy_new', 'Street Bangers')], ['nada']).id, 'VLRDCLAK5uy_new');
  assert.equal(LS.pickGenrePlaylist([L('VLPLx', 'Solo comunidad')], ['x']), null);
});

test('géneros: primero los artistas que más suenan en tu país', () => {
  const songs = [{ id: '1', artist: 'Shakira' }, { id: '2', artist: 'Blessd' }, { id: '3', artist: 'Quevedo' }, { id: '4', artist: 'Ryan Castro y Blessd' }, { id: '5', channel: 'Otro' }];
  assert.deepEqual(LS.boostByArtists(songs, ['Ryan Castro', 'Blessd', 'Feid']).map((s) => s.id), ['4', '2', '1', '3', '5']);
  assert.deepEqual(LS.boostByArtists(songs, []).map((s) => s.id), ['1', '2', '3', '4', '5']);
});

// ---------- Radio automática ----------
test('radio: petición y lectura, sin la semilla ni repetidas', () => {
  const body = JSON.parse(LS.radioBody('abcdefghijk'));
  assert.equal(body.playlistId, 'RDAMVMabcdefghijk');
  const item = (id, title, byline, len) => ({ playlistPanelVideoRenderer: { videoId: id, title: { runs: [{ text: title }] }, longBylineText: { runs: byline.map((t) => ({ text: t })) }, lengthText: { runs: [{ text: len }] }, thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/x=w60-h60' }] } } });
  const r = LS.parseYtmRadio({ c: [item('abcdefghijk', 'Semilla', ['Shakira'], '4:00'), item('AAAAAAAAAAA', 'Hips', ['Shakira', ' • ', 'Oral Fixation', ' • ', '2006'], '3:38'),
    { playlistPanelVideoWrapperRenderer: { primaryRenderer: item('BBBBBBBBBBB', 'Waka', ['Shakira', ' • ', '2010'], '3:22') } }, item('AAAAAAAAAAA', 'Otra vez', ['Shakira'], '3:38')] }, 'abcdefghijk');
  assert.deepEqual(r.map((x) => x.id), ['AAAAAAAAAAA', 'BBBBBBBBBBB']);
  assert.equal(r[0].channel, 'Shakira'); assert.equal(r[0].album, 'Oral Fixation'); assert.equal(r[0].duration, 218);
  assert.match(r[0].art, /=w544-h544$/);
  const radio = [{ id: 'A', duration: 200 }, { id: 'B', duration: 0 }, { id: 'C', duration: 7200 }, { id: 'D', duration: 180 }, { id: 'D', duration: 180 }, { id: 'E', duration: 210 }];
  assert.deepEqual(LS.pickRadio(radio, ['A']).map((x) => x.id), ['D', 'E']);
});

// ---------- Página de artista: cabecera y parecidos ----------
test('artista: foto ancha, biografía, oyentes y artistas parecidos', () => {
  const rel = (id, name) => ({ musicTwoRowItemRenderer: { navigationEndpoint: { browseEndpoint: { browseId: id } }, title: { runs: [{ text: name }] }, thumbnailRenderer: { musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: 'https://lh3.googleusercontent.com/' + name + '=w226-h226' }] } } } } });
  const json = { header: { musicImmersiveHeaderRenderer: { title: { runs: [{ text: 'Bad Bunny' }] }, description: { runs: [{ text: 'Cantante ' }, { text: 'puertorriqueño.' }] },
    thumbnail: { musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: 'https://yt3.googleusercontent.com/b540', width: 540 }, { url: 'https://yt3.googleusercontent.com/b1920', width: 1920 }, { url: 'https://yt3.googleusercontent.com/b2880', width: 2880 }] } } },
    monthlyListenerCount: { runs: [{ text: '140 M usuarios mensuales' }] } } },
    contents: [rel('UCFV8pv7slPIV_ebs6j6SPHw', 'Feid'), rel('UCiY3z8HAGD6BlSNKVn2kSvQ', 'Bad Bunny'), rel('UCxOascdOCWFBIkHFIobOi0A', 'Rauw')] };
  const p = LS.parseYtmArtistPage(json, 'Bad Bunny');
  assert.equal(p.banner, 'https://yt3.googleusercontent.com/b1920');
  assert.equal(p.description, 'Cantante puertorriqueño.');
  assert.equal(p.listeners, '140 M usuarios mensuales');
  assert.deepEqual(p.related.map((a) => a.name), ['Feid', 'Rauw']);
  const subs = LS.parseYtmArtistPage({ header: { musicImmersiveHeaderRenderer: { subscriptionButton: { subscribeButtonRenderer: { subscriberCountText: { runs: [{ text: '53,4 M' }] } } } } } }, 'X');
  assert.equal(subs.listeners, '53,4 M suscriptores');
});

// ---------- Historial, Hecho para ti y Tu semana ----------
const NOW = new Date(2026, 10, 24, 18, 0, 0).getTime();
const P = (id, artist, daysAgo, title, duration) => ({ item: { src: 'yt', id, title: title || 'Canción ' + id, sub: artist, duration: duration || 180 }, artist, at: NOW - daysAgo * 864e5 });
test('historial: cuenta tras 30 s, recientes sin repetir y artistas que más suenan', () => {
  assert.equal(LS.countsAfter(200), 30); assert.equal(LS.countsAfter(20), 10); assert.equal(LS.countsAfter(0), 30);
  assert.deepEqual(LS.recentDistinct([P('a', 'X', 0), P('b', 'Y', 1), P('a', 'X', 2), P('c', 'Z', 3)], 10).map((i) => i.id), ['a', 'b', 'c']);
  const top = LS.topArtists([P('a', 'Rosalía', 1), P('b', 'ROSALIA', 2), P('c', 'Feid', 1), P('d', 'Rosalía', 40)], NOW - 30 * 864e5, 5);
  assert.equal(top[0].artist, 'Rosalía'); assert.equal(top[0].plays, 2); assert.equal(top[1].artist, 'Feid');
});
test('Hecho para ti: artistas favoritos y luego canciones recientes de otros', () => {
  const e = [P('n1', 'Nuevo', 0, 'Recién'), P('bb1', 'Bad Bunny', 1), P('bb2', 'Bad Bunny', 2), P('bb1', 'Bad Bunny', 3), P('f1', 'Feid', 1), P('f1', 'Feid', 4), P('o1', 'Otro', 5, 'Vieja'), P('q1', 'Quevedo', 60), P('q1', 'Quevedo', 61)];
  const m = LS.mixesFrom(e, NOW);
  assert.deepEqual(m.map((x) => x.title), ['Mezcla de Bad Bunny', 'Mezcla de Feid', 'Porque escuchaste «Recién»', 'Porque escuchaste «Vieja»']);
  assert.equal(m[0].seed.id, 'bb1');
  assert.deepEqual(LS.mixesFrom([], NOW), []);
  assert.deepEqual(LS.interleave([['a1', 'a2', 'x'], ['b1', 'x', 'b2', 'b3']], (s) => s, [], 10), ['a1', 'b1', 'a2', 'x', 'b2', 'b3']);
});
test('Hecho para ti: radios desde la primera canción, con lo reciente, la biblioteca y el género', () => {
  // con una sola escucha ya hay «Mezcla de» ese artista, y la radio del género va al final
  assert.deepEqual(LS.mixesFrom([P('a1', 'Karol G', 0, 'Una')], NOW, { genre: 'Reggaetón' }).map((x) => x.title), ['Mezcla de Karol G', 'Radio Reggaetón']);
  // sin nada escuchado: solo la radio del género
  assert.deepEqual(LS.mixesFrom([], NOW, { genre: 'Éxitos' }).map((x) => [x.kind, x.genre]), [['genre', 'Éxitos']]);
  // un artista con 2 escuchas gana; el de 1 escucha ya no entra como «Mezcla de»
  assert.deepEqual(LS.mixesFrom([P('b1', 'Feid', 0), P('b2', 'Feid', 1), P('c1', 'Rels B', 2, 'Otra')], NOW).map((x) => x.title), ['Mezcla de Feid', 'Porque escuchaste «Otra»']);
  // lo puesto hace poco y lo guardado cuentan aunque aún no sumen 30 s, sin repetir lo que ya está en el historial
  const recent = [{ src: 'yt', id: 'r1', title: 'Nueva', artist: 'Quevedo' }, { src: 'yt', id: 'a1', title: 'Una', artist: 'Karol G' }];
  const saved = [{ src: 'yt', id: 's1', title: 'Guardada', artist: 'Quevedo' }];
  const sig = LS.mixSignals([P('a1', 'Karol G', 0, 'Una')], recent, saved, NOW, (it) => it.artist);
  assert.deepEqual(sig.map((e) => e.item.id), ['a1', 'r1', 's1']);
  assert.equal(LS.mixesFrom(sig, NOW)[0].title, 'Mezcla de Quevedo');
  assert.equal(LS.favoriteGenre({ Pop: 2, Rock: 5 }, LS.GENRES), 'Rock');
  assert.equal(LS.favoriteGenre({}, LS.GENRES), LS.GENRES[0]);
});
test('Tu semana: 7 días, cambio frente a la anterior, rankings y días', () => {
  const w = LS.weekSummary([P('a', 'X', 0), P('b', 'Y', 6), P('c', 'Z', 7.9), P('d', 'Z', 20)], NOW);
  assert.equal(w.plays, 2); assert.equal(w.minutes, 6); assert.equal(w.previous, 3); assert.equal(w.change, 1);
  assert.equal(w.byDay.length, 7); assert.equal(w.byDay[6], 3);
  assert.equal(LS.weekSummary([P('m', 'X', 0, 'Mix', 3600)], NOW).minutes, 10);       // una mezcla de 1 h cuenta 10 min
  const r = LS.weekSummary([P('bb1', 'Bad Bunny', 0), P('bb2', 'Bad Bunny', 1), P('f1', 'Feid', 1), P('f1', 'Feid', 2), P('f1', 'Feid', 3)], NOW, 2);
  assert.deepEqual(r.topArtists.map((a) => a.artist), ['Feid', 'Bad Bunny']);
  assert.equal(r.topSongs[0].song.id, 'f1'); assert.equal(r.topSongs[0].plays, 3);
  assert.equal(LS.weekSummary([], NOW).change, null);
});

// ---------- Carátulas cuadradas ----------
test('carátulas: cuadradas de YouTube Music y la misma canción', () => {
  const sq = 'https://lh3.googleusercontent.com/abc=w544-h544';
  assert.ok(LS.isSquareCover(sq)); assert.ok(!LS.isSquareCover('https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg'));
  assert.equal(LS.tinyCover(sq), 'https://lh3.googleusercontent.com/abc=w48-h48');
  assert.equal(LS.coverQuery('Shakira - Dai Dai (Official Video)', 'shakiraVEVO'), 'Shakira Dai Dai');
  const songs = [{ id: 'zzzzzzzzzzz', title: 'Otra', channel: 'Shakira', art: sq }, { id: 'yyyyyyyyyyy', title: 'Dai Dai', channel: 'Shakira', art: 'https://i.ytimg.com/vi/y/hq.jpg' }, { id: 'xxxxxxxxxxx', title: 'Dai Dai', channel: 'Shakira & Burna Boy', art: sq }];
  assert.equal(LS.pickCoverSong(songs, 'abcdefghijk', 'Shakira - Dai Dai (Official Video)', 'shakiraVEVO').id, 'xxxxxxxxxxx');
  assert.equal(LS.pickCoverSong([{ id: 'x', title: 'Hips Dont Lie', channel: 'Shakira', art: sq }], 'a', 'Shakira - Dai Dai', 'shakiraVEVO'), null);
});

// Panel «Música en segundo plano (Android)» con el puente real (02-native.js) y un AndroidBridge que responde como NativeBridge.kt:
// la respuesta llega como código JavaScript, así que la página recibe objetos y cadenas ya decodificados, no JSON en texto.
require('../src/js/00-bgpanel.js');
const bgSetup = (answers = {}) => {
  const phone = { manufacturer: 'samsung', brand: 'samsung', model: 'SM-A356B', sdk: 36, release: '16', ignoring: false };
  const replies = Object.assign({ batteryInfo: phone, batteryRequest: 'peticion', autostartSettings: 'fabricante', appSettings: 'detalles',
    bgReport: 'Móvil: samsung SM-A356B\nAndroid: 16 (API 36)\n' }, answers);
  const ctx = vm.createContext({});
  ctx.window = { AndroidBridge: { call: (id, name) => {
    const ok = name in replies;
    const literal = JSON.stringify(ok ? replies[name] : 'Orden desconocida: ' + name);
    queueMicrotask(() => vm.runInContext(`window.__nativeResolve(${id},${ok},${literal})`, ctx));
  } } };
  vm.runInContext(readFileSync(new URL('../src/js/02-native.js', import.meta.url), 'utf8'), ctx);
  const els = Object.fromEntries(['#bgInfo', '#bgSteps', '#bgReport', '#bgCopy'].map((k) => [k, { style: {}, innerHTML: '', textContent: '', value: '' }]));
  const toasts = [], saved = new Map();
  const panel = LS.createBgPanel({ call: ctx.LS.Native.call, $: (s) => els[s], esc: String, toast: (m) => toasts.push(m),
    storage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) } });
  return { panel, els, toasts };
};

test('segundo plano: muestra los datos del móvil y los pasos del fabricante', async () => {
  const { panel, els } = bgSetup();
  await panel.refresh();
  assert.match(els['#bgInfo'].innerHTML, /samsung SM-A356B.*Android 16.*activa/);
  assert.match(els['#bgSteps'].innerHTML, /Pasos para Samsung \(One UI\)/);
});

test('segundo plano: cada botón avisa según la pantalla que se haya abierto', async () => {
  const { panel, toasts } = bgSetup();
  await panel.battery(); await panel.autostart(); await panel.appSettings();
  assert.deepEqual(toasts, ['Pulsa «Permitir» en el aviso del sistema.', 'Activa Nsound en esa pantalla.', 'En Batería, elige «Sin restricciones».']);
  const none = bgSetup({ batteryRequest: 'ninguna' });
  await none.panel.battery();
  assert.match(none.toasts[0], /^No se pudo abrir esa pantalla/);
});

test('segundo plano: el informe se escribe tal cual en el cuadro de texto', async () => {
  const { panel, els, toasts } = bgSetup();
  await panel.report();
  assert.equal(els['#bgReport'].value, 'Móvil: samsung SM-A356B\nAndroid: 16 (API 36)\n');
  assert.equal(els['#bgReport'].style.display, 'block');
  assert.deepEqual(toasts, []);
});

test('segundo plano: el aviso de batería sale una vez y solo si sigue restringida', async () => {
  const { panel, toasts } = bgSetup();
  await panel.hint(); await panel.hint();
  assert.equal(toasts.length, 1);
  const free = bgSetup({ batteryInfo: { ignoring: true } });
  await free.panel.hint();
  assert.deepEqual(free.toasts, []);
});

test('tutorial: solo es primera vez si nunca se guardaron ajustes, y se recuerda que se vio', () => {
  const st = fakeStorage({});
  const a = LS.createStores(st);
  assert.equal(a.firstRun, true);
  assert.equal(a.settings.get().tour, false);
  a.settings.set({ tour: true });
  const b = LS.createStores(st);
  assert.equal(b.firstRun, false);
  assert.equal(b.settings.get().tour, true);
  // quien ya tenía ajustes de antes no es «primera vez»
  assert.equal(LS.createStores(fakeStorage({ 'ls.settings': '{"volume":50}' })).firstRun, false);
  assert.equal(LS.normalizeSettings({ tour: 'sí' }).tour, false);
});

test('radios: hacen falta 6 canciones distintas escuchadas; las repetidas no suman', () => {
  assert.deepEqual(LS.radioProgress([]), { count: 0, need: 6, ready: false });
  const five = [P('a', 'X', 0), P('b', 'X', 1), P('c', 'Y', 2), P('d', 'Y', 3), P('a', 'X', 4), P('e', 'Z', 5)];
  assert.deepEqual(LS.radioProgress(five), { count: 5, need: 6, ready: false });
  const six = five.concat(P('f', 'W', 6));
  assert.deepEqual(LS.radioProgress(six), { count: 6, need: 6, ready: true });
  assert.equal(LS.radioProgress(six.concat(P('g', 'V', 7))).count, 6);
});
test('Descubre: solo artistas que no has escuchado, sin repetir y con máximo 2 por artista', () => {
  const m = (id, ch) => ({ id, title: 't' + id, channel: ch, duration: 200 });
  const heard = new Set([LS.fold('Bad Bunny')]);
  const out = LS.discoverPick([m('1', 'Bad Bunny · 100 M'), m('2', 'Feid · 5 M'), m('3', 'Feid - Topic'), m('4', 'FEID'), m('2', 'Feid'), m('5', 'Rels B'), m('6', '')], heard, 10);
  assert.deepEqual(out.map((x) => x.id), ['2', '3', '5']);
  assert.equal(LS.discoverPick([m('1', 'A'), m('2', 'B'), m('3', 'C')], new Set(), 2).length, 2);
  assert.deepEqual(LS.discoverPick(null, null, 5), []);
});
