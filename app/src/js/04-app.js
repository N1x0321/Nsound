/* Interfaz de LibreStream (compartida por iOS, Android y navegador). */
(function () {
  'use strict';
  const { Player, Native } = LS;

  const CATALOG_URL = 'https://n1x0321.github.io/Nsound/catalog.json';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function safeStorage() {
    try { const s = window.localStorage; s.setItem('ls.t', '1'); s.removeItem('ls.t'); return s; }
    catch (e) { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; }
  }
  const store = LS.createStores(safeStorage());

  // Estilo de la interfaz: «clasico» sin efectos; el resto activa body.fx y la paleta (data-theme)
  const darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyLook(id) {
    applyLook.chosen = id;
    const isLight = !!darkMq && !darkMq.matches;
    const light = isLight ? LS.LIGHT_OF[id] : LS.DARK_OF[id];      // la paleta que toca según el modo del dispositivo
    const look = LS.LOOKS.find((l) => l[0] === id) || LS.LOOKS[0];
    const theme = light ? light[0] : look[0], bar = light ? light[1] : look[2];
    document.body.classList.toggle('fx', theme !== 'clasico');
    if (theme === 'clasico') delete document.body.dataset.theme; else document.body.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bar);
    document.documentElement.style.backgroundColor = bar;
    applyLogo(theme);
  }
  // Logo: «Automático» usa el claro en los estilos claros y el oscuro en los demás; también se puede fijar en Ajustes
  const LIGHT_THEMES = ['claro', 'azul', 'atardecer-claro', 'oceano-claro', 'neon-claro', 'amoled-claro'];
  function applyLogo(theme) {
    const t = theme || document.body.dataset.theme || '', logos = window.LS_LOGOS;
    if (!logos) return;
    const pick = store.settings.get().logo, kind = pick === 'claro' || pick === 'oscuro' ? pick : (LIGHT_THEMES.includes(t) ? 'claro' : 'oscuro');
    document.querySelectorAll('#nav .brand img, #splash img').forEach((i) => { if (i.getAttribute('src') !== logos[kind]) i.src = logos[kind]; });
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => l.setAttribute('href', logos[kind]));
  }

  if (darkMq && darkMq.addEventListener) darkMq.addEventListener('change', () => { if (applyLook.chosen) { applyLook(applyLook.chosen); if (S.page === 'settings') render(); } });

  // ---------- Estado ----------
  LS.paintIcons();
  const S = {
    page: 'home', sub: 'saved',             // sub: saved | downloads | pl:<id>
    scope: 'all',                           // filtro de Inicio: all | track | video
    genre: LS.GENRES[0], query: '',
    releases: [], heroIndex: 0,
    shelves: null, shelvesLoading: false,
    catalog: [],
    queue: [], index: -1, now: null, audioOnly: false,
    lyrics: null, lyricsFor: '', lyricIndex: -1,
    renderId: 0, playing: false, time: 0, duration: 0, skips: 0,
    artist: '',
  };
  const reg = new Map();     // clave → elemento (para las tarjetas)
  const lists = new Map();   // lista → claves (la cola al pulsar una tarjeta)
  const cache = new Map();   // búsquedas ya hechas

  const remember = (it) => { it.key = it.src + ':' + it.id; reg.set(it.key, it); return it; };
  const ytItem = (v) => remember({
    src: 'yt', id: v.id, title: v.title, sub: v.channel, duration: v.duration, published: v.published,
    thumb: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, kind: 'video',
  });
  const catItem = (c) => remember({
    src: 'cat', id: c.id, title: c.title, sub: c.artist, duration: c.durationSec, thumb: c.artworkUrl || '',
    url: (c.sources.find((s) => s.provider !== 'youtube') || c.sources[0]).url, kind: c.kind, license: c.license && c.license.spdx,
  });
  const savedItem = (s) => remember(Object.assign({}, s));

  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), ms || 4500);
  }
  const bgPanel = LS.createBgPanel({ call: Native.call, $, esc, toast, storage: safeStorage() });

  const persistent = LS.createCache(safeStorage(), { ttl: 30 * 60 * 1000, max: 24 });
  let running = 0;
  const waiting = [];
  const slot = () => new Promise((res) => { if (running < 3) { running++; res(); } else waiting.push(res); });
  const release = () => { const n = waiting.shift(); if (n) n(); else running--; };

  // Música: solo canciones de YouTube Music (versiones de audio: sin intros, charla ni vídeos con efectos)
  async function musicSearch(query) {
    const k = 'musica|' + query;
    if (cache.has(k)) return cache.get(k);
    const saved = persistent.get(k);
    if (saved) { cache.set(k, saved); return saved; }
    await slot();
    try {
      const r = LS.parseYtMusic(await Native.postJson(LS.MUSIC_SEARCH_URL, LS.musicSearchBody(query)));
      if (!r.length) throw new Error('YouTube Music no devolvió canciones');
      cache.set(k, r);
      persistent.set(k, r);
      return r;
    } finally { release(); }
  }

  // Álbumes y artistas de YouTube Music: se busca con un filtro y luego se lee la página (lista completa de canciones). Solo metadatos públicos.
  async function ytmPost(url, body, key, parse) {
    const k = 'ytm|' + key;
    if (cache.has(k)) return cache.get(k);
    const saved = persistent.get(k);
    if (saved) { cache.set(k, saved); return saved; }
    await slot();
    try {
      const r = parse(await Native.postJson(url, body));
      cache.set(k, r); persistent.set(k, r);
      return r;
    } finally { release(); }
  }
  const ytmAlbumsFor = (q) => ytmPost(LS.MUSIC_SEARCH_URL, LS.musicSearchBody(q, LS.MUSIC_ALBUMS_PARAMS), 'albums|' + q, LS.parseYtmAlbums);
  const ytmArtistsFor = (q) => ytmPost(LS.MUSIC_SEARCH_URL, LS.musicSearchBody(q, LS.MUSIC_ARTISTS_PARAMS), 'artists|' + q, LS.parseYtmArtists);
  const ytmArtistPage = (id, name) => ytmPost(LS.MUSIC_BROWSE_URL, LS.musicBrowseBody(id), 'artista|' + id, (j) => LS.parseYtmArtistPage(j, name));
  const ytmTracksOf = (id, ctx) => ytmPost(LS.MUSIC_BROWSE_URL, LS.musicBrowseBody(id), 'pista|' + id, (j) => LS.parseYtmTracks(j, ctx));

  async function ytSearch(query, opts) {
    const k = JSON.stringify([query, opts || {}]);
    if (cache.has(k)) return cache.get(k);
    const saved = persistent.get(k);
    if (saved) { cache.set(k, saved); return saved; }
    await slot();                                      // como mucho 3 descargas a la vez (cada página pesa 1-2 MB)
    try {
      const html = await Native.fetchText(LS.searchUrl(query, opts));
      const r = LS.parseYouTube(html);
      if (!r.length) throw new Error('YouTube no devolvió vídeos: ' + LS.diagnoseYouTube(html));   // un vacío nunca se guarda en caché
      cache.set(k, r);
      persistent.set(k, r);
      return r;
    } finally { release(); }
  }

  const musicItem = (m) => remember({
    src: 'yt', id: m.id, title: m.title, artist: m.channel, sub: m.channel + (m.album ? ' · ' + m.album : ''), duration: m.duration,
    thumb: m.art || `https://i.ytimg.com/vi/${m.id}/mqdefault.jpg`, kind: 'track',
  });

  const hue = (id) => { let h = 17; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 360; };

  // ---------- Tarjetas ----------
  function card(it, listId, shape, idx) {
    return `<button class="card ${shape}${S.now && S.now.key === it.key ? ' cur' : ''}" style="--i:${Math.min(idx || 0, 12)}" data-act="play" data-key="${esc(it.key)}" data-list="${esc(listId)}">
      <div class="thumb" style="--h:${hue(it.id)}">${it.thumb ? `<img loading="lazy" alt="" src="${esc(it.thumb)}" onerror="this.remove()">` : ''}
      ${it.duration > 0 ? `<span class="dur">${LS.formatTime(it.duration)}</span>` : (it.src === 'yt' ? '<span class="dur">EN DIRECTO</span>' : '')}<span class="eqmini" aria-hidden="true"><i></i><i></i><i></i></span><span class="play" aria-hidden="true">${LS.icon('play')}</span></div>
      <div class="t">${esc(it.title)}</div><div class="s">${esc(it.sub)}</div></button>`;
  }

  function setList(id, items) { lists.set(id, items.map((i) => i.key)); return items; }
  const grid = (id, items, shape) => `<div class="grid ${shape}">${items.map((i, n) => card(i, id, shape, n)).join('')}</div>`;
  const skeleton = (n) => `<div class="grid video">${Array.from({ length: n || 8 }, () => '<div class="skel"></div>').join('')}</div>`;


  // ---------- Últimas escuchadas (solo en este dispositivo) ----------
  const recentStore = safeStorage();
  function recentList() { try { const a = JSON.parse(recentStore.getItem('ls.recent') || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.id && x.src) : []; } catch (e) { return []; } }
  function recentPush(it) {
    if (!it || it.src === 'cat') return;
    const slim = { src: it.src, id: it.id, title: it.title, artist: it.artist, sub: it.sub, duration: it.duration, thumb: it.thumb, kind: it.kind };
    try { recentStore.setItem('ls.recent', JSON.stringify([slim, ...recentList().filter((x) => x.src + ':' + x.id !== it.src + ':' + it.id)].slice(0, 12))); } catch (e) { /* sin almacenamiento */ }
  }

  // ---------- Historial de escucha (solo en este dispositivo): «Seguir escuchando», «Hecho para ti» y «Tu semana» ----------
  // Una canción cuenta como escuchada cuando ha sonado 30 s (o la mitad, si es más corta). No sale del móvil.
  function historyList() { try { const a = JSON.parse(recentStore.getItem('ls.history') || '[]'); return Array.isArray(a) ? a.filter((e) => e && e.item && e.item.id && e.item.src) : []; } catch (e) { return []; } }
  function historyAdd(it) {
    if (!it || it.src === 'cat') return;
    const g = it.artist ? { artist: LS.cleanArtistName(it.artist) } : LS.guessTrack(it.title, String(it.sub || '').split(' · ')[0]);
    const item = { src: it.src, id: it.id, title: it.title, artist: it.artist, sub: it.sub, duration: it.duration, thumb: it.cover || it.thumb, kind: it.kind };
    const list = [{ item, artist: g.artist || '', at: Date.now() }, ...historyList()].slice(0, LS.HISTORY_MAX);
    try { recentStore.setItem('ls.history', JSON.stringify(list)); } catch (e) { /* sin espacio: se queda sin guardar */ }
  }

  // Prueba «Audio sin freno»: cuánto se oyó de cada canción (para el gusto) y dónde se dejó (para seguir al volver)
  const experimentOn = () => !!store.settings.get().gapless;
  function listenDone(it, time, duration) {
    if (!experimentOn() || !it || !(duration > 0)) return;
    const list = historyList(), i = list.findIndex((e) => e.item.src === it.src && e.item.id === it.id && Date.now() - e.at < 30 * 60e3);
    if (i < 0) return;       // no llegó a contar como escuchada (menos de 30 s): no cuenta ni a favor ni en contra
    list[i].frac = Math.max(0, Math.min(1, time / duration));
    try { recentStore.setItem('ls.history', JSON.stringify(list)); } catch (e) { /* sin espacio */ }
  }
  function resumeLoad() { try { return JSON.parse(recentStore.getItem('ls.resume') || 'null'); } catch (e) { return null; } }
  function resumeSave(force) {
    if (!experimentOn() || !S.now) return;
    if (!force && Math.abs(S.time - (S.resumeSavedAt || 0)) < 5) return;   // como mucho cada ~5 s de canción
    const rec = LS.resumeRecord({ src: S.now.src, id: S.now.id, title: S.now.title, artist: S.now.artist, sub: S.now.sub, duration: S.now.duration, thumb: S.now.cover || S.now.thumb, kind: S.now.kind, url: S.now.src === 'yt' ? undefined : S.now.url }, S.time, S.duration, Date.now());
    try { if (rec) { recentStore.setItem('ls.resume', JSON.stringify(rec)); S.resumeSavedAt = S.time; } } catch (e) { /* sin espacio */ }
  }
  // Al abrir: si había una canción a medias, queda en la barra en pausa; al dar a play sigue desde ese segundo
  function resumeRestore() {
    if (!experimentOn() || S.now) return;
    const rec = resumeLoad();
    if (!LS.resumeUsable(rec, Date.now(), Native.platform === 'web' ? 1 : 30)) return;   // demo web: solo si fue hace menos de un día
    const it = savedItem(rec.item);
    S.queue = [it]; S.index = 0; S.now = it; S.time = rec.time; S.duration = rec.duration || it.duration || 0;
    S.audioOnly = it.src === 'yt'; S.userPause = true; S.wantPlay = false; S.resumeAt = rec.time;
    updateBar();
    $('#elapsed').textContent = LS.formatTime(S.time); $('#total').textContent = LS.formatTime(S.duration);
  }

  // Color de la carátula (si el navegador deja leerla); si no, un tono estable según la canción
  function artHue(url, id, apply) {
    apply({ h: hue(id), s: 62, l: 36 });
    if (!url) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 20;
        const g = c.getContext('2d', { willReadFrequently: true });
        const w = img.naturalWidth, h = img.naturalHeight;
        g.drawImage(img, w * 0.24, h * 0.12, w * 0.52, h * 0.76, 0, 0, 20, 20);   // solo el centro: se ignoran las barras de los lados
        const col = LS.coverColor(g.getImageData(0, 0, 20, 20).data);
        apply({ h: col.h === null ? hue(id) : col.h, s: col.h === null ? 10 : col.s, l: col.l });
      } catch (e) { /* imagen de otro origen sin permiso: se queda el tono por defecto */ }
    };
    img.src = url;
  }

  // ---------- Radio de YouTube Music y carátulas cuadradas ----------
  async function radioFor(it) {
    let id = it.src === 'yt' ? it.id : '';
    if (!id) { const r = await musicSearch((it.sub || '') + ' ' + it.title); id = r[0] && r[0].id; }
    if (!id) return [];
    return ytmPost(LS.MUSIC_NEXT_URL, LS.radioBody(id), 'radio|' + id, (j) => LS.parseYtmRadio(j, id));
  }
  // Si el vídeo solo trae un fotograma («vevo»…), se busca la misma canción en YouTube Music para usar su portada cuadrada
  async function findCover(it) {
    if (it.src !== 'yt' || it.cover !== undefined || LS.isSquareCover(it.thumb)) return;
    it.cover = '';
    try {
      const pick = LS.pickCoverSong(await musicSearch(LS.coverQuery(it.title, String(it.sub || '').split(' · ')[0])), it.id, it.title, String(it.sub || '').split(' · ')[0]);
      if (!pick) return;
      it.cover = pick.art;
      if (S.now === it) { updateBar(); updateNp(); }
    } catch (e) { /* sin conexión: se queda el fotograma */ }
  }
  const artOf = (it) => it.cover || it.thumb || '';

  // ---------- Navegación ----------
  const PAGES = ['home', 'music', 'videos', 'library', 'settings', 'artist', 'week', 'lista'];
  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
    S.page = PAGES.includes(parts[0]) ? parts[0] : 'home';
    S.artist = S.page === 'artist' ? LS.artistFromParts(parts) : '';
    S.sub = S.page === 'library' ? (parts[1] === 'downloads' ? 'downloads' : parts[1] === 'pl' && parts[2] ? 'pl:' + parts[2] : 'saved') : 'saved';
    $$('#nav [data-page]').forEach((b) => b.classList.toggle('on', b.dataset.page === (S.page === 'artist' ? 'music' : S.page === 'lista' ? (S.coll && S.coll.kind === 'album' ? 'music' : 'home') : S.page)));   // el artista y sus álbumes se ven dentro de Música; las radios, en Inicio
    $('#topSettings').classList.toggle('on', S.page === 'settings');
    render();
  }
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  // El apartado decide qué se muestra: en Música solo música, en Vídeos solo vídeos; en Inicio, el filtro.
  // La página de un artista es parte de Música: sus canciones suenan como música (solo sonido), no como vídeo
  const scopeNow = () => (S.page === 'music' || S.page === 'artist' || S.page === 'lista' ? 'track' : S.page === 'videos' ? 'video' : S.scope);

  function render() {
    if (videoMode() === 'full' && S.now && !S.audioOnly) setVideoMode('pip');     // navegar minimiza el vídeo en lugar de taparlo todo
    closeOverlays();
    const id = ++S.renderId;
    const v = $('#view');
    v.classList.remove('in'); void v.offsetWidth; v.classList.add('in');
    $('#main').scrollTop = 0;
    if (S.page === 'home') return renderHome(v, id);
    if (S.page === 'music') return renderMusic(v, id);
    if (S.page === 'videos') return renderVideos(v, id);
    if (S.page === 'library') return renderLibrary(v, id);
    if (S.page === 'artist') return renderArtist(v, id);
    if (S.page === 'week') return renderWeek(v);
    if (S.page === 'lista') return renderColl(v, id);
    return renderSettings(v);
  }

  function chips(items, current, attr) {
    return `<div class="chips">${items.map(([val, label]) => `<button class="chip ${val === current ? 'on' : ''}" data-${attr}="${esc(val)}">${esc(label)}</button>`).join('')}</div>`;
  }

  // ---------- Artistas de la semana (lista fija que rota cada semana; sin servicio externo) ----------
  const TOP_ARTISTS = ['Bad Bunny', 'Taylor Swift', 'Karol G', 'The Weeknd', 'Shakira', 'Feid', 'Drake', 'Rosalía', 'Peso Pluma', 'Dua Lipa',
    'Billie Eilish', 'Quevedo', 'Ed Sheeran', 'Rauw Alejandro', 'Bruno Mars', 'Anuel AA', 'Coldplay', 'Mora', 'Olivia Rodrigo', 'J Balvin',
    'Daddy Yankee', 'Ariana Grande', 'Myke Towers', 'Imagine Dragons', 'Maluma', 'Harry Styles', 'Aitana', 'Lola Índigo', 'Morad', 'Eminem'];
  // Portada de un disco de cada artista de la lista, ya resuelta (MusicBrainz) para que salga al instante; los que faltan se buscan después
  const ARTIST_COVER = { "Bad Bunny": 'b3073a10-2d7c-484c-b387-e49ae629da3d', "Taylor Swift": '9ae7e7e9-ac40-4874-bd43-d77a9bb9b617', "Karol G": '2928f830-b86c-457f-9684-95f5bc7f4c04', "The Weeknd": '14f83b04-2b9e-4974-9169-476f26475be3', "Shakira": 'f04254be-6a7b-4137-bffa-a2236ab8433e', "Feid": '3a1a8d6e-85d3-4f75-8d73-827dc590a9b4', "Drake": '34009a25-def9-4e37-b3be-803b154902c0', "Rosalía": 'bb3ec118-57df-4eb9-a8fe-a26a70a7dbe0', "Peso Pluma": 'fc474abc-71f9-487b-a3b5-7162b1136a26', "Dua Lipa": 'c358634d-b58d-4635-aca3-246cee2577f0', "Billie Eilish": '02a544b3-0459-42c7-bd9c-047162e7b67a', "Quevedo": '87635467-6804-404a-b95f-a862a07a5d27', "Ed Sheeran": '2068661d-b968-402f-adc9-bc42dda441a9', "Bruno Mars": 'a868464a-2e60-484b-bacd-aaeaee71284e', "Anuel AA": 'ddbbc5f3-5393-4e1d-b513-e7c6f3b8271d', "Coldplay": '3988c875-b35f-4c3e-b143-ccb484d45347', "Mora": '130d3966-a94b-437f-b921-1706e0ffafff', "Olivia Rodrigo": '4c4eee61-da1e-4115-8eb9-07e5b671fefe', "J Balvin": '9cd0edd6-f719-4d83-86cb-a01594885b4f', "Daddy Yankee": '45fbc014-1184-43ad-a907-94b73af33374', "Ariana Grande": '2b8f453f-ffd6-4860-8742-7cff1c2feae3', "Myke Towers": 'e3b39cf3-52c0-4e7a-8e78-830f75ff7fc5', "Maluma": '7a4f6e7c-f016-4513-89d6-2bd692fdeb2b', "Harry Styles": '8676b232-108c-4229-be09-f1b09b0ec5f6', "Aitana": '9b76aa9f-d6cb-4f4c-a037-ed7dcbeeafa3', "Lola Índigo": 'cbba1116-d884-4654-b0ca-232e4d4b57ba', "Morad": 'dcb511dc-e78a-4677-8d2d-1262cef381d8', "Eminem": '2133f99e-22e7-48c9-a818-914265089e51', "Rauw Alejandro": '786f5aec-d59c-491c-aee6-baaff09a81c8' };
  // País del usuario (idioma del sistema; ?pais=XX lo fuerza en pruebas)
  function userCc() {
    const forced = ((new URLSearchParams(location.search)).get('pais') || '').toUpperCase();
    return /^[A-Z]{2}$/.test(forced) ? forced : LS.userCountry(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);
  }

  // Éxitos del país: las listas oficiales de YouTube («Los 100 vídeos musicales más populares en …»), que se actualizan solas
  async function countryHits(cc) {
    const lists = await ytmPost(LS.MUSIC_BROWSE_URL, LS.musicBrowseBody(LS.CHARTS_BROWSE_ID, cc), 'listas|' + cc + '|' + new Date().toISOString().slice(0, 13), LS.parseYtmChartLists);
    const pick = LS.pickHitsList(lists);
    if (!pick) return [];
    return ytmTracksOf(pick.id, {});
  }

  // Géneros siempre al día: la lista oficial de YouTube Music de su categoría («Éxitos actuales del dance», «Hot Reggaeton»…), que YouTube
  // renueva cada semana. Esas listas son iguales en todos los países: primero van los artistas del ranking de tu país.
  async function genreSongs(genre, cc) {
    const src = LS.genreSource(genre);
    if (!src) return { songs: [], title: '' };
    const hour = new Date().toISOString().slice(0, 13);
    const cats = await ytmPost(LS.MUSIC_BROWSE_URL, LS.musicBrowseBody(LS.MOODS_BROWSE_ID), 'moods|' + hour.slice(0, 10), LS.parseYtmMoodCategories);
    const cat = LS.findCategory(cats, src.category);
    if (!cat) return { songs: [], title: '' };
    const lists = await ytmPost(LS.MUSIC_BROWSE_URL, LS.musicCategoryBody(cat.params), 'categoria|' + cat.params + '|' + hour, LS.parseYtmChartLists);
    const pick = LS.pickGenrePlaylist(lists, src.prefer);
    if (!pick) return { songs: [], title: '' };
    let songs = await ytmTracksOf(pick.id, {});
    try {
      const ranking = await ytmPost(LS.MUSIC_BROWSE_URL, LS.musicBrowseBody(LS.CHARTS_BROWSE_ID, cc), 'ranking|' + cc + '|' + hour, LS.parseYtmChartArtists);
      songs = LS.boostByArtists(songs, ranking.map((a) => a.name));
    } catch (e) { /* sin ranking del país: se queda el orden de la lista */ }
    return { songs, title: pick.title };
  }

  // «Artistas de la semana»: el ranking real de YouTube Music («Artistas principales»), que se actualiza solo; si no está disponible, la lista fija
  async function loadTopArtists(renderId) {
    try {
      const country = userCc();
      const chart = (cc) => ytmPost(LS.MUSIC_BROWSE_URL, LS.musicBrowseBody(LS.CHARTS_BROWSE_ID, cc), 'ranking|' + cc + '|' + new Date().toISOString().slice(0, 13), LS.parseYtmChartArtists);
      let list = await chart(country);
      if (list.length < 6 && country !== 'ES') list = await chart('ES');     // país sin ranking: el de España
      const row = $('#topArtistsRow');
      if (renderId !== S.renderId || !row || list.length < 6) return;
      row.innerHTML = list.slice(0, 14).map((a, i) => `<button class="aitem" data-act="artist" data-name="${esc(a.name)}"${a.art ? ' data-photo="1"' : ''} aria-label="Puesto ${i + 1}: ${esc(a.name)}">
        <span class="aav" style="background:${a.art ? `url('${esc(a.art)}') center / cover, ` : ''}linear-gradient(135deg,hsl(${hue(a.name)} 70% 50%),#2a2a38)">${a.art ? '' : esc(a.name.trim()[0] || '?')}</span><span class="an">${esc(a.name)}</span></button>`).join('');
      const h = $('#topArtistsTitle'); if (h) h.textContent = 'Artistas más escuchados';
    } catch (e) { /* sin ranking: se queda la lista fija */ }
  }

  function topArtistsHtml() {
    const week = Math.floor(Date.now() / (7 * 864e5)), n = TOP_ARTISTS.length, start = (week * 7) % n;
    const list = Array.from({ length: 12 }, (_, i) => TOP_ARTISTS[(start + i) % n]);
    return `<section><h2 id="topArtistsTitle">Artistas de la semana</h2><div class="shelf artists" id="topArtistsRow">${list.map((a) => `<button class="aitem" data-act="artist" data-name="${esc(a)}">
      <span class="aav" style="${ARTIST_COVER[a] ? `background:url('${LS.coverUrl(ARTIST_COVER[a], 250)}') center / cover, ` : 'background:'}linear-gradient(135deg,hsl(${hue(a)} 70% 50%),#2a2a38)">${ARTIST_COVER[a] ? '' : esc(a.trim()[0])}</span><span class="an">${esc(a)}</span></button>`).join('')}</div></section>`;
  }

  // La foto de cada artista es la portada de uno de sus discos (MusicBrainz + Cover Art Archive, con caché de 7 días); mientras tanto, la inicial
  const imageOk = (url) => new Promise((res) => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = url; });
  async function loadArtistCovers(id) {
    for (const b of document.querySelectorAll('.aitem')) {
      if (id !== S.renderId) return;
      if (ARTIST_COVER[b.dataset.name] || b.dataset.photo) continue;
      const av = b.querySelector('.aav');
      try {
        const { albums } = await artistInfo(b.dataset.name);
        for (const al of albums.slice(0, 4)) {
          const url = LS.coverUrl(al.id, 250);
          if (id !== S.renderId) return;
          if (await imageOk(url)) { av.style.backgroundImage = `url("${url}")`; av.style.backgroundSize = "cover"; av.style.backgroundPosition = "center"; av.textContent = ''; break; }
        }
      } catch (e) { /* sin ficha o sin conexión: se queda la inicial */ }
    }
  }

  // ---------- Inicio ----------
  async function renderHome(v, id) {
    const q = S.query, sc = S.scope;
    const hr = new Date().getHours(), greet = hr < 6 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches';
    v.innerHTML = `<h1>${greet}</h1>${chips([['all', 'Todo'], ['track', 'Música'], ['video', 'Vídeos']], sc, 'scope')}
      ${q ? `<p class="hint">${sc === 'track' ? 'Canciones' : sc === 'video' ? 'Vídeos' : 'Resultados'} para «${esc(q)}».</p>` : ''}
      <section id="hero" class="hero" hidden></section>
      <section id="mixRow" hidden><h2>Hecho para ti: tus radios</h2><div class="shelf mixes" id="mixGrid"></div></section>
      <section id="recentRow" hidden><h2>Seguir escuchando</h2><div id="recentGrid"></div></section>
      <div id="weekCta"></div>
      ${q ? '' : topArtistsHtml()}
      <section><h2 id="hitsTitle">${q ? 'Resultados en YouTube' : sc === 'track' ? 'Canciones del momento' : sc === 'video' ? 'Videoclips del momento' : 'Éxitos del momento'}</h2>
      <div id="hits">${skeleton()}</div></section>
      <section id="savedRow" hidden><h2>De tu biblioteca</h2><div id="savedGrid"></div></section>`;
    if (!q) { renderHero(); setTimeout(() => loadReleases(id), 1500); setTimeout(() => loadArtistCovers(id), 800); loadTopArtists(id); }
    const hist = historyList();
    const recent = (hist.length ? LS.recentDistinct(hist, 14) : recentList()).map(savedItem);
    if (!q && hist.length) {
      const w = LS.weekSummary(hist, Date.now());
      if (w.plays) $('#weekCta').innerHTML = `<button class="weekcta" data-page="week">${LS.icon('music')}<div><b>Tu semana</b><span>≈ ${Math.round(w.minutes)} min · ${w.songs} canciones · ${w.artists} artistas</span></div></button>`;
    }
    if (!q && feat('mixes')) loadMixes(id);   // siempre: también con lo último que pusiste, tu biblioteca y tu género, sin esperar a juntar escuchas
    if (!q && recent.length) { $('#recentRow').hidden = false; $('#recentGrid').innerHTML = `<div class="shelf">${setList('home-recent', recent) && recent.map((i, n) => card(i, 'home-recent', 'video', n)).join('')}</div>`; }
    const saved = store.library.items().slice(0, 8).map(savedItem);
    if (!q && saved.length) { $('#savedRow').hidden = false; $('#savedGrid').innerHTML = grid(setList('home-saved', saved) && 'home-saved', saved, 'video'); }
    await showResults('#hits', id, 'home');
  }

  // «Hecho para ti»: cada mezcla es la radio de su canción semilla y, si es de un artista, también sus canciones, alternadas
  const mixCache = { at: 0, sig: '', data: [] };
  // Género favorito: cuenta las veces que abres cada género en Música (solo en este dispositivo)
  function genreCounts() { try { const o = JSON.parse(recentStore.getItem('ls.genres') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function genreBump(g) { const o = genreCounts(); o[g] = (Number(o[g]) || 0) + 1; try { recentStore.setItem('ls.genres', JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
  const artistOf = (it) => (it.artist ? LS.cleanArtistName(it.artist) : LS.guessTrack(it.title, String(it.sub || '').split(' · ')[0]).artist) || '';
  async function genreRadio(genre) {
    const cc = userCc();
    let songs = [];
    try { songs = genre === LS.GENRES[0] ? await countryHits(cc) : (await genreSongs(genre, cc)).songs; } catch (e) { songs = []; }
    if (songs.length < 6) { try { songs = await musicSearch(LS.genreQuery(genre, new Date().getFullYear()) + ' ' + LS.countryName(cc)); } catch (e) { /* sin lista */ } }
    return songs;
  }
  async function loadMixes(id) {
    const now = Date.now(), hist = historyList();
    const gate = experimentOn() ? LS.radioGate(hist, now) : null;   // prueba: además de las canciones, pasan 2 días de calendario
    const prog = gate ? gate.prog : LS.radioProgress(hist);
    if (gate ? !gate.ready : !prog.ready) {      // aún no hay base para radios buenas: se enseña cuánto falta
      if (id !== S.renderId || !$('#mixGrid')) return;
      if ($('#mixGrid').tagName !== 'DIV') $('#mixGrid').outerHTML = '<div class="shelf mixes" id="mixGrid"></div>';
      $('#mixGrid').innerHTML = `<div class="mixprog" role="group" aria-label="Progreso de tus radios"><b>Tus radios están en camino</b>
        <p>${gate && prog.ready && gate.readyOn ? 'Ya tengo tus canciones. Para acertar mejor, tus radios y recomendaciones se abren el ' + new Date(gate.readyOn).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + '.' : 'Escucha ' + prog.need + ' canciones (cuenta a partir de 30 segundos cada una)' + (gate ? ' y deja pasar ' + LS.RADIO_DAYS + ' días' : '') + ' y te preparo radios con lo que más te gusta, más una de descubrimiento.'}</p>
        <div class="mixprog-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${prog.need}" aria-valuenow="${prog.count}"><i style="width:${Math.round((prog.count / prog.need) * 100)}%"></i></div>
        <small>${prog.count} de ${prog.need}</small></div>`;
      $('#mixRow').hidden = false;
      return;
    }
    const signals = LS.mixSignals(hist, recentList(), store.library.items(), now, artistOf);
    const genre = LS.favoriteGenre(genreCounts(), LS.GENRES);
    const sig = genre + '|' + signals.length;
    if (now - mixCache.at > 30 * 60 * 1000 || sig !== mixCache.sig) {
      mixCache.at = now; mixCache.sig = sig;
      const built = [];
      const planned = LS.mixesFrom(signals, now, { genre });
      for (const mix of planned) {
        try {
          let songs;
          if (mix.kind === 'genre') songs = (await genreRadio(mix.genre)).filter((m) => m.duration > 0 && m.duration <= 900).slice(0, 30);
          else {
            const radio = await radioFor(mix.seed);
            let own = [];
            if (mix.kind === 'artist') { try { own = (await musicSearch(mix.artist)).filter((m) => LS.isSong({ title: m.title, duration: m.duration })); } catch (e) { own = []; } }
            songs = LS.interleave([own, radio], (m) => m.id, [], 40).filter((m) => m.duration > 0 && m.duration <= 900).slice(0, 30);
          }
          if (songs.length >= 6) built.push({ mix, songs });
        } catch (e) { /* esa mezcla no se pudo hacer */ }
      }
      // «Descubre algo nuevo»: la radio de tu artista favorito, solo con artistas que aún no has escuchado
      const fav = planned.find((m) => m.kind === 'artist');
      if (fav) {
        try {
          const heard = new Set(hist.map((e) => LS.fold(e.artist || artistOf(e.item))).filter(Boolean));
          const songs = LS.discoverPick((await radioFor(fav.seed)).filter((m) => m.duration > 0 && m.duration <= 900), heard, 30);
          if (songs.length >= 6) { const at = built.findIndex((b) => b.mix.kind === 'genre'); built.splice(at < 0 ? built.length : at, 0, { mix: { kind: 'discover', title: 'Descubre algo nuevo', artist: '', seed: fav.seed }, songs }); }
        } catch (e) { /* sin descubrimiento esta vez */ }
      }
      mixCache.data = built;
    }
    if (id !== S.renderId || !$('#mixGrid') || !mixCache.data.length) return;
    if ($('#mixGrid').tagName !== 'DIV') $('#mixGrid').outerHTML = '<div class="shelf mixes" id="mixGrid"></div>';
    $('#mixGrid').innerHTML = mixCache.data.map(({ mix, songs }, i) => {
      const items = setList('mix' + i, songs.map(musicItem));
      const arts = [...new Set(items.map((x) => x.thumb).filter(Boolean))].slice(0, 4);
      const artists = [...new Set(songs.map((m) => String(m.channel || '').split(' · ')[0].trim()).filter(Boolean))].slice(0, 3);
      return `<div class="mixcard"><button class="mixbtn" style="--mh:${hue(mix.artist + mix.kind)}" data-act="mix" data-list="mix${i}" data-title="${esc(mix.title)}" data-blurb="${esc(artists.length ? artists.join(', ') + ' y más' : songs.length + ' canciones')}" aria-label="${esc(mix.title)}">
        <div class="mosaic${arts.length < 4 ? ' one' : ''}">${(arts.length < 4 ? arts.slice(0, 1) : arts).map((u) => `<img loading="lazy" alt="" src="${esc(u)}">`).join('')}
        <div class="lab"><small>${mix.kind === 'artist' ? 'MEZCLA' : mix.kind === 'genre' ? 'RADIO' : mix.kind === 'discover' ? 'DESCUBRE' : 'PORQUE ESCUCHASTE'}</small><b>${esc(mix.kind === 'artist' ? mix.artist : mix.kind === 'genre' ? mix.genre : mix.kind === 'discover' ? 'Nuevo para ti' : mix.seed.title)}</b></div><span class="strip"></span></div></button>
        <div class="t">${esc(mix.title)}</div><div class="s">${esc(artists.length ? artists.join(', ') + ' y más' : songs.length + ' canciones')}</div></div>`;
    }).join('');
    $('#mixRow').hidden = false;
  }

  // ---------- Tu semana ----------
  const DAYN = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  function renderWeek(v) {
    const w = LS.weekSummary(historyList(), Date.now());
    if (!w.plays) {
      v.innerHTML = `<h1>Tu semana</h1><p class="hint">Aún no hay escuchas esta semana. Pon música (cuenta a partir de 30 segundos por canción) y vuelve por aquí.</p>`;
      return;
    }
    const pct = w.change === null ? '' : (w.change >= 0 ? '+' : '') + Math.round(w.change * 100) + ' % que la semana anterior';
    const star = w.topArtists[0];
    const topItems = setList('week', w.topSongs.map((s) => savedItem(s.song)));
    const max = Math.max(1, ...w.byDay);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    v.innerHTML = `<h1>Tu semana</h1><p class="hint">Lo que has escuchado en los últimos 7 días. Se calcula solo en este dispositivo.</p>
      <div class="wtiles"><div class="wtile"><b>≈ ${Math.round(w.minutes)}</b><span>minutos escuchados</span>${pct ? `<small>${esc(pct)}</small>` : ''}</div>
        <div class="wtile"><b>${w.songs}</b><span>${w.songs === 1 ? 'canción distinta' : 'canciones distintas'}</span></div>
        <div class="wtile"><b>${w.artists}</b><span>${w.artists === 1 ? 'artista' : 'artistas'}</span></div></div>
      ${star ? `<div class="wstar" style="--sh:${hue(star.artist)}">${star.top.thumb ? `<img alt="" src="${esc(star.top.thumb)}">` : ''}<div class="in"><small>TU ARTISTA DE LA SEMANA</small><b>${esc(star.artist)}</b>
        <span>${star.plays} ${star.plays === 1 ? 'escucha' : 'escuchas'} · lo que más sonó: «${esc(star.top.title)}»</span>
        <div class="row-actions"><button class="primary" data-act="artist" data-name="${esc(star.artist)}">Ver artista</button></div></div></div>` : ''}
      <div class="wcols"><section><h2>Artistas más escuchados</h2>${w.topArtists.map((a, i) => `<button class="wrow" data-act="artist" data-name="${esc(a.artist)}">
          <span class="n">${i + 1}</span><span class="p round" style="--ph:${hue(a.artist)}">${a.top.thumb ? `<img alt="" loading="lazy" src="${esc(a.top.thumb)}">` : ''}</span>
          <span class="x"><b>${esc(a.artist)}</b><span>${a.plays} ${a.plays === 1 ? 'escucha' : 'escuchas'}</span></span></button>`).join('')}</section>
        <section><h2>Canciones más escuchadas</h2>${w.topSongs.map((s, i) => `<button class="wrow" data-act="play" data-key="${esc(topItems[i].key)}" data-list="week">
          <span class="n">${i + 1}</span><span class="p" style="--ph:${hue(s.song.id)}">${s.song.thumb ? `<img alt="" loading="lazy" src="${esc(s.song.thumb)}">` : ''}</span>
          <span class="x"><b>${esc(s.song.title)}</b><span>${esc(s.artist)} · ${s.plays} ${s.plays === 1 ? 'vez' : 'veces'}</span></span></button>`).join('')}</section></div>
      <section><h2>Día a día</h2><div class="wdays">${w.byDay.map((m, i) => {
        const isToday = w.days[i] === today.getTime(), h = m <= 0 ? 3 : Math.max(6, 130 * m / max);
        return `<div class="wday${isToday ? ' today' : ''}${m <= 0 ? ' zero' : ''}" title="${isToday ? 'Hoy' : DAYN[new Date(w.days[i]).getDay()]}: ${m <= 0 ? 'nada' : '≈ ' + Math.round(m) + ' min'}">${m > 0 && (m >= max || isToday) ? Math.round(m) + ' min' : ''}<i style="height:${h}px"></i>${isToday ? 'hoy' : DAYN[new Date(w.days[i]).getDay()]}</div>`;
      }).join('')}</div><p class="note">Minutos aproximados: cada escucha cuenta la duración de la canción.</p></section>`;
  }

  async function showResults(target, id, listId) {
    const sc = scopeNow(), q = S.query.trim();
    const box = $(target);
    try {
      let list, items;
      if (q.length === 1) { box.innerHTML = '<p class="hint">Escribe al menos dos letras.</p>'; return; }
      // Sin búsqueda, «Éxitos»: el top oficial del país (YouTube). Los demás géneros se buscan con el nombre del país para que salga lo de allí.
      const cc = userCc(), cName = LS.countryName(cc), genre = S.page === 'music' ? S.genre : LS.GENRES[0];
      if (!q && genre === LS.GENRES[0] && !(S.page === 'music' && S.genre !== LS.GENRES[0])) {
        let hits = [];
        try { hits = await countryHits(cc); } catch (e) { hits = []; }
        hits = hits.filter((m) => m.duration === 0 || LS.isSong({ title: m.title, duration: m.duration }));
        if (hits.length >= 10) {
          if (id !== S.renderId) return;
          const mk = sc === 'track' ? musicItem : (m) => ytItem({ id: m.id, title: m.title, channel: m.channel, duration: m.duration, published: '' });
          const its = setList(listId, hits.slice(0, 60).map(mk));
          box.innerHTML = grid(listId, its, sc === 'track' ? 'track' : 'video');
          const h = $('#hitsTitle'); if (h) h.textContent = 'Éxitos del momento en ' + cName;
          return;
        }
      }
      if (!q && S.page === 'music' && S.genre !== LS.GENRES[0]) {
        let g = { songs: [], title: '' };
        try { g = await genreSongs(S.genre, cc); } catch (e) { /* si falla, la búsqueda de siempre */ }
        const songs = g.songs.filter((m) => m.duration === 0 || LS.isSong({ title: m.title, duration: m.duration }));
        if (songs.length >= 10) {
          if (id !== S.renderId) return;
          const its = setList(listId, songs.slice(0, 80).map(sc === 'track' ? musicItem : (m) => ytItem({ id: m.id, title: m.title, channel: m.channel, duration: m.duration, published: '' })));
          box.innerHTML = grid(listId, its, sc === 'track' ? 'track' : 'video');
          const h = $('#hitsTitle'); if (h && g.title) h.textContent = S.genre + ' · ' + g.title;
          return;
        }
      }
      // El país solo se añade a la búsqueda de «Éxitos»: con los géneros desviaba los resultados (Electrónica salía rock en español)
      const near = S.page === 'music' && S.genre !== LS.GENRES[0] ? '' : ' ' + cName;
      let recent = [];
      if (!q) {
        try { recent = (await ytSearch(LS.recentQuery(S.page === 'music' ? S.genre : LS.GENRES[0], new Date().getFullYear()) + near, { thisWeek: true })).filter((v) => LS.isSong(v) && !LS.isLive(v) && v.duration <= 480).slice(0, 8); } catch (e) { recent = []; }
      }
      const withRecent = (arr, mk) => { const ids = new Set(recent.map((v) => v.id)); return recent.map(mk).concat(arr.filter((x) => !ids.has(x.id))); };
      if (sc === 'track') {
        try {
          const songs = await musicSearch(q || (LS.genreQuery(S.page === 'music' ? S.genre : LS.GENRES[0], new Date().getFullYear()) + near));
          items = songs.filter((m) => LS.isSong({ title: m.title, duration: m.duration })).map(musicItem);
          if (!items.length) items = null;
        } catch (e) { items = null; }   // si YouTube Music falla, se usa la búsqueda normal
      }
      if (items) list = null;
      else if (q) list = await ytSearch(sc === 'track' ? q + ' audio' : q, { videosOnly: true });
      else if (S.page === 'music' && S.genre !== LS.GENRES[0]) list = await ytSearch(S.genre + ' official music video', { videosOnly: true });
      else list = await ytSearch('official music video ' + new Date().getFullYear(), { videosOnly: true });
      if (id !== S.renderId) return;
      if (items && recent.length) items = withRecent(items, (v) => ytItem(v));
      if (!items) {
        list = sc === 'track' ? list.filter(LS.isSong) : sc === 'video' ? list.filter(LS.isVideo) : (q ? list.filter((x) => !LS.isLive(x)) : list.filter(LS.isSong));
        items = (recent.length ? withRecent(list, (v) => v) : list).map(ytItem);
      }
      items = setList(listId, items);
      box.innerHTML = items.length ? grid(listId, items, sc === 'track' ? 'track' : 'video') : '<p class="hint">Sin resultados en YouTube.</p>';
      if (sc === 'track' && q.length > 1) addMusicExtras(box, q, id);
      if (sc === 'track' && q.length > 1) box.insertAdjacentHTML('afterbegin', `<p><button class="chip" data-act="artist" data-name="${esc(q)}">Ver la página de artista «${esc(q)}»</button></p>`);
    } catch (e) {
      if (id === S.renderId) box.innerHTML = `<p class="hint err">No se pudo buscar en YouTube: ${esc(e.message)}</p>`;
    }
  }

  // Búsquedas en Música: además de las canciones, los artistas y los álbumes que coinciden (un álbum pulsado suena entero)
  async function addMusicExtras(box, q, renderId) {
    try {
      const [artists, albums] = await Promise.all([ytmArtistsFor(q).catch(() => []), ytmAlbumsFor(q).catch(() => [])]);
      if (renderId !== S.renderId || !box.isConnected) return;
      // Solo lo relacionado con lo que se buscó: los artistas que coinciden (o el primero) y primero los álbumes de ese artista
      const want = LS.normName(q);
      const near = (t) => { const n = LS.normName(t); return !!n && (n.includes(want) || want.includes(n)); };
      const arts = (artists.filter((x) => near(x.name)).length ? artists.filter((x) => near(x.name)) : artists.slice(0, 1)).slice(0, 3);
      const rank = (x) => (near(x.artist) ? 0 : near(x.title) ? 1 : 2);
      const albs = albums.map((x, i) => ({ x, i })).sort((u, v) => rank(u.x) - rank(v.x) || u.i - v.i).map((o) => o.x).filter((x) => rank(x) < 2 || albums.length <= 4).slice(0, 8);
      if (!arts.length && !albs.length) return;
      const html = `<div class="extras">${arts.length ? `<p class="hint">Artistas</p><p class="chips">${arts.map((a) => `<button class="chip" data-act="artist" data-name="${esc(a.name)}">${esc(a.name)}</button>`).join('')}</p>` : ''}
        ${albs.length ? `<p class="hint">Álbumes (se reproducen enteros)</p><div class="shelf">${albs.map((al) => `<button class="card track" data-act="album" data-id="${esc(al.id)}" data-artist="${esc(al.artist)}" data-title="${esc(al.title)}" data-art="${esc(al.art)}">
          <div class="thumb" style="--h:${hue(al.id)}"><img loading="lazy" alt="" src="${esc(al.art)}" onerror="this.remove()"></div>
          <div class="t">${esc(al.title)}</div><div class="s">${esc([al.artist, al.year, al.kind].filter(Boolean).join(' · '))}</div></button>`).join('')}</div>` : ''}</div>`;
      const old = box.querySelector('.extras'); if (old) old.remove();
      box.insertAdjacentHTML('afterbegin', html);
    } catch (e) { /* sin artistas ni álbumes: quedan las canciones */ }
  }

  // ---------- Anuncio de lanzamientos ----------
  async function loadReleases(id) {
    if (S.releases.length) return;
    try {
      const [latin, world] = await Promise.all([
        ytSearch('nuevo lanzamiento oficial video musical ' + LS.countryName(userCc()), { thisWeek: true }),
        ytSearch('estreno música oficial video ' + LS.countryName(userCc()), { thisWeek: true }),
      ]);
      const mixed = [];
      for (let i = 0; i < Math.max(latin.length, world.length); i++) { if (world[i]) mixed.push(world[i]); if (latin[i]) mixed.push(latin[i]); }
      const seen = new Set();
      S.releases = mixed.filter((x) => LS.isSong(x) && x.duration <= 480 && !seen.has(x.id) && seen.add(x.id)).slice(0, 6).map(ytItem);
      setList('releases', S.releases);
      if (id === S.renderId) renderHero();
    } catch (e) { /* sin conexión: no se muestra el anuncio */ }
  }

  function renderHero() {
    const el = $('#hero');
    if (!el || S.page !== 'home' || S.query || !S.releases.length) return;
    const it = S.releases[S.heroIndex % S.releases.length];
    const g = LS.guessTrack(it.title, it.sub);
    el.hidden = false;
    el.style.setProperty('--h', hue(it.id));
    el.innerHTML = `<img alt="" src="https://i.ytimg.com/vi/${esc(it.id)}/${innerWidth < 800 ? 'hqdefault' : 'maxresdefault'}.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${esc(it.id)}/hqdefault.jpg'">
      <div class="shade"></div><div class="txt"><div class="label">NUEVO LANZAMIENTO${it.published ? ' · ' + esc(it.published.toUpperCase()) : ''}</div>
      <div class="big">${esc(g.title)}</div><div class="s">${esc(it.sub)} · ${LS.formatTime(it.duration)}</div>
      <button class="primary" data-act="play" data-key="${esc(it.key)}" data-list="releases">${LS.icon('play')} Reproducir</button></div>
      <div class="dots">${S.releases.map((_, i) => `<button class="dot-b ${i === S.heroIndex % S.releases.length ? 'on' : ''}" data-hero="${i}" aria-label="Novedad ${i + 1} de ${S.releases.length}"><span></span></button>`).join('')}</div>
      ${S.releases.length > 1 ? '<button class="hero-nav l" data-hero="prev" aria-label="Novedad anterior">‹</button><button class="hero-nav r" data-hero="next" aria-label="Novedad siguiente">›</button>' : ''}`;
    el.classList.remove('sl', 'sr'); void el.offsetWidth; el.classList.add(heroDir > 0 ? 'sl' : 'sr');
  }
  // El banner se mueve con el dedo (deslizar a los lados) o con los puntos y las flechas; si lo tocas, deja de cambiar solo un rato
  let heroDir = 1, heroPause = 0;
  function heroGo(to) {
    const n = S.releases.length; if (n < 2) return;
    const cur = S.heroIndex % n;
    const target = to === 'next' ? (cur + 1) % n : to === 'prev' ? (cur + n - 1) % n : Number(to) % n;
    heroDir = to === 'prev' || (typeof to === 'number' && target < cur) ? -1 : 1;
    S.heroIndex = target; heroPause = Date.now() + 25000; buzz(); renderHero();
  }
  (function () {
    const el = $('#view'); let x0 = 0, y0 = 0, active = false;      // #hero se recrea en cada visita: se escucha en el contenedor
    el.addEventListener('touchstart', (e) => { if (!e.target.closest('#hero')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; active = true; heroPause = Date.now() + 25000; }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (!active) return; active = false;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) heroGo(dx < 0 ? 'next' : 'prev');
    }, { passive: true });
    el.addEventListener('touchcancel', () => { active = false; }, { passive: true });
  })();
  setInterval(() => { if (!document.hidden && Date.now() > heroPause && S.releases.length > 1 && S.page === 'home' && !S.query) { heroDir = 1; S.heroIndex = (S.heroIndex + 1) % S.releases.length; renderHero(); } }, 9000);

  // ---------- Música ----------
  async function renderMusic(v, id) {
    const q = S.query;
    v.innerHTML = `<h1>Música</h1><p class="hint">${q ? `Canciones para «${esc(q)}». Solo música, sin vídeo.` : 'Elige un género o busca un artista. Aquí solo hay música y suena sin vídeo.'}</p>
      ${q ? '' : chips(LS.GENRES.map((g) => [g, g]), S.genre, 'genre')}
      <section><h2 id="hitsTitle">${q ? 'Música en YouTube' : esc(S.genre)}</h2><div id="hits">${skeleton()}</div></section>`;
    await showResults('#hits', id, 'music');
  }

  // ---------- Página de artista (catálogo gratuito: MusicBrainz + Cover Art Archive) ----------
  const mbLimit = LS.makeLimiter(1100);
  const mbStore = safeStorage();
  // MusicBrainz responde 503/429 si hay muchas peticiones seguidas: se espera y se reintenta hasta 3 veces
  const mbGet = (url) => mbLimit(async () => {
    for (let i = 0; i < 3; i++) {
      const r = await fetch(url);
      if (r.ok) return r.json();
      if (r.status !== 503 && r.status !== 429) throw new Error('HTTP ' + r.status);
      await new Promise((ok) => setTimeout(ok, 2500 * (i + 1)));
    }
    throw new Error('MusicBrainz está ocupado');
  });
  async function artistInfo(name) {
    const k = 'ls.artist:' + LS.normName(name);
    try { const c = JSON.parse(mbStore.getItem(k) || 'null'); if (c && Date.now() - c.t < 7 * 864e5) return c.d; } catch (e) { /* sin caché */ }
    const a = LS.pickArtist(await mbGet(LS.artistSearchUrl(name)), name);
    let albums = [];
    if (a) { try { albums = LS.parseReleaseGroups(await mbGet(LS.releaseGroupsUrl(a.mbid))).slice(0, 24); } catch (e) { /* solo la ficha */ } }
    const d = { a, albums };
    try { mbStore.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* sin espacio */ }
    return d;
  }

  async function renderArtist(v, id) {
    const name = S.artist;
    if (!name) { go('#/music'); return; }
    v.innerHTML = `<p><button class="chip" data-act="back">← Volver</button></p>
      <div class="ahero" id="aHero" style="--ah:${hue(name)}"><div class="in"><small>ARTISTA</small><h1>${esc(name)}</h1><span id="aListeners"></span>
        <div class="row-actions"><button class="primary" data-act="playartist" id="aPlay" hidden>${LS.icon('play')} Reproducir</button><button class="chip" data-act="artistradio" id="aRadio" hidden>Radio</button></div></div></div>
      <p class="abio" id="aBio" hidden data-act="bio"></p>
      <p class="hint" id="aFacts">Buscando ficha del artista…</p>
      <section><h2>Canciones</h2><div id="aSongs">${skeleton(6)}</div></section>
      <section id="aAlb" hidden><h2>Discografía</h2><div id="aAlbums"></div></section>
      <section id="aRel" hidden><h2>Artistas parecidos</h2><div class="shelf artists" id="aRelRow"></div></section>`;
    const heroImg = (url, side) => { const h = $('#aHero'); if (!h || !url || $('#aHero > img')) return; h.insertAdjacentHTML('afterbegin', `<img alt="" class="${side ? 'side' : ''}" src="${esc(url)}" onerror="this.remove()">`); };
    let ytmReleases = [];
    const songsP = (async () => {
      try {
        const want0 = LS.normName(name);
        const found = (await ytmArtistsFor(name)).find((a) => LS.normName(a.name) === want0) || (await ytmArtistsFor(name))[0];
        if (found && LS.normName(found.name).includes(want0)) {
          const page = await ytmArtistPage(found.id, found.name);
          if (id === S.renderId) {
            heroImg(page.banner || found.art, !page.banner);
            if (page.listeners) $('#aListeners').textContent = page.listeners;
            if (page.description) { $('#aBio').textContent = page.description; $('#aBio').hidden = false; }
            if (page.related && page.related.length) {
              $('#aRelRow').innerHTML = page.related.slice(0, 14).map((a) => `<button class="aitem" data-act="artist" data-name="${esc(a.name)}"><span class="aav" style="background:${a.art ? `url('${esc(a.art)}') center / cover, ` : ''}linear-gradient(135deg,hsl(${hue(a.name)} 70% 50%),#2a2a38)">${a.art ? '' : esc(a.name.trim()[0] || '?')}</span><span class="an">${esc(a.name)}</span></button>`).join('');
              $('#aRel').hidden = false;
            }
          }
          let songs = page.songs;
          if (page.allSongsId) { try { const all = await ytmTracksOf(page.allSongsId, { artist: found.name }); if (all.length > songs.length) songs = all; } catch (e) { /* se quedan las más escuchadas */ } }
          songs = songs.filter((m) => LS.isSong({ title: m.title, duration: m.duration }));
          ytmReleases = page.releases;
          if (songs.length) {
            const items = songs.map(musicItem);
            if (id !== S.renderId) return;
            setList('artist', items);
            $('#aSongs').innerHTML = grid('artist', items, 'track');
            $('#aPlay').hidden = false; $('#aRadio').hidden = false;
            return;
          }
        }
      } catch (e) { /* si YouTube Music no da la página del artista, se usa la búsqueda de siempre */ }
      try {
        const want = LS.normName(name);
        const all = (await musicSearch(name)).filter((m) => LS.isSong({ title: m.title, duration: m.duration }));
        const own = all.filter((m) => LS.normName(LS.cleanArtistName(m.channel)).includes(want) || LS.normName(m.title).includes(want));
        const items = (own.length ? own : all).slice(0, 20).map(musicItem);
        if (id !== S.renderId) return;
        setList('artist', items);
        $('#aSongs').innerHTML = items.length ? grid('artist', items, 'track') : '<p class="hint">No se encontraron canciones.</p>';
        if (items.length) { $('#aPlay').hidden = false; $('#aRadio').hidden = false; heroImg(items[0].thumb, true); }
      } catch (e) { if (id === S.renderId) $('#aSongs').innerHTML = `<p class="hint err">No se pudo buscar: ${esc(e.message)}</p>`; }
    })();
    const infoP = (async () => {
      let mb = { a: null, albums: [] };
      try { mb = await artistInfo(name); } catch (e) { /* sin ficha de MusicBrainz */ }
      try {
        const { a, albums: mbAlbums } = mb;
        await songsP;                                   // los discos de YouTube Music llegan con la lista de canciones
        if (id !== S.renderId) return;
        if (ytmReleases.length) {
          $('#aFacts').textContent = a
            ? [a.type === 'Group' ? 'Grupo' : a.type === 'Person' ? 'Solista' : a.type, a.country, a.begin ? (a.type === 'Person' ? 'nacido en ' : 'desde ') + a.begin : '', a.tags.join(', ')].filter(Boolean).join(' · ')
            : 'Canciones y discos de YouTube Music.';
          $('#aAlb').hidden = false;
          $('#aAlbums').innerHTML = `<div class="grid track">${ytmReleases.map((al) => `<button class="card track" data-act="album" data-id="${esc(al.id)}" data-artist="${esc(name)}" data-title="${esc(al.title)}" data-art="${esc(al.art)}">
            <div class="thumb" style="--h:${hue(al.id)}"><img loading="lazy" alt="" src="${esc(al.art)}" onerror="this.remove()"></div>
            <div class="t">${esc(al.title)}</div><div class="s">${esc([al.year, al.kind].filter(Boolean).join(' · '))}</div></button>`).join('')}</div>`;
          return;
        }
        const albums = mbAlbums;
        $('#aFacts').textContent = a
          ? [a.type === 'Group' ? 'Grupo' : a.type === 'Person' ? 'Solista' : a.type, a.country, a.begin ? (a.type === 'Person' ? 'nacido en ' : 'desde ') + a.begin : '', a.tags.join(', ')].filter(Boolean).join(' · ')
          : 'Sin ficha en MusicBrainz (artista pequeño o nuevo): aquí solo se muestran sus canciones.';
        if (albums.length) {
          $('#aAlb').hidden = false;
          $('#aAlbums').innerHTML = `<div class="grid track">${albums.map((al) => `<button class="card track" data-act="album" data-artist="${esc(name)}" data-title="${esc(al.title)}">
            <div class="thumb" style="--h:${hue(al.id)}"><img loading="lazy" alt="" src="${esc(LS.coverUrl(al.id, 250))}" onerror="this.remove()"></div>
            <div class="t">${esc(al.title)}</div><div class="s">${esc([al.year, al.type === 'EP' ? 'EP' : 'Álbum'].filter(Boolean).join(' · '))}</div></button>`).join('')}</div>`;
        }
      } catch (e) { if (id === S.renderId) $('#aFacts').textContent = 'No se pudo cargar la ficha (sin conexión con MusicBrainz): se muestran solo las canciones.'; }
    })();
    await Promise.all([songsP, infoP]);
  }

  // Un álbum de la discografía: se buscan sus canciones en YouTube Music y se abre su página para elegir
  async function openAlbum(artist, title, albumId, art) {
    toast('Abriendo «' + title + '»…', 2000);
    try {
      let id = albumId, cover = art || '';
      if (!id) {
        const pick = LS.pickAlbum(await ytmAlbumsFor(artist + ' ' + title), title, artist);
        if (pick) { id = pick.id; cover = pick.art; }
      }
      if (id) {
        const tracks = (await ytmTracksOf(id, { artist, album: title, art: cover })).filter((m) => m.duration === 0 || LS.isSong({ title: m.title, duration: m.duration }));
        if (tracks.length) { openColl({ kind: 'album', title, sub: artist, art: cover || tracks[0].art, items: tracks.map(musicItem) }); return; }
      }
    } catch (e) { /* si falla, se usa la búsqueda de siempre */ }
    try {
      const want = LS.normName(title);
      const res = (await musicSearch(artist + ' ' + title)).filter((m) => LS.isSong({ title: m.title, duration: m.duration }));
      const ofAlbum = res.filter((m) => m.album && LS.normName(m.album).includes(want));
      const items = (ofAlbum.length ? ofAlbum : res).slice(0, 25).map(musicItem);
      if (!items.length) { toast('No se encontraron canciones de «' + title + '».'); return; }
      openColl({ kind: 'album', title, sub: artist, art: art || items[0].thumb, items });
    } catch (e) { toast('No se pudo abrir el álbum: ' + e.message); }
  }

  // ---------- Página de una colección: álbum o radio (se elige la canción, o se reproduce todo) ----------
  function openColl(c) { S.coll = c; setList('coll', c.items); go('#/lista'); }
  function collKeys() { return lists.get('coll') || []; }
  function renderColl(v, id) {
    const c = S.coll;
    if (!c) { go('#/home'); return; }
    const items = collKeys().map((k) => reg.get(k)).filter(Boolean);
    const total = items.reduce((n, i) => n + (i.duration || 0), 0);
    const meta = items.length + (items.length === 1 ? ' canción' : ' canciones') + (total ? ' · ' + (total >= 3600 ? Math.floor(total / 3600) + ' h ' + Math.round((total % 3600) / 60) + ' min' : Math.round(total / 60) + ' min') : '');
    const radio = c.kind === 'radio';
    v.innerHTML = `<p><button class="chip" data-act="back">← Volver</button></p>
      <div class="ahero chero" style="--ah:${hue(c.title)}"><div class="in"><small>${radio ? 'RADIO · LO QUE SIGUE' : 'ÁLBUM'}</small><h1>${esc(c.title)}</h1><span>${esc([c.sub, meta].filter(Boolean).join(' · '))}</span>
        <div class="row-actions"><button class="primary" data-act="collplay">${LS.icon('play')} Reproducir</button><button class="chip" data-act="collshuffle">${LS.icon('shuffle')} Aleatorio</button><button class="chip" data-act="collqueue">${LS.icon('plus')} A la cola</button></div></div>
        ${c.art ? `<img alt="" class="side" src="${esc(c.art)}" onerror="this.remove()">` : ''}</div>
      <p class="hint">${radio ? 'Toca una canción para empezar por ella; la radio sigue con las demás.' : 'Toca una canción para empezar por ella.'}</p>
      <ol class="crows">${items.map((it, n) => `<li class="crow${S.now && S.now.key === it.key ? ' cur' : ''}" data-key="${esc(it.key)}"><button class="cplay" data-act="play" data-key="${esc(it.key)}" data-list="coll">
        <span class="cn">${n + 1}</span><span class="eqmini" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="cthumb" style="--h:${hue(it.id)}">${it.thumb ? `<img loading="lazy" alt="" src="${esc(it.thumb)}" onerror="this.remove()">` : ''}</span>
        <span class="ctext"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span><span class="cdur">${it.duration > 0 ? LS.formatTime(it.duration) : ''}</span></button>
        <button class="cmore" data-act="rowmenu" data-key="${esc(it.key)}" aria-label="Más opciones de ${esc(it.title)}">⋯</button></li>`).join('')}</ol>`;
  }
  function collPlay(shuffle) {
    const c = S.coll, keys = collKeys();
    if (!c || !keys.length) return;
    if (shuffle) {
      if (!S.shuffle) toggleShuffle();
      play(keys[Math.floor(Math.random() * keys.length)], 'coll'); return;
    }
    if (c.seed && S.now && S.now.key === c.seed.key) {          // la radio de lo que ya suena: no se corta
      S.queue = keys.map((k) => reg.get(k)).filter(Boolean); S.index = Math.max(0, S.queue.findIndex((i) => i.key === S.now.key)); S.seen = [S.now.key]; S.hist = [];
      toast('Radio en marcha: ' + (S.queue.length - 1) + ' canciones a continuación.', 3000); renderQueueIfOpen(); return;
    }
    play(keys[0], 'coll');
  }
  function renderQueueIfOpen() { const qp = $('#qp'); if (qp && !qp.hidden) renderQueue(); }
  function collQueue() {
    const keys = collKeys();
    if (!keys.length) return;
    if (!S.now || !S.queue.length) { play(keys[0], 'coll'); return; }
    let r = { queue: S.queue, index: S.index };
    keys.forEach((k) => { const it = reg.get(k); if (it) r = LS.queueAdd(r.queue, r.index, it, 'end'); });
    applyQueue(r); buzz(); toast(keys.length + ' canciones añadidas al final de la cola.', 2500); renderQueueIfOpen();
  }

  // ---------- Vídeos ----------
  async function renderVideos(v, id) {
    const q = S.query;
    v.innerHTML = `<h1>Vídeos</h1><p class="hint">${q ? `Vídeos para «${esc(q)}». Solo vídeos.` : 'Eventos, series, YouTubers y más. Busca para encontrar cualquier vídeo.'}</p>
      <div id="hits">${q ? skeleton() : ''}</div>`;
    if (q) { await showResults('#hits', id, 'videos'); return; }
    const cc = userCc();
    if (S.shelves && S.shelvesCc === cc) { drawShelves(id); return; }
    S.shelves = null;
    $('#hits').innerHTML = skeleton(6);
    if (S.shelvesLoading) return;
    S.shelvesLoading = true;
    try {
      // Estanterías del país: lo de «esta semana» se renueva solo; si una no trae suficiente, se repite sin el filtro de fecha
      const ask = (qq, week) => ytSearch(qq.q, week && qq.week ? { thisWeek: true } : { videosOnly: true }).catch((e) => { S.lastError = e.message; return []; });
      const built = await Promise.all(LS.shelvesFor(cc, LS.countryName(cc)).map(async (sh) => {
        let items = LS.mergeShelf(await Promise.all(sh.queries.map((qq) => ask(qq, true))), 10);
        if (items.length < 4 && sh.queries.some((qq) => qq.week)) items = LS.mergeShelf(await Promise.all(sh.queries.map((qq) => ask(qq, false))), 10);
        return { title: sh.title, items: items.map(ytItem) };
      }));
      S.shelvesCc = cc;
      S.shelves = built.filter((s) => s.items.length);
      if (!S.shelves.length) S.shelves = null;   // se reintentará la próxima vez
      built.forEach((s, i) => setList('shelf' + i, s.items));
    } finally { S.shelvesLoading = false; }
    if (S.page === 'videos' && !S.query) drawShelves(S.renderId);
  }

  function drawShelves(id) {
    if (id !== S.renderId) return;
    const box = $('#hits');
    if (!S.shelves || !S.shelves.length) { box.innerHTML = `<p class="hint err">No se pudieron cargar los vídeos. ${esc(S.lastError || 'Comprueba la conexión.')}</p>`; return; }
    S.shelves.forEach((s, i) => lists.set('shelf' + i, s.items.map((x) => x.key)));
    box.innerHTML = S.shelves.map((s, i) => `<section><h2>${esc(s.title)}</h2><div class="shelf">${s.items.map((it, n) => card(it, 'shelf' + i, 'video', n)).join('')}</div></section>`).join('');
  }

  // ---------- Biblioteca (guardado, listas y descargas) ----------
  function renderLibrary(v) {
    const pls = store.playlists.all();
    const tabs = [['saved', 'Guardado'], ['downloads', 'Descargas'], ...pls.map((p) => ['pl:' + p.id, p.name])];
    v.innerHTML = `<h1>Mi biblioteca</h1>
      <div class="chips">${tabs.map(([k, l]) => `<button class="chip ${k === S.sub ? 'on' : ''}" data-sub="${esc(k)}">${esc(l)}</button>`).join('')}
      <button class="chip add" data-page="week">Tu semana</button>
      <button class="chip add" data-act="newlist">+ Nueva lista</button>
      <button class="chip add" data-act="import">${LS.icon('import')} Importar</button>
      <button class="chip add" data-act="export">${LS.icon('download')} Exportar</button></div><div id="libBody"></div>`;
    if (S.sub === 'downloads') return renderDownloads($('#libBody'));
    const q = LS.fold(S.query);
    const pl = S.sub.startsWith('pl:') ? store.playlists.find(S.sub.slice(3)) : null;
    const src = pl ? pl.items : store.library.items();
    const items = setList('lib', src.filter((i) => !q || LS.fold(i.title + ' ' + i.sub).includes(q)).map(savedItem));
    $('#libBody').innerHTML = `${pl ? `<div class="row-actions"><button class="primary" data-act="playall">${LS.icon('play')} Reproducir todo</button><button data-act="dellist" data-id="${esc(pl.id)}">Eliminar lista</button></div>` : ''}
      ${items.length ? grid('lib', items, 'video') : `<p class="hint">${q ? 'Nada guardado coincide con la búsqueda.' : pl ? 'Lista vacía. Reproduce algo y pulsa + en la barra inferior para añadirlo.' : 'Aún no has guardado nada. Reproduce algo y pulsa el corazón de la barra inferior.'}</p>`}`;
  }

  // ---------- Descargas del contenido libre ----------
  async function loadCatalog() {
    if (S.catalog.length) return S.catalog;
    try { S.catalog = JSON.parse(await Native.fetchText(CATALOG_URL)).items.map(catItem); } catch (e) { S.catalog = []; }
    return S.catalog;
  }

  async function renderDownloads(box) {
    if (!feat('downloads')) { box.innerHTML = '<p class="hint">Las descargas están en pausa un momento. Vuelve a intentarlo más tarde.</p>'; return; }
    if (!Native.canDownload) {
      box.innerHTML = '<p class="hint">Las descargas están disponibles en las aplicaciones de iOS, Android y Windows. YouTube no permite descargar sus vídeos: aquí solo hay contenido libre (Creative Commons).</p>';
      return;
    }
    box.innerHTML = '<div class="busy">Cargando…</div>';
    const cat = await loadCatalog();
    if (S.page !== 'library' || S.sub !== 'downloads') return;
    const done = store.downloads.all();
    const rows = (items, btn) => items.map((d) => `<div class="drow" data-id="${esc(d.id)}"><img alt="" src="${esc(d.thumb || '')}"><div class="info"><b>${esc(d.title)}</b><span>${esc(d.sub || '')}${d.bytes ? ' · ' + Math.round(d.bytes / 1e6) + ' MB' : ''}</span><progress max="100" value="0" hidden></progress></div><div class="acts">${btn}</div></div>`).join('');
    const todo = cat.filter((c) => !store.downloads.find(c.id));
    box.innerHTML = `<h2>Descargado</h2>${done.length ? rows(done, '<button data-act="playdl">Reproducir</button><button data-act="deldl">Eliminar</button>') : '<p class="hint">Todavía no has descargado nada.</p>'}
      <h2>Contenido libre para descargar</h2><p class="hint">Películas y cortos con licencia Creative Commons. YouTube no permite descargar sus vídeos, por eso aquí solo aparece contenido libre.</p>
      ${todo.length ? rows(todo, '<button data-act="download">Descargar</button>') : '<p class="hint">Ya has descargado todo el contenido libre disponible.</p>'}`;
    done.forEach((d) => lists.set('dl:' + d.id, [savedItem(Object.assign({ src: 'cat' }, d)).key]));
  }

  async function startDownload(row) {
    const it = reg.get('cat:' + row.dataset.id);
    if (!it) return;
    const btn = $('button', row), bar = $('progress', row);
    btn.disabled = true; bar.hidden = false;
    try {
      const res = await Native.call('download', { id: it.id, url: it.url, filename: it.id + (it.url.match(/\.(mp4|webm|mp3|m4a)(\?|$)/i) || [, 'mp4'])[1].toLowerCase() });
      store.downloads.add({ id: it.id, src: 'cat', title: it.title, sub: it.sub, thumb: it.thumb, duration: it.duration, kind: it.kind, url: res.url, bytes: res.bytes, file: res.file });
      toast('Descarga completada: ' + it.title);
      render();
    } catch (e) {
      btn.disabled = false; bar.hidden = true; btn.textContent = 'Reintentar';
      toast('No se pudo descargar «' + it.title + '»: ' + e.message);
    }
  }
  Native.onEvent((e) => {
    if (e && e.type === 'progress') { const bar = $(`.drow[data-id="${e.id}"] progress`); if (bar) bar.value = Math.round(e.p * 100); }
  });

  // ---------- Guía de instalación (solo en el navegador) ----------
  function installGuide() {
    const ua = navigator.userAgent || '';
    const mine = /iPhone|iPad/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : /Mac/.test(ua) ? 'mac' : /Win/.test(ua) ? 'win' : '';
    const G = [
      ['ios', 'iPhone', ['Baja el <b>.ipa «unsigned»</b> desde Descargas (la página de Releases).', 'Instala <b>Sideloadly</b> (sideloadly.io) en un PC o Mac, conecta el iPhone con cable y toca «Confiar».', 'Arrastra el .ipa a Sideloadly, escribe tu Apple ID y pulsa <b>Start</b>.', 'Activa el <b>Modo desarrollador</b> (Ajustes → Privacidad y seguridad) y reinicia.', 'Ajustes → General → VPN y gestión de dispositivos: <b>confía en tu perfil</b> y abre Nsound.', 'Con un Apple ID gratis la firma caduca a los 7 días: repite el paso 3 con el iPhone conectado.']],
      ['android', 'Android / Samsung', ['Baja el <b>.apk</b> desde Chrome y pulsa «Conservar» si avisa.', 'Ábrelo y, si el móvil lo bloquea, entra en «Ajustes» y <b>permite instalar desde esta fuente</b>.', 'Si dice «Auto Blocker» (Samsung), desactívalo un momento.', 'Play Protect: «Más detalles» → <b>Instalar de todos modos</b>.', 'Pulsa Instalar → Abrir y <b>permite las notificaciones</b>.', 'Ajustes de batería → <b>Sin restricciones</b>, para que siga sonando con la pantalla apagada.']],
      ['win', 'Windows', ['Baja el <b>instalador .exe</b> de tu equipo (x64, ARM64 o 32 bits).', 'Si el navegador avisa, pulsa «Conservar».', 'Si sale «Windows protegió su PC»: <b>Más información → Ejecutar de todas formas</b>. Solo la primera vez.', 'Pulsa Instalar y luego «Abrir Nsound». Se actualiza desde la propia app.']],
      ['mac', 'Mac', ['Necesitas macOS 11 o superior. Con «Chip Apple» baja el <b>…-macos-arm64.dmg</b>; con «Intel», el <b>…-macos-x64.dmg</b>.', 'Abre el .dmg y <b>arrastra Nsound a Aplicaciones</b>.', 'Ábrela: macOS dirá que no puede comprobar que esté libre de software malicioso. Pulsa «Hecho».', '<b>macOS 15 o posterior:</b> Ajustes del Sistema → Privacidad y seguridad → <b>Abrir igualmente</b>. En macOS 14 o anterior: clic derecho sobre Nsound → <b>Abrir</b>.', 'Si dice que está «dañado», en Terminal: <code>xattr -cr /Applications/Nsound.app</code>.', 'Cerrar la ventana no para la música; para salir del todo, <b>Cmd + Q</b>.']],
    ];
    return `<section class="panel"><h2>Instalar la app</h2>
      <p class="note">Esto es la versión de navegador. Las apps para iPhone, Android, Windows y Mac se bajan de <a href="https://github.com/N1x0321/Nsound/releases" target="_blank" rel="noopener">GitHub Releases</a>. Pasos para cada sistema:</p>
      ${G.map(([id, name, steps]) => `<details class="inst"${id === mine ? ' open' : ''}><summary>${name}</summary><ol>${steps.map((t) => `<li>${t}</li>`).join('')}</ol></details>`).join('')}
      <p class="note">Hay una <a href="https://n1x0321.github.io/Nsound/guia/" target="_blank" rel="noopener">guía en 3D</a> que enseña cada pantalla.</p></section>`;
  }

  // ---------- Tutorial de primera vez ----------
  // Tutorial de la primera vez: una bienvenida con dibujo y, después, un foco sobre el botón real de la app con un globo y un dibujo animado
  const TOUR = [
    { t: 'Bienvenido a Nsound', p: 'Música y vídeos gratis, sin cuentas ni suscripciones. Te enseño lo básico en medio minuto; puedes saltarlo y volver a verlo desde Ajustes.', art: 'logo' },
    { t: 'Busca lo que quieras', p: 'Escribe una canción, un artista o un vídeo en la barra de arriba. Con «Todo», «Música» y «Vídeos» eliges qué ver; en «Música» todo suena solo como audio.', art: 'search', sel: ['#q'] },
    { t: 'Pon algo a sonar', p: 'Toca una canción y empieza. Esta barra la controla; tócala para abrir «Reproduciendo», con letra, cola y radio automática cuando se acaba la lista.', art: 'play', sel: ['#bar'] },
    { t: 'Guarda lo que te gusta', p: 'Con el botón + guardas canciones en tu biblioteca y creas listas. También puedes importar las de YouTube, Spotify, Deezer, Apple Music o SoundCloud, y exportarlas cuando quieras.', art: 'save', sel: ['#addList', '#heart'] },
    { t: 'Hazla tuya', p: 'En Ajustes eliges el estilo y el color, y ahí está el ecualizador. «Hecho para ti» y «Semana» se llenan con lo que escuchas. ¡Disfruta!', art: 'style', sel: ['#nav [data-page="settings"]', '#topSettings'] },
  ];
  const TOUR_BARS = '<span class="ta-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  const TOUR_ART = {
    logo: () => { const im = document.querySelector('#nav .brand img'), src = (im && im.getAttribute('src')) || (window.LS_LOGOS && window.LS_LOGOS.oscuro) || ''; return `<div class="ta ta-logo" aria-hidden="true"><img src="${esc(src)}" alt="" width="72" height="72">${TOUR_BARS}</div>`; },
    search: '<div class="ta ta-search" aria-hidden="true"><span>⌕</span><em>estopa</em><u></u></div>',
    play: `<div class="ta ta-play" aria-hidden="true">${TOUR_BARS}</div>`,
    save: '<div class="ta ta-save" aria-hidden="true"><i></i><i></i><b>+</b></div>',
    style: '<div class="ta ta-style" aria-hidden="true"><i style="--c:#e5465c"></i><i style="--c:#3b82f6"></i><i style="--c:#f59e0b"></i><i style="--c:#22c55e"></i></div>',
  };
  /** El primer elemento de la lista que se ve en pantalla (en un móvil algunos botones no están), o null. */
  function tourTarget(sels) {
    for (const q of sels || []) {
      const el = document.querySelector(q);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight) return el;
    }
    return null;
  }

  function openTour() {
    if ($('#tour')) return;
    let i = 0;
    const prev = document.activeElement;
    const box = document.createElement('div');
    box.id = 'tour'; box.className = 'imp tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'tourT');
    const close = (done) => {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', place);
      box.remove();
      if (done) store.settings.set({ tour: true });
      if (prev && prev.focus) prev.focus();
    };
    // Coloca el foco sobre el botón y el globo debajo o encima, sin salirse de la pantalla
    const place = () => {
      const hole = box.querySelector('.tour-hole'), tip = box.querySelector('.tour-tip');
      if (!hole || !tip) return;
      const el = tourTarget(TOUR[i].sel);
      if (!el) return;
      const r = el.getBoundingClientRect(), pad = 6;
      hole.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
      const tw = Math.min(340, innerWidth - 24), th = tip.offsetHeight;
      const below = r.bottom + th + 22 < innerHeight;
      const left = Math.max(12, Math.min(r.left + r.width / 2 - tw / 2, innerWidth - tw - 12));
      tip.style.cssText = `width:${tw}px;left:${left}px;top:${below ? r.bottom + 14 : Math.max(12, r.top - th - 14)}px;--ax:${Math.max(18, Math.min(r.left + r.width / 2 - left, tw - 18))}px`;
      tip.classList.toggle('up', below); tip.classList.toggle('dn', !below);
    };
    const paint = () => {
      const st = TOUR[i], last = i === TOUR.length - 1, spot = !!tourTarget(st.sel);
      box.classList.toggle('tour-spot', spot);
      const btns = `<div class="imp-btns">${last ? '' : '<button data-t="skip">Saltar</button>'}${i > 0 ? '<button data-t="back">Atrás</button>' : ''}<button class="primary" data-t="next">${last ? 'Empezar' : 'Siguiente'}</button></div>`;
      const dots = `<div class="tour-dots" aria-hidden="true">${TOUR.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>`;
      box.innerHTML = spot
        ? `<div class="tour-hole" aria-hidden="true"></div><div class="tour-tip">${typeof TOUR_ART[st.art] === 'function' ? TOUR_ART[st.art]() : TOUR_ART[st.art]}<p class="tour-step">${i + 1} de ${TOUR.length}</p><h2 id="tourT">${esc(st.t)}</h2><p class="imp-sub">${esc(st.p)}</p>${dots}${btns}</div>`
        : `<div class="imp-box tour-box">${typeof TOUR_ART[st.art] === 'function' ? TOUR_ART[st.art]() : TOUR_ART[st.art]}<p class="tour-step">${i + 1} de ${TOUR.length}</p><h2 id="tourT">${esc(st.t)}</h2><p class="imp-sub">${esc(st.p)}</p>${dots}${btns}</div>`;
      place();
      const go = box.querySelector('[data-t="next"]'); if (go) go.focus({ preventScroll: true });
    };
    const step = (d) => { if (i + d >= TOUR.length) return close(true); i = Math.max(0, i + d); paint(); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (b) { if (b.dataset.t === 'skip') close(true); else step(b.dataset.t === 'back' ? -1 : 1); }
    });
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    document.body.appendChild(box);
    paint();
  }

  // ---------- Ajustes ----------
  function renderSettings(v) {
    const s = store.settings.get();
    const lightDev = !!darkMq && !darkMq.matches;      // en modo claro el Nsound ya es azul: no hace falta ofrecer también «Azul»
    v.innerHTML = `<h1>Ajustes</h1>
      <section class="panel"><h2>Aspecto</h2>
        <div class="chips">${LS.LOOKS.filter((l) => l[0] !== 'auto' && !(l[0] === 'azul' && lightDev)).map(([id, name, , accent]) => `<button class="chip ${id === s.look || (id === 'nsound' && (s.look === 'auto' || (s.look === 'azul' && lightDev))) ? 'on' : ''}" data-look="${id}"><i class="dot" style="background:${id === 'nsound' && lightDev ? '#2563eb' : accent}"></i>${esc(name)}</button>`).join('')}</div>
        <p class="note">Elige el estilo: cambia colores, brillo y animaciones al momento. Todos menos Claro y Clásico pasan solos a su versión clara si tu dispositivo está en modo claro. «Clásico» es el aspecto de siempre; los demás se apagan solos si tu móvil tiene «reducir movimiento».</p><div class="chips" role="group" aria-label="Logo"><span class="note" style="align-self:center;margin:0 4px 0 0">Logo</span>${[['auto', 'Automático'], ['oscuro', 'Oscuro'], ['claro', 'Claro']].map(([id, name]) => `<button class="chip ${s.logo === id ? 'on' : ''}" data-logo="${id}">${name}</button>`).join('')}</div>
        <label class="switch"><input type="checkbox" id="liteOn" ${s.lite ? 'checked' : ''}> Modo ligero</label>
        <p class="note">Para móviles modestos o con poca memoria: quita animaciones, transiciones, desenfoques y el fondo de color, y apaga el ecualizador y los efectos. La música suena igual.</p>
        <label class="switch"><input type="checkbox" id="reactiveOn" ${s.reactive ? 'checked' : ''}${s.lite ? ' disabled' : ''}> Efectos que reaccionan a la música</label>
        <p class="note">Pulso suave en la pantalla «Reproduciendo». Con el ecualizador activo sigue el audio real. Se apaga solo con «reducir movimiento», ahorro de datos o batería baja.</p></section>
      <section class="panel"><h2>Reproducción</h2><label class="switch"><input type="checkbox" id="radioOn" ${s.radio ? 'checked' : ''}${feat('radio') ? '' : ' disabled'}> Radio automática</label>${feat('radio') ? '' : '<p class="note"><b>En pausa un momento:</b> se está arreglando. Al acabar la lista, la música se para.</p>'}
        <p class="note">Cuando se acaba la lista, la música no se para: sigue con canciones parecidas a la última (la radio de YouTube Music). Con «Repetir la lista» no se añade nada.</p>
        <label class="switch"><input type="checkbox" id="searchMixOn" ${s.searchMix ? 'checked' : ''}${feat('radio') ? '' : ' disabled'}> Mix al buscar una canción</label>
        <p class="note">Si buscas una canción y la pones, sigue con un mix de canciones parecidas en vez de con el resto de resultados de la búsqueda. Necesita la radio automática.</p>
        <label class="switch"><input type="checkbox" id="gaplessOn" ${s.gapless ? 'checked' : ''}> Audio sin freno (prueba)</label>
        <p class="note">Prepara en silencio la siguiente canción con un segundo reproductor para que el cambio no tenga parón. Solo con canciones y sin ecualizador. Además recuerda por dónde ibas para seguir ahí al volver y aprende de lo que oyes para tus radios (se abren 2 días después de la primera escucha). ${Native.platform === 'web' ? 'En la demo web el segundo plano depende del navegador y «seguir donde lo dejaste» vale solo un día.' : ''} Es una prueba: si algo falla, apágalo.</p></section>
      <section class="panel" id="srcPanel"><h2>Fuentes</h2>
        <p class="note">Comprueba desde este dispositivo si YouTube, la radio, las letras y las fichas de artista responden. Solo lee: no descarga ni guarda música.</p>
        <div class="row-actions"><button class="chip" data-act="srccheck" id="srcBtn">Comprobar fuentes</button></div>
        <ul class="src-list" id="srcList" aria-live="polite"></ul>
        <p class="note" id="nlInfo"></p><ul class="src-list" id="nlList"></ul>
        <div class="row-actions"><button class="chip" data-act="nlclear" id="nlClear" hidden>Vaciar la lista</button></div></section>
      ${s.lite ? '<section class="panel"><h2>Ecualizador</h2><p class="note">Apagado en modo ligero. Quita el modo ligero en «Aspecto» para usarlo.</p></section>' : !feat('eq') ? '<section class="panel"><h2>Ecualizador</h2><p class="note">En pausa un momento: se está arreglando. Vuelve en otra versión o más tarde.</p></section>' : LS.eqUnavailable() ? '<section class="panel"><h2>Ecualizador</h2><p class="note">No está disponible en el navegador. Sí en las apps de Windows, Android y iPhone.</p></section>' : `<section class="panel"><h2>Ecualizador</h2>
        <label class="switch"><input type="checkbox" id="eqOn" ${s.eqEnabled ? 'checked' : ''}> Activar ecualizador</label>
        <label class="field">Ajuste <select id="eqPreset">${[...Object.keys(LS.EQ_PRESETS), LS.EQ_CUSTOM].map((n) => `<option ${n === s.eqPreset ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <div class="eq" id="eqBands">${s.eqBands.map((b, i) => `<label><span>${LS.EQ_LABELS[i]}</span><input type="range" min="-12" max="12" step="1" value="${b}" data-band="${i}"><output>${fmtGain(b)}</output></label>`).join('')}</div>
        <p id="eqStatus" class="hint"></p>
        <p class="note">Actúa sobre el sonido de YouTube dentro de la app. Los vídeos del catálogo libre no admiten ecualizador. Apagado o en «Plano» no toca el sonido. Encendido gasta algo más de batería${Native.platform === 'ios' ? ', y en iPhone la música puede pararse al salir de la app o bloquear el móvil' : ' y en algunos móviles puede cortarse la música con la pantalla apagada'}: si te pasa o el móvil se calienta, apágalo.</p></section>`}
      ${Native.platform === 'ios' || Native.platform === 'android' ? `<section class="panel"><h2>Segundo plano y pantalla bloqueada</h2><p class="note">Al salir de la app, apagar la pantalla o desbloquear el móvil, ${Native.platform === 'ios' ? 'iOS' : 'Android'} puede pausar por un instante el reproductor de YouTube. Nsound lo reanuda solo, así que puede notarse un corte de aproximadamente un segundo. Es una limitación del sistema con el reproductor oficial de YouTube. Si pausas tú la música (en la app, en la pantalla de bloqueo o con los cascos), Nsound no la reanuda.${Native.platform === 'ios' ? ' Si la música lleva mucho rato en pausa con el móvil bloqueado, iOS cierra la app para ahorrar batería y hay que abrirla para seguir.' : ''}</p></section>` : ''}
      ${Native.platform === 'android' ? `<section class="panel" id="bgPanel"><h2>Música en segundo plano (Android)</h2>
        <p class="note" id="bgInfo">Mirando tu móvil…</p>
        <div class="row-actions"><button class="primary" data-act="bgbattery">Quitar restricción de batería</button>
          <button class="chip" data-act="bgauto">Inicio automático / segundo plano</button>
          <button class="chip" data-act="bgapp">Ajustes de la app</button></div>
        <p class="note" id="bgSteps"></p>
        <div class="row-actions"><button class="chip" data-act="bgreport">Informe de segundo plano</button><button class="chip" data-act="bgclear">Borrar informe</button></div>
        <p class="note">Para ver por qué se para: pon una canción, apaga la pantalla, espera un minuto, enciéndela y pulsa «Informe de segundo plano». Cópialo y envíaselo a quien te lo pidió.</p>
        <textarea id="bgReport" readonly rows="12" style="width:100%;display:none;font:12px/1.4 monospace;background:#0000004d;color:inherit;border:1px solid #ffffff22;border-radius:8px;padding:8px"></textarea>
        <div class="row-actions"><button class="chip" data-act="bgcopy" id="bgCopy" style="display:none">Copiar informe</button></div>
        <p class="note">Muchos móviles (Oppo, Xiaomi, Vivo, Huawei, a veces Samsung) cierran las apps en segundo plano aunque suene música. Estos ajustes se lo impiden a Nsound; sin ellos el móvil puede parar la música al apagar la pantalla. Más información: <a href="https://dontkillmyapp.com" target="_blank" rel="noopener">dontkillmyapp.com</a>.</p></section>` : ''}
      ${Native.platform === 'web' ? installGuide() : ''}
      <section class="panel"><h2>Tutorial</h2><p class="note">Un repaso rápido de lo básico: buscar, reproducir, guardar y personalizar.</p><div class="row-actions"><button class="chip" data-act="tour">Ver el tutorial</button></div></section>
      <!-- Privacidad (bloqueo de anuncios): oculto en la interfaz; el bloqueo sigue activo por defecto -->
      <section class="panel"><h2>Acerca de</h2><p class="note">Nsound es gratuita, sin ánimo de lucro y sin suscripciones; su código es visible para uso no comercial. YouTube se reproduce con su reproductor oficial y no se descarga. Letras: LRCLIB. Plataforma: ${esc(Native.platform)}.${LS.parseVersion(appVersion) ? ` Versión ${esc(appVersion.split('+')[0])}.` : ''}</p></section>`;
    refreshEqStatus();
    drawMissingLyrics();
    if (Native.platform === 'android') bgPanel.refresh();
  }

  // ---------- Fuentes y canciones sin letra ----------
  const nlRead = () => { try { return LS.normalizeMissingLyrics(JSON.parse(safeStorage().getItem('ls.nolyrics') || '[]')); } catch (e) { return []; } };
  const nlWrite = (l) => { try { safeStorage().setItem('ls.nolyrics', JSON.stringify(l)); } catch (e) { /* sin espacio */ } };

  function drawMissingLyrics() {
    const info = $('#nlInfo'), list = $('#nlList'), clr = $('#nlClear');
    if (!info || !list) return;
    const l = nlRead();
    info.textContent = l.length ? `Canciones que has puesto y no tienen letra (${l.length}). Si LRCLIB la añade, desaparecen solas al volver a ponerlas.` : 'Aquí aparecerán las canciones que pongas y no tengan letra.';
    list.innerHTML = l.slice(0, 30).map((e) => `<li>${esc(e.artist ? e.artist + ' — ' : '')}${esc(e.title)}</li>`).join('');
    if (clr) clr.hidden = !l.length;
  }

  let srcBusy = false;
  async function checkSources() {
    if (srcBusy) return;
    srcBusy = true;
    const btn = $('#srcBtn'), list = $('#srcList');
    if (btn) { btn.disabled = true; btn.textContent = 'Comprobando…'; }
    if (list) list.innerHTML = '';
    const rows = await LS.runSourceChecks(Native, (r) => {
      const ul = $('#srcList');
      if (ul) ul.insertAdjacentHTML('beforeend', `<li class="${r.ok ? 'ok' : 'bad'}"><b>${r.ok ? '✓' : '✗'}</b> ${esc(r.name)} <span>${esc(r.info)}${r.ms ? ' · ' + (r.ms / 1000).toFixed(1) + ' s' : ''}</span></li>`);
    });
    srcBusy = false;
    const b = $('#srcBtn'); if (b) { b.disabled = false; b.textContent = 'Comprobar fuentes'; }
    const bad = rows.filter((r) => !r.ok).length;
    toast(bad ? `${bad} fuente${bad > 1 ? 's' : ''} con problemas` : 'Todas las fuentes responden', 3000);
  }

  const fmtGain = (n) => (n > 0 ? '+' + n : String(n));

  async function refreshEqStatus() {
    const el = $('#eqStatus');
    if (!el) return;
    if (LS.eqUnavailable()) { el.textContent = ''; return; }
    if (!store.settings.get().eqEnabled) { el.textContent = 'Ecualizador desactivado.'; return; }
    if (store.settings.get().eqBands.every((b) => b === 0)) { el.textContent = 'En «Plano» el sonido no se procesa: elige un ajuste o mueve una banda.'; return; }
    const st = await Player.eqStatus();
    if (!$('#eqStatus')) return;
    el.textContent = !st ? 'Se aplicará cuando reproduzcas algo de YouTube.'
      : st.attached ? (st.level > 0 ? `Activo: el sonido de YouTube pasa por el ecualizador (nivel ${Math.round(st.level)}).` : 'Conectado al reproductor; esperando sonido.')
      : st.error ? 'No se pudo conectar: ' + st.error : 'Esperando a que empiece el sonido de YouTube…';
  }
  setInterval(() => { if (!document.hidden && S.page === 'settings') refreshEqStatus(); }, 2500);

  function applyEq() { const s = store.settings.get(); Player.setEq(s.eqBands, s.eqEnabled && feat('eq') && !s.lite); }
  // Modo ligero (móviles modestos): sin animaciones, transiciones, desenfoque, fondo de color ni efectos; ecualizador apagado
  function applyLite() { document.body.classList.toggle('lite', !!store.settings.get().lite); }

  // ---------- Reproducción ----------
  function resolveLocal(it) {
    if (it.src !== 'cat') return it;
    const d = store.downloads.find(it.id);
    return d ? Object.assign({}, it, { url: d.url }) : it;
  }

  function play(key, listId) {
    const it = reg.get(key);
    if (!it) return;
    // Búsqueda de canciones: si se pone una sola, no sigue con el resto de resultados sino con un mix relacionado (la radio de esa canción)
    const solo = listId === 'music' && it.src === 'yt' && store.settings.get().searchMix && radioWanted();
    const keys = solo ? [key] : (lists.get(listId) || [key]);
    S.queue = keys.map((k) => reg.get(k)).filter(Boolean);
    S.index = Math.max(0, S.queue.findIndex((i) => i.key === key));
    S.audioOnly = (scopeNow() === 'track' || it.kind === 'track') && it.src === 'yt';   // canciones (de Música, importadas o de una radio): solo sonido, sin vídeo
    S.skips = 0; S.seen = []; S.hist = [];                  // lista nueva: el aleatorio empieza de cero
    start();
    if (solo) continueWithRadio();                           // el mix aparece ya en «A continuación»
  }

  function start(opts) {
    const it = S.queue[S.index];
    if (!it) return;
    const startAt = opts && opts.startAt > 0 ? opts.startAt : 0;
    if (S.now && S.now !== it) listenDone(S.now, S.time, S.duration);   // lo que se oyó de la anterior
    S.resumeAt = null;
    S.userPause = false; S.resumeTries = 0;
    keepAlive.on();
    S.now = it; S.time = startAt; S.duration = it.duration || 0; S.lyrics = null; S.lyricsFor = ''; S.lyricIndex = -1; S.counted = null;
    Player.load(resolveLocal(it), { audioOnly: S.audioOnly, startAt });
    if (Player.gaplessOn()) setTimeout(() => { if (S.now === it) preloadNext(); }, 3500);
    if (S.audioOnly) showVideo(false); else setVideoMode(videoMode() === 'pip' ? 'pip' : 'full');
    updateBar();
    if (!$('#lyrics').hidden || $('#np').classList.contains('karaoke')) loadLyrics();
    findCover(it);
    if (radioWanted() && !S.shuffle && S.index === S.queue.length - 1) { S.radioSeed = it.key; S.radioP = radioFor(it).catch(() => []); }   // última de la cola: la radio se pide ya
  }

  // Radio a mano (como «Iniciar radio» de Spotify): la canción y, detrás, otras parecidas. Si es la que suena, no se corta.
  async function startRadio(it) {
    if (!it) return;
    const g = it.artist ? { title: it.title } : LS.guessTrack(it.title, it.sub || '');
    toast('Preparando la radio de «' + g.title + '»…', 2500);
    try {
      const items = LS.pickRadio(await radioFor(it), [it.id], 40).map(musicItem);
      if (!items.length) { toast('YouTube Music no tiene radio para esta canción.', 3500); return; }
      openColl({ kind: 'radio', title: 'Radio de «' + g.title + '»', sub: 'Empieza con esta canción y sigue con otras parecidas', art: it.cover || it.thumb, items: [it, ...items], seed: it });
    } catch (e) { toast('No se pudo crear la radio: ' + e.message, 4000); }
  }

  // Radio automática: al acabarse la cola, se añaden canciones parecidas a la última y sigue sonando
  const radioWanted = () => store.settings.get().radio && feat('radio') && S.repeat !== 'all';
  // Si ya hay una petición en marcha (p. ej. la precarga), se espera a esa misma: así «acabó la canción» nunca la toma por un fallo
  function continueWithRadio(quiet) {
    if (S.radioRun) return S.radioRun;
    const run = continueWithRadioNow(quiet).finally(() => { if (S.radioRun === run) S.radioRun = null; });
    S.radioRun = run;
    return run;
  }
  async function continueWithRadioNow(quiet) {
    const seed = S.now;
    if (!seed || !radioWanted() || S.radioBusy) return false;
    S.radioBusy = true;
    try {
      const radio = S.radioSeed === seed.key && S.radioP ? await S.radioP : await radioFor(seed);
      if (S.now !== seed) return false;
      const add = LS.pickRadio(radio, S.queue.map((x) => x.id).concat(S.hist.map((k) => k.slice(k.indexOf(':') + 1))));
      if (!add.length) return false;
      S.queue = S.queue.concat(add.map(musicItem));
      const g = seed.artist ? { artist: LS.cleanArtistName(seed.artist), title: seed.title } : LS.guessTrack(seed.title, seed.sub || '');
      if (!quiet) toast('Radio: canciones parecidas a «' + g.title + '»' + (g.artist ? ' de ' + g.artist : ''), 3500);
      return true;
    } catch (e) { return false; } finally { S.radioBusy = false; }
  }

  // Aleatorio y repetir (como en Spotify): repetir una vez = la lista, dos = la canción, tres = apagado
  S.repeat = store.settings.get().repeat; S.shuffle = store.settings.get().shuffle; S.seen = []; S.hist = [];
  // Audio sin freno: la siguiente se decide antes (para cargarla en silencio) y es esa misma la que luego suena
  function peekNext() {
    const p = S.peek, now = S.now && S.now.key;
    if (p && p.from === S.index && p.key === now && p.qlen === S.queue.length && p.repeat === S.repeat && p.shuffle === S.shuffle) return p.r;
    const r = LS.pickNextIndex(S.queue, S.index, { repeat: S.repeat, shuffle: S.shuffle, seen: S.seen });
    S.peek = { from: S.index, key: now, qlen: S.queue.length, repeat: S.repeat, shuffle: S.shuffle, r };
    return r;
  }
  async function preloadNext() {
    if (!Player.gaplessOn() || !S.now || S.repeat === 'one') return;
    const cur = S.now;
    let r = peekNext();
    // Última de la cola con radio automática: las canciones «improvisadas» se piden ya (sin aviso) para poder precargar la primera
    if (r.index < 0 && radioWanted() && !S.shuffle) {
      if (!(await continueWithRadio(true)) || S.now !== cur) return;
      r = peekNext();
    }
    const it = r.index >= 0 && S.queue[r.index];
    if (it) Player.preload(resolveLocal(it));
  }
  function next() {
    const r = peekNext(); S.peek = null;
    if (r.index < 0) { continueWithRadio().then((ok) => { if (ok) next(); else Player.pause(); }); return; }
    if (S.queue[S.index]) S.hist = S.hist.concat(S.queue[S.index].key).slice(-50);
    S.seen = r.seen; S.index = r.index; start();
  }
  function prev() {
    if (S.time > 3) { Player.seek(0); return; }
    if (S.shuffle && S.hist.length) {                       // en aleatorio «anterior» vuelve a la que sonó antes
      const key = S.hist[S.hist.length - 1], i = S.queue.findIndex((x) => x.key === key);
      S.hist = S.hist.slice(0, -1);
      if (i >= 0) { S.index = i; start(); return; }
    }
    if (S.index <= 0) Player.seek(0); else { S.index--; start(); }
  }
  function onEnded() { if (S.now) { listenDone(S.now, S.duration, S.duration); try { recentStore.removeItem('ls.resume'); } catch (e) { /* nada */ } } if (S.repeat === 'one' && S.now) { S.skips = 0; start(); return; } next(); }   // repetir la canción: vuelve a empezar la misma
  function paintModes() {
    const rep = S.repeat, label = rep === 'all' ? 'Repetir: la lista' : rep === 'one' ? 'Repetir: la canción' : 'Repetir: desactivado';
    for (const id of ['#npRepeat', '#repeatBtn']) { const b = $(id); if (!b) continue; LS.setIcon(b, rep === 'one' ? 'repeat1' : 'repeat'); b.classList.toggle('on', rep !== 'off'); b.setAttribute('aria-pressed', String(rep !== 'off')); b.setAttribute('aria-label', label); b.title = label; }
    for (const id of ['#npShuffle', '#shuffleBtn']) { const b = $(id); if (!b) continue; b.classList.toggle('on', S.shuffle); b.setAttribute('aria-pressed', String(S.shuffle)); b.setAttribute('aria-label', S.shuffle ? 'Aleatorio: activado' : 'Aleatorio: desactivado'); b.title = b.getAttribute('aria-label'); }
  }
  function toggleRepeat() {
    S.repeat = LS.nextRepeat(S.repeat); store.settings.set({ repeat: S.repeat }); paintModes();
    toast(S.repeat === 'all' ? 'Repetir la lista' : S.repeat === 'one' ? 'Repetir la canción' : 'Repetición desactivada', 2200);
  }
  function toggleShuffle() {
    S.shuffle = !S.shuffle; S.seen = S.now ? [S.now.key] : []; S.hist = []; store.settings.set({ shuffle: S.shuffle }); paintModes();
    toast(S.shuffle ? 'Aleatorio activado' : 'Aleatorio desactivado', 2200);
  }

  // El vídeo no se oculta con display:none (el navegador suspendería la reproducción): se deja vivo y casi invisible.
  // Tres estados: 'full' (a pantalla completa), 'pip' (ventanita flotante mientras navegas) y 'hidden' (solo suena)
  function setVideoMode(mode) {
    const l = $('#videoLayer');
    l.classList.toggle('mini', mode === 'hidden'); l.classList.toggle('pip', mode === 'pip'); l.dataset.mode = mode;
  }
  const videoMode = () => $('#videoLayer').dataset.mode || 'hidden';
  function showVideo(show) { setVideoMode(show ? 'full' : 'hidden'); }


  // ---------- Pantalla de bloqueo y controles del sistema ----------
  const msOk = typeof navigator !== 'undefined' && 'mediaSession' in navigator && typeof MediaMetadata !== 'undefined';
  let msPos = 0;
  // La sesión multimedia que cuenta en iPhone es la del marco de YouTube (el que reproduce): se le envían los datos de Nsound
  const msFrame = (msg) => { const f = document.querySelector('iframe#yt, #videoLayer iframe'); if (f && f.contentWindow) { try { f.contentWindow.postMessage(msg, '*'); } catch (e) { /* marco no listo */ } } };
  window.addEventListener('message', (e) => {
    const d = e.data, f = document.querySelector('iframe#yt, #videoLayer iframe');
    if (d && d.lsMsDiag) return;   // diagnóstico del marco de YouTube: ya no se muestra
    if (d && f && e.source === f.contentWindow && (d.lsMsAck || d.lsMsHello)) {
      // Hello: el marco acaba de cargarse y puede haber perdido lo enviado antes. Ack: ya tiene los datos y botones de Nsound.
      if (d.lsMsAck) S.msAck = true; else { S.msAck = false; msResend(); }
      return;
    }
    if (!d || typeof d.lsMsAction !== 'string' || !f || e.source !== f.contentWindow) return;
    if (d.lsMsAction === 'play') Player.play(); else if (d.lsMsAction === 'pause') Player.pause();
    else if (d.lsMsAction === 'nexttrack') next(); else if (d.lsMsAction === 'previoustrack') prev();
    else if (d.lsMsAction === 'seekto' && typeof d.seekTime === 'number') Player.seek(d.seekTime);
  });
  // Reenvía al marco de YouTube los datos de la canción y el estado (si el marco se creó o recargó después del primer envío no los recibió,
  // y entonces iOS enseñaba «±10 s» hasta pulsar anterior o siguiente)
  function msResend() {
    if (!S.now) return;
    S.msLast = Date.now();
    msFrame({ lsMedia: LS.mediaMeta(S.now) });
    msFrame({ lsMsState: S.playing ? 'playing' : 'paused' });
    const pos = LS.mediaPosition(S.time, S.duration);
    if (pos) msFrame({ lsMsPos: pos });
  }
  function mediaSessionSet(it) {
    const m = LS.mediaMeta(it);
    S.msAck = false; S.msLast = Date.now();
    S.msSent = it.key; msFrame({ lsMedia: m });
    if (msOk) {
      try { navigator.mediaSession.metadata = new MediaMetadata(m); } catch (e) { /* formato no admitido */ }
    }
    if (Native.platform !== 'web' && (Native.platform !== 'ios' || experimentOn())) Native.call('nowPlaying', { title: m.title, artist: m.artist, album: m.album, artwork: m.artwork[0] ? m.artwork[0].src : '', duration: it.duration || 0, position: 0, playing: true }).catch(() => {});
  }
  const bgState = { playing: null };
  function mediaSessionTick(st) {
    if (S.now && S.msSent !== S.now.key && st.playing) { S.msSent = S.now.key; S.msAck = false; msFrame({ lsMedia: LS.mediaMeta(S.now) }); }   // el marco puede crearse después
    if (S.now && st.playing && !S.msAck && Date.now() - (S.msLast || 0) > (S.msAck ? 8000 : 2000)) msResend();   // sin confirmación: cada 2 s; con ella, cada 8 s (al bloquear y desbloquear iOS puede volver a poner «±10 s»)
    if (mediaSessionTick.ps !== !!st.playing) {
      mediaSessionTick.ps = !!st.playing; msFrame({ lsMsState: st.playing ? 'playing' : 'paused' });
      if (Native.platform === 'ios' && S.now) {
        // En pausa YouTube suelta la sesión y iOS retira el reproductor a los pocos segundos: la app lo sostiene con los datos de Nsound
        if (st.playing) Native.call('nowPlayingRelease', {}).catch(() => {});
        else {
          const m = LS.mediaMeta(S.now);
          Native.call('nowPlayingHold', { title: m.title, artist: m.artist, album: m.album, artwork: m.artwork[0] ? m.artwork[0].src : '', duration: st.duration > 0 ? st.duration : S.duration, position: st.time || 0, keep: !!store.settings.get().gapless && !!S.userPause }).catch(() => {});   // keep solo si la pausa es del usuario: las que hace el sistema al salir o bloquear se reanudan solas y no deben tocar el audio
        }
      }
    }
    if (msOk) {
      try {
        navigator.mediaSession.playbackState = st.playing ? 'playing' : 'paused';
        const now = Date.now();
        if (now - msPos > 1000) {
          msPos = now;
          const pos = LS.mediaPosition(st.time, st.duration > 0 ? st.duration : S.duration);
          if (pos) { navigator.mediaSession.setPositionState(pos); msFrame({ lsMsPos: pos }); }
        }
      } catch (e) { /* sin soporte */ }
    }
    // El sistema avanza solo el reloj de la pantalla de bloqueo: se envía únicamente cuando cambia reproducir/pausa, tras un salto
    // en la barra de tiempo, o cada 20 s para no desviarse.
    const nowMs = Date.now(), last = mediaSessionTick.last || { pos: 0, at: 0, playing: null };
    const expected = last.pos + (last.playing ? (nowMs - last.at) / 1000 : 0);
    if (Native.platform !== 'web' && Native.platform !== 'ios' && (last.playing !== !!st.playing || Math.abs((st.time || 0) - expected) > 2.5 || nowMs - last.at > 20000)) {
      mediaSessionTick.last = { pos: st.time || 0, at: nowMs, playing: !!st.playing };
      Native.call('nowPlayingState', { position: st.time || 0, duration: st.duration > 0 ? st.duration : S.duration, playing: !!st.playing }).catch(() => {});
    }
  }
  if (msOk) {
    const set = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch (e) { /* acción no admitida */ } };
    set('play', () => Player.play());
    set('pause', () => Player.pause());
    set('previoustrack', () => prev());
    set('nexttrack', () => next());
    set('seekto', (d) => { if (d && typeof d.seekTime === 'number') Player.seek(d.seekTime); });
    set('seekbackward', null);          // sin «−10 s»: en la pantalla de bloqueo salen anterior y siguiente
    set('seekforward', null);
  }
  // Los botones de la pantalla de bloqueo del iPhone llegan como eventos nativos
  Native.onEvent((e) => {
    if (!e || e.type !== 'remote') return;
    if (e.cmd === 'play') Player.play(); else if (e.cmd === 'pause') Player.pause();
    // Al salir de la app, bloquear o desbloquear el móvil el sistema puede pausar YouTube: se reanuda solo si sonaba y no la pausó el usuario
    else if (e.cmd === 'resume') { if (Native.platform === 'android' && (S.wantPlay || S.playing)) Native.call('bgLog', { msg: 'se pide reanudar · suena=' + !!S.playing + ' · quería sonar=' + !!S.wantPlay + ' · pausa del usuario=' + !!S.userPause }).catch(() => {}); msResend(); if (S.now && S.wantPlay && !S.userPause && !(S.duration > 0 && S.time >= S.duration - 2)) rawPlay(); }
    else if (e.cmd === 'next' || e.cmd === 'prev') {
      if (e.cmd === 'next') next(); else prev();
      // Con la pantalla bloqueada y en pausa la canción nueva puede quedarse sin empezar: se insiste unos segundos
      [700, 1600, 3200].forEach((d) => setTimeout(() => { if (!S.playing && S.now && !S.userPause) rawPlay(); }, d));
    }
    else if (e.cmd === 'seek' && typeof e.position === 'number') Player.seek(e.position);
  });


  // ---------- Efecto reactivo en «Reproduciendo» ----------
  // Solo corre con la pantalla abierta, sonando y visible; ~24 fps (15 en móviles modestos) y solo transform/opacity de 2 elementos.
  // Con el ecualizador activo usa el nivel REAL del audio; si no, un pulso suave sin audio real (no se toca el audio para no
  // arriesgar la reproducción en segundo plano). Se apaga con «reducir movimiento», ahorro de datos o batería baja.
  const fxr = { raf: 0, last: 0, e: 0, level: 0, levelAt: 0 };
  const fxLowEnd = (navigator.hardwareConcurrency || 4) <= 4;
  const fxReduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const fxSaveData = !!(navigator.connection && navigator.connection.saveData);
  let fxLowBattery = false;
  if (navigator.getBattery) navigator.getBattery().then((b) => { const f = () => { fxLowBattery = !b.charging && b.level < 0.2; }; f(); b.addEventListener('levelchange', f); b.addEventListener('chargingchange', f); }).catch(() => {});
  window.addEventListener('message', (e) => { if (e.data && typeof e.data.lsLevel === 'number') { fxr.level = e.data.lsLevel; fxr.levelAt = Date.now(); } });
  const reactiveWanted = () => store.settings.get().reactive && !store.settings.get().lite && document.body.classList.contains('fx') && !fxReduce && !fxSaveData && !fxLowBattery
    && !document.hidden && S.playing && S.now && $('#np').classList.contains('open');
  const eqBars = [];                                   // barras del ecualizador de fondo (se crean la primera vez)
  function eqPaint(ts) {
    const box = $('#npEq'); if (!box) return;
    if (!eqBars.length) for (let i = 0; i < 28; i++) { const b = document.createElement('i'); box.appendChild(b); eqBars.push(b); }
    const t = ts / 1000, n = eqBars.length;
    for (let i = 0; i < n; i++) {
      const wob = 0.3 + 0.7 * Math.abs(Math.sin(t * (1.5 + i * 0.37) + i * 1.3));   // cada barra baila a su ritmo; los graves (izquierda) suben más
      const v = Math.min(1, fxr.e * wob * (1.25 - 0.45 * i / n));
      eqBars[i].style.transform = `scaleY(${(0.04 + v * 0.96).toFixed(3)})`;
    }
  }
  function reactiveReset() {
    Player.setEqLevel(false);                          // sin efecto a la vista no se mide el sonido
    $('#np').classList.remove('reactive');
    const a = $('#npArt'), g = $('#npGlow'); if (a) a.style.transform = ''; if (g) { g.style.opacity = ''; g.style.transform = ''; }
  }
  function reactiveTick(ts) {
    fxr.raf = 0;
    if (!reactiveWanted()) { reactiveReset(); return; }
    Player.setEqLevel(store.settings.get().eqEnabled);
    if (ts - fxr.last >= (fxLowEnd ? 66 : 42)) {
      fxr.last = ts;
      const real = Date.now() - fxr.levelAt < 600;
      const target = real ? Math.min(1, fxr.level * 2.6) : LS.pulseAt(ts / 1000, hue(S.now.id));
      fxr.e += (target - fxr.e) * 0.5;
      $('#np').classList.add('reactive');
      $('#npArt').style.transform = `scale(${(0.965 + fxr.e * 0.05).toFixed(3)})`;
      const g = $('#npGlow'); g.style.opacity = (0.3 + fxr.e * 0.55).toFixed(2); g.style.transform = `scale(${(0.92 + fxr.e * 0.16).toFixed(3)})`;
      eqPaint(ts);
    }
    fxr.raf = requestAnimationFrame(reactiveTick);
  }
  function reactiveKick() { if (!fxr.raf && reactiveWanted()) fxr.raf = requestAnimationFrame(reactiveTick); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) Player.setEqLevel(false); else reactiveKick(); });

  // Web (Safari / Chrome del móvil): un audio silencioso en bucle mantiene viva la sesión de audio de la página con la pantalla
  // bloqueada. Así el sistema sigue ejecutando la página (para reanudar si YouTube se pausa) y muestra NUESTROS datos y botones
  // en la pantalla de bloqueo. Solo en la web: las apps ya tienen su propio arreglo.
  const keepAlive = (() => {
    if (Native.platform !== 'web' || typeof Audio === 'undefined' || typeof Blob === 'undefined') return { on() {}, off() {} };
    let a = null;
    const make = () => {
      const n = 8000, buf = new Uint8Array(44 + n).fill(128), dv = new DataView(buf.buffer);
      const str = (o, t) => { for (let i = 0; i < t.length; i++) buf[o + i] = t.charCodeAt(i); };
      str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
      dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
      str(36, 'data'); dv.setUint32(40, n, true);
      const el = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
      el.loop = true; el.setAttribute('playsinline', '');
      // Si la pausa la hace el sistema (botón de los cascos, pantalla de bloqueo), YouTube también se pausa
      el.addEventListener('pause', () => { if (mine > 0) { mine--; return; } if (S.now && !S.userPause) Player.pause(); });
      return el;
    };
    let mine = 0;                                      // pausas que hacemos nosotros (no son del sistema)
    return {
      on() { try { if (!a) a = make(); if (a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* sin audio */ } },
      off() { try { if (a && !a.paused) { mine++; a.pause(); } } catch (e) { /* ya parado */ } },
    };
  })();

  // Si el sistema pausa la música al bloquear el móvil (sin que el usuario haya pausado), se reanuda sola (hasta 3 veces por canción)
  const rawPause = Player.pause.bind(Player), rawPlay = Player.play.bind(Player);
  Player.pause = () => { S.userPause = true; S.wantPlay = false; keepAlive.off(); rawPause(); };
  Player.play = () => {
    if (S.resumeAt != null && S.now && !S.playing) { start({ startAt: S.resumeAt }); S.wantPlay = true; return; }   // canción guardada: empieza en su segundo
    S.userPause = false; S.wantPlay = true; keepAlive.on(); rawPlay();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) S.hiddenAt = Date.now(); });
  function autoResume(st) {
    if (st.playing) { if (st.time > 6) S.resumeTries = 0; return; }
    // Solo si la pausa llega justo al bloquear (la hace el sistema). Una pausa más tarde viene de los cascos o del usuario: se respeta
    if (!LS.shouldAutoResume({ playing: st.playing, hidden: document.hidden, userPause: S.userPause, hasNow: !!S.now, tries: S.resumeTries,
      time: S.time, duration: S.duration, hiddenAt: S.hiddenAt, now: Date.now() })) return;
    S.resumeTries = (S.resumeTries || 0) + 1;
    setTimeout(() => { if (!S.playing && !S.userPause && document.hidden) rawPlay(); }, 500);
  }

  Player.on('state', (st) => {
    if (Native.platform === 'android' && bgState.playing !== !!st.playing) {
      bgState.playing = !!st.playing;
      Native.call('bgLog', { msg: (st.playing ? 'suena' : 'en pausa') + ' · t=' + Math.round(st.time || 0) + ' s · pausa del usuario=' + !!S.userPause + ' · página oculta=' + document.hidden }).catch(() => {});
    }
    if (st.playing && !S.userPause) S.wantPlay = true;
    if (st.playing && Native.platform === 'android' && !S.bgHinted) {
      S.bgHinted = true;
      bgPanel.hint();
    }
    S.playing = st.playing; S.time = st.time; if (st.duration > 0) S.duration = st.duration;
    if (S.now && S.counted !== S.now.key && S.time >= LS.countsAfter(S.duration)) { S.counted = S.now.key; historyAdd(S.now); }
    if (S.resumeAt == null) resumeSave(!st.playing);       // sonando cada ~5 s; en pausa se guarda al momento
    mediaSessionTick(st);
    autoResume(st);
    reactiveKick();
    if (st.playing && st.time > 1) S.skips = 0;       // ya suena: se acaba la racha de errores
    LS.setIcon($('#play'), st.playing ? 'pause' : 'play');
    $('#elapsed').textContent = LS.formatTime(S.time);
    $('#total').textContent = LS.formatTime(S.duration);
    const p = $('#progress');
    if (!p.dataset.drag) { p.max = Math.max(1, S.duration); p.value = Math.min(S.time, p.max); p.style.setProperty('--p', (100 * p.value / p.max) + '%'); }
    document.body.classList.toggle('playing', st.playing);
    syncNp();
    followLyrics();
  });
  Player.on('ended', onEnded);
  Player.on('error', (e) => {
    const t = S.now ? S.now.title : '';
    toast(e.code === 101 || e.code === 150 ? `«${t}» no permite reproducirse fuera de youtube.com (lo decide quien lo subió).` : `No se pudo reproducir «${t}» (${e.message || 'error ' + e.code}).`);
    showVideo(false);
    S.skips++;
    if (S.skips <= 3 && S.index + 1 < S.queue.length) setTimeout(next, 1200);
    else if (S.skips > 3) toast('YouTube no deja reproducir estos vídeos ahora mismo. Prueba con otro o inténtalo más tarde.', 7000);
  });

  function updateBar() {
    const it = S.now;
    if (!it) return;
    document.body.classList.add('has-track');
    artHue(artOf(it), it.id, (c) => { const st = document.body.style; st.setProperty('--h', c.h); st.setProperty('--sat', c.s + '%'); st.setProperty('--lum', c.l + '%'); });
    recentPush(it);
    mediaSessionSet(it);
    $$('.card.cur, .crow.cur').forEach((c) => c.classList.remove('cur'));
    $$('.card[data-key], .crow[data-key]').forEach((c) => { if (c.dataset.key === it.key) c.classList.add('cur'); });
    updateNp();
    $('#nowTitle').textContent = it.title;
    $('#nowSub').textContent = it.sub + (it.src === 'yt' ? ' · YouTube' : '');
    if ($('#nowImg').getAttribute('src') !== artOf(it)) $('#nowImg').src = artOf(it);
    $('#nowImg').style.visibility = artOf(it) ? 'visible' : 'hidden';
    LS.setIcon($('#heart'), store.library.has(it) ? 'heartOn' : 'heart');
    $('#heart').classList.toggle('on', store.library.has(it));
  }

  // ---------- Pantalla «Reproduciendo» (estilo Nsound) ----------
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* sin vibración */ } };

  function toggleHeart() {
    if (!S.now) return;
    store.library.toggle(S.now);
    buzz();
    updateBar();
    for (const el of [$('#heart'), $('#npHeart')]) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    if (S.page === 'library') render();
  }

  function updateNp() {
    const it = S.now;
    if (!it) return;
    const img = $('#npImg');
    const big = it.cover || (LS.isSquareCover(it.thumb) ? it.thumb : it.src === 'yt' ? `https://i.ytimg.com/vi/${it.id}/hq720.jpg` : (it.thumb || ''));   // portada cuadrada si la hay; hq720 no trae bandas negras
    img.onerror = () => { img.onerror = null; img.src = (it.thumb || '').replace('mqdefault', 'hqdefault'); };
    if (img.getAttribute('src') !== big) img.src = big;
    $('#npTitle').textContent = it.title;
    const artistName = it.src === 'yt' && it.artist ? LS.cleanArtistName(it.artist) : '';
    $('#npSub').innerHTML = (artistName ? `<span class="alink" data-act="artist" data-name="${esc(artistName)}">${esc(it.sub)}</span>` : esc(it.sub)) + (it.src === 'yt' ? ' · YouTube' : '');
    const saved = store.library.has(it);
    LS.setIcon($('#npHeart'), saved ? 'heartOn' : 'heart');
    $('#npHeart').classList.toggle('on', saved);
  }

  function syncNp() {
    if (!$('#np').classList.contains('open')) return;
    LS.setIcon($('#npPlay'), S.playing ? 'pause' : 'play');
    $('#npElapsed').textContent = LS.formatTime(S.time);
    $('#npTotal').textContent = LS.formatTime(S.duration);
    const p = $('#npProgress');
    if (!p.dataset.drag) { p.max = Math.max(1, S.duration); p.value = Math.min(S.time, p.max); p.style.setProperty('--p', (100 * p.value / p.max) + '%'); }
  }

  // «Atrás» (botón o gesto de Android): cierra lo que esté encima antes de cambiar de página. Devuelve true si cerró algo.
  function closeOverlays() {
    let closed = false;
    if ($('#np').classList.contains('open')) { closeNp(); closed = true; }
    ['#imp', '#qp', '#qm'].forEach((sel) => { const o = $(sel); if (o && !o.hidden) { o.hidden = true; importing.cancel = true; closed = true; } });
    if (videoMode() === 'full' && S.now && !S.audioOnly) { setVideoMode('pip'); closed = true; }
    const ly = $('#lyrics'); if (ly && !ly.hidden) { ly.hidden = true; closed = true; }
    const am = $('#addMenu'); if (am && !am.hidden) { am.hidden = true; closed = true; }
    return closed;
  }
  window.__lsBack = closeOverlays;

  const openNp = () => { if (!S.now) return; updateNp(); $('#np').classList.add('open'); syncNp(); reactiveKick(); };
  const closeNp = () => $('#np').classList.remove('open');

  $('.now').addEventListener('click', () => { if (document.body.classList.contains('fx')) openNp(); });
  $('#npClose').onclick = closeNp;
  $('#npShuffle').onclick = toggleShuffle; $('#shuffleBtn').onclick = toggleShuffle;
  $('#npRepeat').onclick = toggleRepeat; $('#repeatBtn').onclick = toggleRepeat;
  paintModes();
  $('#npPrev').onclick = prev;
  $('#npNext').onclick = next;
  $('#npPlay').onclick = () => { buzz(); Player.toggle(); };
  $('#npHeart').onclick = toggleHeart;
  $('#npAdd').onclick = (e) => { e.stopPropagation(); openAddMenu(); };
  $('#npQueue').onclick = () => openQueue();
  $('#npRadio').onclick = () => startRadio(S.now);
  $('#npLyrics').onclick = () => {             // letra grande dentro de «Reproduciendo» (la línea que suena, encendida)
    const np = $('#np'), on = !np.classList.contains('karaoke');
    np.classList.toggle('karaoke', on); $('#npLyrics').classList.toggle('on', on);
    if (on) { S.lyricIndex = -1; if (S.lyricsFor === (S.now && S.now.key)) drawNpLyrics(); else loadLyrics(); }
  };
  $('#npLyricsLines').onclick = (e) => { const p = e.target.closest('p'); if (p && S.lyrics && S.lyrics.synced) Player.seek(S.lyrics.lines[+p.dataset.i].time); };
  $('#npVideo').onclick = () => { closeNp(); if (S.now) showVideo(true); };
  const npp = $('#npProgress');
  npp.addEventListener('input', () => { npp.dataset.drag = '1'; $('#npElapsed').textContent = LS.formatTime(+npp.value); npp.style.setProperty('--p', (100 * npp.value / npp.max) + '%'); });
  npp.addEventListener('change', () => { delete npp.dataset.drag; Player.seek(+npp.value); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNp(); });
  let swipeY = null;
  $('#np').addEventListener('touchstart', (e) => { swipeY = e.touches[0].clientY; }, { passive: true });
  $('#np').addEventListener('touchend', (e) => { if (swipeY !== null && e.changedTouches[0].clientY - swipeY > 110 && $('#np').scrollTop === 0) closeNp(); swipeY = null; }, { passive: true });

  // ---------- Letra ----------
  async function loadLyrics() {
    const it = S.now;
    if (!it || S.lyricsFor === it.key) return;
    S.lyricsFor = it.key; S.lyrics = null; S.lyricIndex = -1;
    const info = $('#lyricsInfo'), list = $('#lyricsList');
    list.innerHTML = ''; info.textContent = 'Buscando la letra…'; drawNpLyrics('Buscando la letra…');
    const g = it.src !== 'yt' ? { artist: it.sub, title: it.title }
      : it.artist ? { artist: it.artist, title: LS.cleanTitle(it.title).title } : LS.guessTrack(it.title, it.sub);
    try {
      const base = 'https://lrclib.net/api/search?';
      let found = LS.pickLyrics(await Native.fetchText(base + 'track_name=' + encodeURIComponent(g.title) + '&artist_name=' + encodeURIComponent(g.artist)), it.duration);
      if (!found) found = LS.pickLyrics(await Native.fetchText(base + 'q=' + encodeURIComponent(g.artist + ' ' + g.title)), it.duration);
      if (S.lyricsFor !== it.key) return;
      S.lyrics = found;
      nlWrite(found ? LS.removeMissingLyric(nlRead(), it.key) : LS.addMissingLyric(nlRead(), { key: it.key, artist: g.artist, title: g.title }));
      info.textContent = !found ? `No hay letra para «${g.title}».` : found.synced ? `${g.artist} — ${g.title}` : `${g.artist} — ${g.title} (sin sincronizar)`;
      list.innerHTML = found ? found.lines.map((l, i) => `<li data-i="${i}">${esc(l.text) || '&nbsp;'}</li>`).join('') : '';
      drawNpLyrics(found ? '' : info.textContent);
    } catch (e) { info.textContent = 'No se pudo cargar la letra: ' + e.message; drawNpLyrics('No se pudo cargar la letra.'); }
  }

  function drawNpLyrics(msg) {
    const box = $('#npLyricsLines'), info = $('#npLyricsInfo');
    info.textContent = msg || '';
    if (msg || !S.lyrics) { box.innerHTML = ''; return; }
    box.classList.toggle('static', !S.lyrics.synced);
    box.innerHTML = S.lyrics.lines.map((l, i) => `<p data-i="${i}">${esc(l.text) || '♪'}</p>`).join('');
    $('#npLyricsBox').scrollTop = 0;
    S.lyricIndex = -1; followLyrics();
  }

  function followLyrics() {
    const karaoke = $('#np').classList.contains('karaoke') && $('#np').classList.contains('open');
    if (!S.lyrics || !S.lyrics.synced || ($('#lyrics').hidden && !karaoke)) return;
    const i = LS.lyricIndexAt(S.lyrics.lines, S.time + 0.3);
    if (i === S.lyricIndex) return;
    S.lyricIndex = i;
    if (!$('#lyrics').hidden) {
      $$('#lyricsList li.on').forEach((li) => li.classList.remove('on'));
      const li = $(`#lyricsList li[data-i="${i}"]`);
      if (li) { li.classList.add('on'); li.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
    if (karaoke) {
      $$('#npLyricsLines p').forEach((p, n) => { p.classList.toggle('on', n === i); p.classList.toggle('past', n < i); });
      const p = $(`#npLyricsLines p[data-i="${i}"]`), box = $('#npLyricsBox');
      if (p) box.scrollTop = p.offsetTop - box.clientHeight * 0.38;
    }
  }


  // ---------- Importar una canción, lista pública o artista ----------
  const importing = { busy: false, cancel: false, pauseUntil: 0, files: null };
  const PENDING_KEY = 'ls.importPending';
  const pendingGet = () => { try { const v = JSON.parse(recentStore.getItem(PENDING_KEY) || 'null'); return v && v.plId && Array.isArray(v.wanted) ? v : null; } catch (e) { return null; } };
  const pendingSet = (v) => { try { recentStore.setItem(PENDING_KEY, JSON.stringify(v || null)); } catch (e) { /* sin almacenamiento */ } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function openImport() {
    let o = $('#imp');
    if (!o) { o = document.createElement('div'); o.id = 'imp'; o.className = 'imp'; document.body.appendChild(o); }
    const pend = pendingGet();
    o.innerHTML = `<div class="imp-box" role="dialog" aria-modal="true" aria-label="Importar lista de reproducción">
      <h2>Importar lista de reproducción</h2><p class="imp-sub">Importa una canción, una lista pública o un artista.</p>
      ${pend ? `<div class="imp-pend">Importación sin terminar: «${esc(pend.name)}» (${pend.total - pend.wanted.length} de ${pend.total}).
        <div class="imp-btns"><button data-act="importdrop">Descartar</button><button class="primary" data-act="importresume">Continuar</button></div></div>` : ''}
      <input id="impUrl" type="url" inputmode="url" autocomplete="off" placeholder="${esc(LS.IMPORT_HINT)}…" aria-label="Enlace">
      <div class="imp-or">o una lista grande desde un archivo</div>
      <label class="imp-file"><input id="impFile" type="file" accept=".csv,.json,.txt,text/csv,application/json,text/plain" hidden>Elegir archivo (CSV, JSON o TXT)</label>
      <p class="imp-note">${esc(LS.IMPORT_NOTICE)} <b>Spotify:</b> por enlace llegan solo las primeras canciones (unas 50–100). Para la lista completa, hasta ${LS.IMPORT_MAX}, exporta tu lista con Exportify (CSV) o con «Descargar tus datos» (JSON) y elige el archivo.</p>
      <div id="impOut" class="imp-out" aria-live="polite"></div>
      <div class="imp-btns"><button data-act="importclose">Cancelar</button><button id="impGo" class="primary" data-act="importgo">Importar</button></div></div>`;
    o.hidden = false;
    o.onclick = (e) => { if (e.target === o) closeImport(); };
    o.onkeydown = (e) => { if (e.key === 'Escape') closeImport(); if (e.key === 'Enter' && e.target.id === 'impUrl') runImport(); };
    $('#impFile').onchange = readImportFile;
    setTimeout(() => $('#impUrl') && $('#impUrl').focus(), 50);
  }
  function closeImport() { importing.cancel = true; const o = $('#imp'); if (o) o.hidden = true; }

  // ---------- Copia de la biblioteca ----------
  function exportLibrary() {
    const data = LS.buildBackup(store.library.items(), store.playlists.all());
    const n = data.library.length, m = data.playlists.length;
    if (!n && !m) { toast('Aún no hay nada que exportar: guarda canciones o crea listas.'); return; }
    const name = LS.backupFileName(), text = JSON.stringify(data);
    if (Native.platform === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(`Biblioteca exportada: ${n} guardadas y ${m} listas.`);
    } else {
      Native.call('saveText', { name, text }).then(() => toast(`Elige dónde guardar el archivo (${n} guardadas, ${m} listas).`)).catch(() => toast('No se pudo guardar el archivo.'));
    }
  }
  function restoreBackup(b) {
    const out = $('#impOut');
    let lib = store.library.addMany(b.library), lists = 0, songs = 0;
    for (const p of b.playlists) {
      const have = store.playlists.all().find((x) => x.name === p.name);
      const pl = have || store.playlists.create(p.name);
      if (!have) lists++;
      songs += store.playlists.addMany(pl.id, p.items);
    }
    out.innerHTML = `<b>Copia restaurada.</b> Se añadieron ${lib} canciones guardadas, ${lists} listas nuevas y ${songs} canciones en listas. No se borró nada de lo que ya tenías.`
      + `<button class="primary" data-act="importopen" data-id="">Ver biblioteca</button>`;
    $('#impGo').hidden = true;
  }

  async function readImportFile(e) {
    const f = e.target.files && e.target.files[0], out = $('#impOut');
    if (!f || importing.busy) return;
    if (f.size > 6 * 1024 * 1024) { out.textContent = 'El archivo es demasiado grande (máximo 6 MB).'; return; }
    let text;
    try { text = await f.text(); } catch (err) { out.textContent = 'No pude leer el archivo.'; return; }
    const backup = LS.parseBackup(text);
    if (backup) { restoreBackup(backup); return; }
    const r = LS.parseImportFile(f.name, text);
    if (r.error) { out.textContent = r.error; return; }
    importing.files = r.playlists;
    if (r.playlists.length === 1) { startFromFile(0); return; }
    out.innerHTML = `<b>Elige la lista (${r.playlists.length}):</b><div class="imp-pick">${r.playlists.slice(0, 60).map((l, i) =>
      `<button data-act="importpick" data-i="${i}">${esc(l.name)} · ${l.total}</button>`).join('')}</div>`;
  }
  function startFromFile(i) {
    const l = importing.files && importing.files[i];
    if (!l) return;
    importTracks({ name: l.name, plId: null, wanted: l.tracks, total: l.tracks.length, found: 0, missing: [], tries: {}, extra: l.total > l.tracks.length ? l.total : 0 });
  }

  async function runImport() {
    const out = $('#impOut');
    if (importing.busy) { out.textContent = 'Espera un momento: se está terminando la importación anterior.'; return; }
    const link = LS.parseImportLink($('#impUrl').value);
    if (link.error) { out.textContent = link.error; return; }
    importing.busy = true; importing.cancel = false; $('#impGo').disabled = true;
    let info;
    try {
      out.textContent = 'Leyendo el enlace…';
      let text;
      try { text = await Native.fetchText(link.fetchUrl); } catch (e) { throw new Error('No se pudo abrir el enlace (¿es público? ¿hay conexión?).'); }
      info = LS.parseImported(link, text);
      if (!info.tracks.length) throw new Error('No se encontraron canciones. La lista debe ser pública, y el servicio puede haber cambiado su página.');
    } catch (e) { out.textContent = e.message || 'No se pudo importar.'; importing.busy = false; $('#impGo').disabled = false; return; }
    importing.busy = false;
    importTracks({ name: info.name || 'Lista importada', plId: null, wanted: info.tracks, total: info.tracks.length, found: 0, missing: [], tries: {}, extra: 0,
      tip: link.service === 'spotify' && link.kind === 'playlist' && info.tracks.length >= 50 ? 'Spotify solo entrega las primeras canciones por enlace. Si tu lista es más larga, exporta el archivo (Exportify o «Descargar tus datos») y elígelo con «Elegir archivo».' : '' });
  }

  // Busca una canción; si YouTube pide calma (429 / error de red) espera y reintenta. Devuelve { item } | { miss } | { retry }
  async function searchOne(t) {
    const q = (t.artist + ' ' + t.title).trim();
    for (let a = 0; a < 2; a++) {
      const wait = importing.pauseUntil - Date.now();
      if (wait > 0) await sleep(wait);
      if (importing.cancel) return { retry: true };
      try {
        const res = (await musicSearch(q)).filter((m) => LS.isSong({ title: m.title, duration: m.duration }));
        const m = LS.pickImportMatch(t, res);
        return m ? { item: musicItem(m) } : { miss: true };
      } catch (e) {
        if (!/429|HTTP 5|timeout|network|fetch|conex|abort/i.test(String(e && e.message))) return { miss: true };   // sin resultados: no es un límite
        importing.pauseUntil = Date.now() + 10000 * (a + 1);
      }
    }
    return { retry: true };
  }

  // Importa por lotes de 24 con 3 búsquedas a la vez; guarda cada lote en la lista y el avance, para poder continuar si se corta
  async function importTracks(state) {
    const out = $('#impOut'), btn = $('#impGo');
    for (let i = 0; i < 100 && importing.busy; i++) await sleep(100);         // si una importación cerrada a medias aún termina su lote, se espera
    importing.busy = true; importing.cancel = false; btn.disabled = true; btn.hidden = false;
    if (!state.plId || !store.playlists.find(state.plId)) state.plId = store.playlists.create(state.name || 'Lista importada').id;
    const pl = store.playlists.find(state.plId);
    let strikes = 0;
    try {
      while (state.wanted.length && !importing.cancel) {
        const chunk = state.wanted.slice(0, 24), items = [], again = [], done = new Set();
        let next = 0;
        await Promise.all([0, 1, 2].map(async () => {
          while (next < chunk.length && !importing.cancel) {
            const t = chunk[next++], r = await searchOne(t);
            if (r.retry && importing.cancel) break;                     // cerrado a medias: esta queda pendiente
            done.add(t);
            if (r.item) items.push(r.item);
            else if (r.miss) state.missing.push((t.artist ? t.artist + ' — ' : '') + t.title);
            else {
              const k = t.title + '|' + t.artist;
              state.tries[k] = (state.tries[k] || 0) + 1;
              if (state.tries[k] >= 3) state.missing.push((t.artist ? t.artist + ' — ' : '') + t.title + ' (YouTube no respondió)'); else again.push(t);
            }
            const paused = importing.pauseUntil > Date.now();
            out.textContent = `Buscando en YouTube Music… ${state.total - state.wanted.length + next - again.length} de ${state.total} · ${state.found + items.length} encontradas${paused ? ' · YouTube pidió una pausa, reintentando…' : ''}`;
          }
        }));
        // Se guarda siempre lo ya buscado, aunque se haya cerrado a medias, para poder continuar sin repetir
        const added = store.playlists.addMany(state.plId, items);
        state.found += added; state.dups = (state.dups || 0) + (items.length - added);
        state.wanted = state.wanted.filter((t) => !done.has(t)).concat(again);
        pendingSet(state.wanted.length ? state : null);
        if (importing.cancel) break;
        strikes = again.length === chunk.length ? strikes + 1 : 0;
        if (strikes >= 3) { out.textContent = `YouTube está limitando las búsquedas. Se guardó lo hecho (${state.found} de ${state.total}); pulsa «Importar» más tarde y «Continuar».`; return; }
      }
      if (importing.cancel) return;                                   // cerrado a medias: queda guardado para continuar
      pendingSet(null);
      if (!state.found) throw new Error('No se encontró ninguna de las canciones en YouTube Music.');
      out.innerHTML = `<b>${state.found} de ${state.total} canciones</b> añadidas a «${esc(pl.name)}».`
        + (state.dups ? `<p class="imp-note">${state.dups} coincidían con canciones ya añadidas (la misma versión) y no se repiten.</p>` : '')
        + (state.tip ? `<p class="imp-note">${esc(state.tip)}</p>` : '')
        + (state.extra ? `<p class="imp-note">Tu lista tiene ${state.extra} canciones: se importaron las primeras ${LS.IMPORT_MAX}.</p>` : '')
        + (state.missing.length ? `<details><summary>${state.missing.length} sin encontrar</summary><ul>${state.missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></details>` : '')
        + `<button class="primary" data-act="importopen" data-id="${esc(pl.id)}">Abrir lista</button>`;
      btn.hidden = true;
    } catch (e) {
      out.textContent = e.message || 'No se pudo importar.';
    } finally { importing.busy = false; btn.disabled = false; }
  }

  // ---------- Cola de reproducción ----------
  function applyQueue(r) { S.queue = r.queue; S.index = r.index; }
  function queueIt(key, mode) {
    const it = reg.get(key);
    if (!it) return;
    if (!S.now || !S.queue.length) { play(key, ''); toast('Reproduciendo «' + it.title + '»'); return; }
    applyQueue(LS.queueAdd(S.queue, S.index, it, mode));
    buzz();
    toast(mode === 'next' ? 'Sonará a continuación: ' + it.title : 'Añadida a la cola: ' + it.title);
    const qp = $('#qp');
    if (qp && !qp.hidden) renderQueue();
  }
  function sheet(id) {
    let o = $('#' + id);
    if (!o) { o = document.createElement('div'); o.id = id; o.className = 'imp'; o.hidden = true; document.body.appendChild(o); }
    return o;
  }
  function openCardMenu(key) {
    const it = reg.get(key);
    if (!it) return;
    const o = sheet('qm');
    o.innerHTML = `<div class="imp-box" role="dialog" aria-modal="true"><h2>${esc(it.title)}</h2><p class="imp-sub">${esc(it.sub)}</p>
      <div class="imp-btns" style="flex-direction:column"><button data-act="qnext" data-key="${esc(key)}">Reproducir a continuación</button>
      <button data-act="qend" data-key="${esc(key)}">Añadir al final de la cola</button><button data-act="qradio" data-key="${esc(key)}">Iniciar radio de esta canción</button><button data-act="qmclose">Cancelar</button></div></div>`;
    o.hidden = false;
    o.onclick = (e) => { if (e.target === o) o.hidden = true; };
  }
  function openQueue() {
    const o = sheet('qp');
    o.hidden = false;
    o.onclick = (e) => { if (e.target === o) o.hidden = true; };
    o.onkeydown = (e) => { if (e.key === 'Escape') o.hidden = true; };
    renderQueue();
  }
  function renderQueue() {
    const o = $('#qp');
    const cur = S.queue[S.index];
    const up = S.queue.map((it, i) => [it, i]).filter(([, i]) => i > S.index);
    const row = (it, i) => `<li><button class="q-main" data-act="qjump" data-i="${i}"><span class="cthumb" style="--h:${hue(it.id)}">${it.thumb ? `<img loading="lazy" alt="" src="${esc(it.thumb)}" onerror="this.remove()">` : ''}</span><span class="qt"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span></button>
      <button class="q-b" aria-label="Opciones de ${esc(it.title)}" data-act="qopts" data-i="${i}">⋯</button></li>`;
    o.innerHTML = `<div class="imp-box" role="dialog" aria-modal="true" aria-label="Cola de reproducción"><h2>Cola</h2>
      ${cur ? `<div class="q-now"><span class="cthumb" style="--h:${hue(cur.id)}">${artOf(cur) ? `<img alt="" src="${esc(artOf(cur))}" onerror="this.remove()">` : ''}</span><span class="qt"><small>SUENA AHORA</small><b>${esc(cur.title)}</b><small>${esc(cur.sub)}</small></span></div>` : '<p class="imp-sub">No hay nada sonando.</p>'}
      ${up.length ? `<ul class="q-list">${up.map(([it, i]) => row(it, i)).join('')}</ul>` : '<p class="imp-note">No hay más canciones en la cola. Mantén pulsada una tarjeta (o clic derecho) para añadirla.</p>'}
      <div class="imp-btns">${up.length ? '<button data-act="qclear">Vaciar</button>' : ''}<button class="primary" data-act="qpclose">Cerrar</button></div></div>`;
  }
  // Opciones de una canción de la cola (el «⋯» de su fila)
  function openQueueOptions(i) {
    const it = S.queue[i];
    if (!it || i <= S.index) return;
    const o = sheet('qo');
    o.innerHTML = `<div class="imp-box" role="dialog" aria-modal="true" aria-label="Opciones de la canción"><h2>${esc(it.title)}</h2><p class="imp-sub">${esc(it.sub)}</p>
      <div class="imp-btns" style="flex-direction:column"><button data-act="qonow" data-i="${i}">Reproducir ahora</button>
      <button data-act="qonext" data-i="${i}" ${i === S.index + 1 ? 'disabled' : ''}>Reproducir a continuación</button>
      <button data-act="qup" data-i="${i}" ${i <= S.index + 1 ? 'disabled' : ''}>Subir un puesto</button>
      <button data-act="qdown" data-i="${i}" ${i >= S.queue.length - 1 ? 'disabled' : ''}>Bajar un puesto</button>
      <button data-act="qoradio" data-i="${i}">Iniciar radio de esta canción</button>
      <button data-act="qodel" data-i="${i}">Quitar de la cola</button><button data-act="qoclose">Cancelar</button></div></div>`;
    o.hidden = false;
    o.onclick = (e) => { if (e.target === o) o.hidden = true; };
  }
  // Mantener pulsada una tarjeta (o clic derecho) abre su menú de cola
  let pressTimer = 0, suppressClick = 0;
  document.addEventListener('contextmenu', (e) => { const c = e.target.closest && e.target.closest('.card[data-key]'); if (c) { e.preventDefault(); openCardMenu(c.dataset.key); } });
  document.addEventListener('touchstart', (e) => {
    const c = e.target.closest && e.target.closest('.card[data-key]');
    clearTimeout(pressTimer);
    if (c) pressTimer = setTimeout(() => { suppressClick = Date.now() + 600; openCardMenu(c.dataset.key); }, 550);
  }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => document.addEventListener(ev, () => clearTimeout(pressTimer), { passive: true }));
  document.addEventListener('click', (e) => { if (Date.now() < suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ---------- Listas ----------
  function newList(addCurrent) {
    const name = prompt('Nombre de la lista');
    if (!name || !name.trim()) return;
    const p = store.playlists.create(name);
    if (addCurrent && S.now) store.playlists.toggle(p.id, S.now);
    go('#/library/pl/' + p.id);
  }

  function openAddMenu() {
    const m = $('#addMenu');
    if (!S.now) { toast('Reproduce algo para añadirlo a una lista.'); return; }
    m.innerHTML = store.playlists.all().map((p) => `<button data-act="toggleplist" data-id="${esc(p.id)}">${store.playlists.has(p.id, S.now) ? '✓ ' : ''}${esc(p.name)}</button>`).join('')
      + '<button data-act="newlistwith">+ Nueva lista con esta canción…</button>';
    m.hidden = !m.hidden;
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-hero],[data-act],[data-scope],[data-genre],[data-sub],[data-page],[data-look],[data-logo]');
    if (!t) { $('#addMenu').hidden = true; return; }
    const d = t.dataset;
    if (d.logo) { store.settings.set({ logo: d.logo }); applyLogo(); if (S.page === 'settings') render(); return; }
    if (d.look) { store.settings.set({ look: d.look }); applyLook(d.look); if (S.page === 'settings') render(); return; }
    if (d.hero !== undefined) { heroGo(/^\d+$/.test(d.hero) ? Number(d.hero) : d.hero); return; }
    if (d.page) { go('#/' + d.page); return; }
    if (d.scope) {
      if (S.page === 'home' && d.scope === 'track') { go('#/music'); return; }     // Música y Vídeos abren su apartado directamente
      if (S.page === 'home' && d.scope === 'video') { go('#/videos'); return; }
      S.scope = d.scope; render(); return;
    }
    if (d.genre) { S.genre = d.genre; if (d.genre !== LS.GENRES[0]) genreBump(d.genre); render(); return; }
    if (d.sub) { go(d.sub === 'saved' ? '#/library' : d.sub === 'downloads' ? '#/library/downloads' : '#/library/pl/' + d.sub.slice(3)); return; }
    switch (d.act) {
      case 'play': play(d.key, d.list); break;
      case 'bgbattery': bgPanel.battery(); break;
      case 'bgauto': bgPanel.autostart(); break;
      case 'bgreport': bgPanel.report(); break;
      case 'bgclear': Native.call('bgClear', {}).then(() => { const el = $('#bgReport'); if (el) { el.value = ''; el.style.display = 'none'; } toast('Informe borrado.', 2500); }).catch(() => {}); break;
      case 'bgcopy': { const el = $('#bgReport'); if (!el) break; el.focus(); el.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* sin permiso */ } toast(ok ? 'Informe copiado.' : 'Selecciona el texto y cópialo a mano.', 3500); break; }
      case 'bgapp': bgPanel.appSettings(); break;
      case 'artist': go(LS.artistHash(d.name)); break;
      case 'back': if (history.length > 1) history.back(); else go('#/music'); break;
      case 'playartist': { const k = lists.get('artist') || []; if (k.length) play(k[0], 'artist'); break; }
      case 'artistradio': {
        const k = lists.get('artist') || [], seed = reg.get(k[0]);
        if (!seed) break;
        toast('Preparando la radio de ' + S.artist + '…', 2500);
        radioFor(seed).then((radio) => { const items = [seed, ...LS.pickRadio(radio, [seed.id], 40).map(musicItem)]; openColl({ kind: 'radio', title: 'Radio de ' + S.artist, sub: 'Empieza con ' + seed.title, art: seed.thumb, items }); }).catch(() => play(seed.key, 'artist'));
        break;
      }
      case 'bio': t.classList.toggle('open'); break;
      case 'album': openAlbum(d.artist, d.title, d.id, d.art); break;
      case 'collplay': collPlay(false); break;
      case 'collshuffle': collPlay(true); break;
      case 'collqueue': collQueue(); break;
      case 'rowmenu': openCardMenu(d.key); break;
      case 'mix': { const keys = lists.get(d.list) || []; if (keys.length) { const its = keys.map((k) => reg.get(k)).filter(Boolean); openColl({ kind: 'radio', title: d.title, sub: d.blurb, art: its[0] && its[0].thumb, items: its }); } break; }
      case 'playall': { const k = lists.get('lib') || []; if (k.length) play(k[0], 'lib'); break; }
      case 'newlist': newList(false); break;
      case 'qnext': queueIt(d.key, 'next'); $('#qm').hidden = true; break;
      case 'qend': queueIt(d.key, 'end'); $('#qm').hidden = true; break;
      case 'qradio': $('#qm').hidden = true; startRadio(reg.get(d.key)); break;
      case 'qmclose': $('#qm').hidden = true; break;
      case 'qpclose': $('#qp').hidden = true; break;
      case 'qjump': S.index = Number(d.i); S.skips = 0; start(); renderQueue(); break;
      case 'qopts': openQueueOptions(Number(d.i)); break;
      case 'qoclose': $('#qo').hidden = true; break;
      case 'qonow': $('#qo').hidden = true; S.index = Number(d.i); S.skips = 0; start(); renderQueue(); break;
      case 'qonext': { $('#qo').hidden = true; const i = Number(d.i), it = S.queue[i]; if (!it) break; const r = LS.queueRemove(S.queue, S.index, i); applyQueue(LS.queueAdd(r.queue, r.index, it, 'next')); toast('Sonará a continuación: ' + it.title, 2500); renderQueue(); break; }
      case 'qoradio': { $('#qo').hidden = true; const it = S.queue[Number(d.i)]; if (it) { $('#qp').hidden = true; startRadio(it); } break; }
      case 'qodel': $('#qo').hidden = true; applyQueue(LS.queueRemove(S.queue, S.index, Number(d.i))); renderQueue(); break;
      case 'qup': case 'qdown': $('#qo').hidden = true; applyQueue(LS.queueMove(S.queue, S.index, Number(d.i), d.act === 'qup' ? -1 : 1)); renderQueue(); break;
      case 'qdel': applyQueue(LS.queueRemove(S.queue, S.index, Number(d.i))); renderQueue(); break;
      case 'qclear': applyQueue(LS.queueClearUpcoming(S.queue, S.index)); renderQueue(); break;
      case 'import': openImport(); break;
      case 'tour': openTour(); break;
      case 'srccheck': checkSources(); break;
      case 'nlclear': nlWrite([]); drawMissingLyrics(); break;
      case 'export': exportLibrary(); break;
      case 'importgo': runImport(); break;
      case 'importpick': startFromFile(Number(d.i)); break;
      case 'importresume': { const pe = pendingGet(); if (pe) importTracks(pe); break; }
      case 'importdrop': pendingSet(null); openImport(); break;
      case 'importclose': closeImport(); break;
      case 'importopen': { const id = d.id; closeImport(); go(id ? '#/library/pl/' + id : '#/library'); break; }
      case 'newlistwith': $('#addMenu').hidden = true; newList(true); break;
      case 'dellist': if (confirm('¿Eliminar esta lista? Las canciones guardadas en Mi biblioteca no se borran.')) { store.playlists.remove(d.id); go('#/library'); } break;
      case 'toggleplist': store.playlists.toggle(d.id, S.now); openAddMenu(); openAddMenu(); break;
      case 'download': startDownload(t.closest('.drow')); break;
      case 'playdl': { const row = t.closest('.drow'); play('cat:' + row.dataset.id, 'dl:' + row.dataset.id); break; }
      case 'deldl': { const row = t.closest('.drow'); const dd = store.downloads.find(row.dataset.id); Native.call('deleteDownload', { file: dd && dd.file }).catch(() => {}); store.downloads.remove(row.dataset.id); render(); break; }
    }
  });

  $('#prev').onclick = prev;
  $('#next').onclick = next;
  $('#play').onclick = () => { if (S.now) Player.toggle(); else { const k = lists.get('releases') || lists.get('home') || lists.get('music'); if (k && k.length) play(k[0], lists.has('releases') ? 'releases' : lists.has('home') ? 'home' : 'music'); } };
  $('#heart').onclick = toggleHeart;
  $('#addList').onclick = (e) => { e.stopPropagation(); openAddMenu(); };
  $('#lyricsBtn').onclick = () => { const l = $('#lyrics'); l.hidden = !l.hidden; if (!l.hidden) { if (S.now) loadLyrics(); else $('#lyricsInfo').textContent = 'Reproduce una canción para ver su letra.'; } };
  $('#lyricsClose').onclick = () => { $('#lyrics').hidden = true; };
  $('#lyricsList').onclick = (e) => { const li = e.target.closest('li'); if (!li || !S.lyrics || !S.lyrics.synced) return; Player.seek(S.lyrics.lines[+li.dataset.i].time); };
  if (Native.platform === 'ios') for (const id of ['#videoBtn', '#npVideo', '#dlBtn']) { const b = $(id); if (b) b.style.display = 'none'; }   // iPhone: solo música, sin botón de ver el vídeo; el de descargas, oculto por ahora
  $('#videoBtn').onclick = () => { if (S.now) setVideoMode(videoMode() === 'full' ? 'pip' : 'full'); };
  $('#closeVideo').onclick = () => setVideoMode(S.audioOnly ? 'hidden' : 'pip');
  $('#pipHit').onclick = () => setVideoMode('full');
  $('#pipExpand').onclick = () => setVideoMode('full');
  $('#pipClose').onclick = () => setVideoMode('hidden');
  $('#dlBtn').onclick = () => { go('#/library/downloads'); if (S.now && S.now.src === 'yt') toast('YouTube no permite descargar sus vídeos. En Descargas solo hay contenido libre (Creative Commons).'); };

  const prog = $('#progress');
  prog.addEventListener('input', () => { prog.dataset.drag = '1'; $('#elapsed').textContent = LS.formatTime(+prog.value); prog.style.setProperty('--p', (100 * prog.value / prog.max) + '%'); });
  prog.addEventListener('change', () => { delete prog.dataset.drag; Player.seek(+prog.value); });
  $('#volume').addEventListener('input', (e) => { Player.setVolume(+e.target.value); store.settings.set({ volume: +e.target.value }); });

  // Ajustes: ecualizador y anuncios
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.band !== undefined) {
      const bands = store.settings.get().eqBands.slice();
      bands[+t.dataset.band] = +t.value;
      const preset = LS.eqMatch(bands);
      store.settings.set({ eqBands: bands, eqPreset: preset });
      t.nextElementSibling.textContent = fmtGain(+t.value);
      $('#eqPreset').value = preset;
      applyEq();
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'eqOn') { store.settings.set({ eqEnabled: t.checked }); applyEq(); refreshEqStatus(); }
    if (t.id === 'eqPreset' && LS.EQ_PRESETS[t.value]) { store.settings.set({ eqPreset: t.value, eqBands: LS.EQ_PRESETS[t.value] }); applyEq(); render(); }
    if (t.id === 'liteOn') { store.settings.set({ lite: t.checked }); applyLite(); applyEq(); if (t.checked) reactiveReset(); else reactiveKick(); render(); }
    if (t.id === 'reactiveOn') { store.settings.set({ reactive: t.checked }); if (t.checked) reactiveKick(); }
    if (t.id === 'searchMixOn') { store.settings.set({ searchMix: t.checked }); toast(t.checked ? 'Mix al buscar una canción activado' : 'Mix al buscar una canción desactivado', 2200); }
    if (t.id === 'gaplessOn') { store.settings.set({ gapless: t.checked }); Player.setGapless(t.checked); if (t.checked) preloadNext(); toast(t.checked ? 'Audio sin freno activado' : 'Audio sin freno desactivado', 2200); }
    if (t.id === 'radioOn') { store.settings.set({ radio: t.checked }); toast(t.checked ? 'Radio automática activada' : 'Radio automática desactivada', 2200); }
    if (t.id === 'adOn') { store.settings.set({ adBlock: t.checked }); Native.call('setAdBlock', { enabled: t.checked }).catch(() => {}); }
  });

  let typing;
  $('#q').addEventListener('input', (e) => {
    clearTimeout(typing);
    typing = setTimeout(() => {
      S.query = e.target.value.trim();
      if (S.page === 'settings') go('#/home'); else render();
    }, 600);
  });

  $('#q').addEventListener('focus', () => document.body.classList.add('kb'));
  $('#q').addEventListener('blur', () => document.body.classList.remove('kb'));
  window.addEventListener('hashchange', route);

  // ---------- Versión instalada y aviso de versiones nuevas ----------
  let appVersion = '', updates = null, update = null;
  function paintUpdate(u) {
    update = u;
    $('#update').hidden = !u;
    $('#updateText').textContent = u ? `Hay una versión nueva (${u.version})` : '';
  }
  const checkUpdates = () => { if (updates) updates.check().then(paintUpdate).catch(() => { /* sin aviso */ }); };
  async function startUpdates() {
    try { appVersion = Native.platform === 'web' ? LS.BUILD_VERSION : String(await Native.call('appVersion', {})); } catch (e) { return; }
    paintBanner();
    updates = LS.createUpdateChecker({ storage: safeStorage(), installed: appVersion, platform: Native.platform, fetchJson: LS.fetchReleases, online: () => navigator.onLine !== false });
    if (S.page === 'settings') render();
    paintUpdate(updates.current());
    checkUpdates();
  }
  $('#updateGet').onclick = () => {
    if (!update) return;
    if (Native.platform === 'web') { window.open(update.url, '_blank', 'noopener'); return; }
    Native.call('openUrl', { url: update.url }).catch(() => toast('No se pudo abrir el navegador. Descárgala en github.com/N1x0321/Nsound/releases', 7000));
  };
  $('#updateClose').onclick = () => { if (update) updates.dismiss(update.version); paintUpdate(null); };
  // Las apps móviles pueden pasar días abiertas: se vuelve a mirar al regresar (como mucho una vez al día)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkUpdates(); refreshRemote(); if (Player.gaplessOn()) setTimeout(preloadNext, 1500); } });   // al volver a la app se retoma la precarga

  // ---------- Apps en vivo: aviso, funciones en pausa y versión mínima (site/config.json, se cambia desde /admin) ----------
  const remoteStore = LS.createRemoteConfig({ storage: safeStorage(), fetchText: Native.fetchText, online: () => navigator.onLine !== false });
  let remote = remoteStore.current(), banner = null;
  function feat(name) { return remote.features[name] !== false; }
  function paintBanner() {
    banner = LS.remoteBanner(remote, appVersion, remoteStore.dismissed());
    const el = $('#notice');
    el.hidden = !banner;
    if (!banner) return;
    el.classList.toggle('warn', banner.level === 'warning');
    $('#noticeTitle').textContent = banner.title || '';
    $('#noticeText').textContent = banner.text || '';
    const a = $('#noticeLink');
    a.hidden = !banner.url;
    if (banner.url) { a.href = banner.url; a.textContent = banner.kind === 'outdated' ? 'Descargar' : 'Ver más'; }
    $('#noticeClose').hidden = !banner.closable;
  }
  function applyRemote(cfg) {
    const before = JSON.stringify(remote.features);
    remote = cfg;
    paintBanner();
    if (JSON.stringify(remote.features) !== before) {
      applyEq();
      if (S.page === 'home' || S.page === 'settings' || S.page === 'library') render();
    }
  }
  function refreshRemote() { remoteStore.refresh().then(applyRemote).catch(() => { /* se queda lo último */ }); }
  $('#noticeClose').onclick = () => { if (banner && banner.closable) remoteStore.dismiss(banner.id); paintBanner(); };
  $('#noticeLink').addEventListener('click', (e) => {
    if (Native.platform === 'web' || !banner || !banner.url) return;
    e.preventDefault();
    Native.call('openUrl', { url: banner.url }).catch(() => toast('No se pudo abrir el navegador.', 4000));
  });

  // ---------- Arranque ----------
  Player.init();
  const s0 = store.settings.get();

  // Deslizar hacia abajo cierra «Reproduciendo» (el panel sigue al dedo)
  (function () {
    const np = $('#np'); let y0 = 0, dy = 0, on = false;
    np.addEventListener('touchstart', (e) => { if (np.scrollTop > 0 || e.target.closest('input,button')) return; y0 = e.touches[0].clientY; dy = 0; on = true; }, { passive: true });
    np.addEventListener('touchmove', (e) => {
      if (!on) return;
      dy = e.touches[0].clientY - y0;
      if (dy > 0) { np.style.transition = 'none'; np.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    const end = () => {
      if (!on) return; on = false;
      np.style.transition = ''; np.style.transform = '';
      if (dy > 110) { buzz(); closeNp(); }
    };
    np.addEventListener('touchend', end); np.addEventListener('touchcancel', end);
  })();

  // Pantalla de arranque: se quita en cuanto Inicio está pintado. Antes esperaba al evento «load», que aguarda a todas las
  // imágenes y al reproductor de YouTube: en Android eran unos 3 s con la página ya lista.
  function hideSplash() {
    const sp = $('#splash'); if (!sp || sp.classList.contains('out')) return;
    sp.classList.add('out'); setTimeout(() => sp.remove(), 350);
    try { performance.mark('nsound-splash-out'); } catch (e) { /* sin medición */ }
  }
  setTimeout(hideSplash, 1500);   // por si el primer pintado se retrasa

  // Funciona sin conexión (solo en un navegador; las apps ya llevan la interfaz dentro)
  if (Native.platform === 'web' && 'serviceWorker' in navigator && /^https:|^http:\/\/localhost/.test(location.href)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* sin soporte: no pasa nada */ });
  }
  applyLook(s0.look);
  applyLite();
  $('#volume').value = s0.volume;
  Player.setVolume(s0.volume);
  applyEq();
  Player.setGapless(s0.gapless);
  resumeRestore();
  Native.call('setAdBlock', { enabled: s0.adBlock }).catch(() => {});
  loadCatalog();
  route();
  requestAnimationFrame(() => requestAnimationFrame(hideSplash));   // tras el primer pintado de la página
  startUpdates();
  if (store.firstRun && !s0.tour) setTimeout(openTour, 2200);   // solo la primera vez de verdad, no a quien ya usaba la app
  paintBanner();
  refreshRemote();
})();
