// Lee las listas oficiales de YouTube Music (con el mismo código que la app) y las guarda en src/ytmusic.json. Sin filtrar.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const LS = createRequire(import.meta.url)('../../app/src/js/00-core.js');
const PER_LIST = 30;

async function post(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    body,
    headers: { 'Content-Type': 'application/json', Origin: 'https://music.youtube.com', 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error('YouTube Music respondió ' + res.status);
  return res.json();
}
const browse = (body) => post(LS.MUSIC_BROWSE_URL, body);

const songs = [];
const seen = new Set();
async function add(genre, listId) {
  const tracks = LS.parseYtmTracks(await browse(LS.musicBrowseBody(listId)), {});
  let n = 0;
  for (const t of tracks) {
    if (n >= PER_LIST || seen.has(t.id) || !t.channel) continue;
    seen.add(t.id);
    songs.push({ id: t.id, artist: t.channel, title: t.title, genre });
    n++;
  }
  console.log(genre, n);
}

try {
  const hits = LS.pickHitsList(LS.parseYtmChartLists(await browse(LS.musicBrowseBody(LS.CHARTS_BROWSE_ID, 'ES'))));
  if (hits) await add('Éxitos', hits.id);
} catch (e) { console.warn('Éxitos:', e.message); }

// Para cada género, la primera lista oficial de YouTube Music que salga al buscarla
for (const [genre, query] of [['Reggaetón', 'hot reggaeton'], ['Latino', 'éxitos latinos'], ['Pop', 'pop hits'], ['En español', 'pop en español'], ['Rock', 'rock hits'], ['Hip hop', 'rap hits'], ['Electrónica', 'dance hits']]) {
  try {
    const found = LS.parseYtmPlaylists(await post(LS.MUSIC_SEARCH_URL, LS.musicSearchBody(query, LS.MUSIC_PLAYLISTS_PARAMS)));
    const [list] = LS.pickOfficialPlaylists([found], 1);
    if (list) await add(genre, list.id);
  } catch (e) { console.warn(genre + ':', e.message); }
}

// Si YouTube Music falla o cambia, se deja la última lista buena
const genres = new Set(songs.map((s) => s.genre)).size;
if (genres < 5) throw new Error(`Solo ${songs.length} canciones de ${genres} listas: no se guarda`);
writeFileSync(new URL('../src/ytmusic.json', import.meta.url), '[\n' + songs.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n');
console.log('total', songs.length);
