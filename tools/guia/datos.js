/* Canciones inventadas para fotografiar la app sin red. Se intercala antes de 04-app.js (ver pantallas.mjs). */
(function () {
  const T = ['Marea Alta', 'Cobre y Neón', 'Domingo en Mute', 'Última Parada', 'Luces de Garaje', 'Planta Trece', 'Sal y Asfalto', 'Radio Azotea'];
  const A = ['Los Faroles', 'Ana Vela', 'Mar Adentro', 'Radio Ámbar', 'Norte 21', 'Clara Ruiz', 'Dúo Bahía', 'Los Faroles'];
  const U = [213, 187, 241, 198, 224, 176, 205, 232], id = (i) => 'guiaNsnd' + String(i).padStart(3, '0'), art = (i) => `https://guia.googleusercontent.com/c${i}=w544-h544`;
  const mk = (i) => ({ id: id(i), title: T[i % 8], channel: A[i % 8], album: '', duration: U[i % 8], art: art(i % 8) });
  const songs = (o, n = 15) => Array.from({ length: n }, (_, i) => mk((i + o) % 8 + 8 * (i / 8 | 0))), azar = (j) => { let h = 0; for (const c of String(j)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 8; };
  LS.Native.postJson = async (u, b) => JSON.stringify({ b: String(b) });
  LS.Native.fetchText = async (u) => (/config\.json/.test(u) ? '{}' : /catalog/.test(u) ? '{"items":[]}' : 'Y');
  LS.parseYtMusic = LS.parseYtmRadio = (j) => songs(azar(j)); LS.parseYtmTracks = () => songs(0);
  LS.parseYtmChartLists = () => [{ id: 'VLguia000001', title: 'Los 100 más populares' }]; LS.pickHitsList = (l) => l[0];
  LS.genreSource = () => ({ category: 'x', prefer: [] }); LS.parseYtmMoodCategories = () => [{ name: 'x', params: 'p' }]; LS.findCategory = (c) => c[0]; LS.pickGenrePlaylist = (l) => ({ id: l[0].id, title: 'lo más nuevo' });
  LS.parseYtmChartArtists = () => A.slice(0, 7).map((name, i) => ({ id: 'UC' + i, name, art: art(i).replace('/c', '/a') }));
  LS.parseYouTube = () => [0, 1, 2, 3, 4].map((i, k) => ({ id: id(i), title: T[i], channel: A[i], duration: U[i], published: `hace ${k + 2} días` }));
  LS.isSong = () => true; LS.guessTrack = (t, s) => ({ artist: s, title: t }); LS.eqUnavailable = () => false;
  window.YT = { Player: function (el, o) { this.getCurrentTime = () => 41; this.getDuration = () => U[0]; for (const f of ['setVolume', 'setPlaybackQuality', 'seekTo', 'cueVideoById', 'destroy', 'stopVideo']) this[f] = () => {}; this.loadVideoById = this.playVideo = () => setTimeout(() => o.events.onStateChange({ data: 1 }), 10); this.pauseVideo = () => o.events.onStateChange({ data: 2 }); setTimeout(() => o.events.onReady(), 5); } };
  const item = (i) => { const m = mk(i); return { src: 'yt', id: m.id, title: m.title, artist: m.channel, sub: m.channel, duration: m.duration, thumb: m.art, kind: 'track' }; };
  const orden = [0, 1, 0, 2, 3, 0, 4, 1, 5, 0, 6, 2, 7, 3, 1, 0, 4], ahora = Date.now(), h = []; for (let k = 0; k < 96; k++) { const i = orden[(k * 5) % orden.length]; h.push({ item: item(i), artist: A[i], at: ahora - k * 6e6 }); } for (let k = 0; k < 70; k++) h.push({ item: item(k % 8), artist: A[k % 8], at: ahora - 8 * 864e5 - k * 6e6 });
  localStorage.setItem('ls.history', JSON.stringify(h)); localStorage.setItem('ls.library', JSON.stringify([0, 1, 2, 3, 4, 5].map(item))); localStorage.setItem('ls.settings', JSON.stringify({ tour: true, look: 'nsound', eqRev: 2, reactive: true }));
})();
