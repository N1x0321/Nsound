/* Comprobación de fuentes: ¿siguen respondiendo, y con el formato que espera la app, YouTube, la radio, las letras y las fichas?
   Se ejecuta en el propio dispositivo (con su conexión), solo lee y no guarda nada. Además lleva la cuenta de canciones sin letra.
   No toca el audio: repite las mismas consultas que ya hace la app. */
var LS = globalThis.LS = globalThis.LS || {};
(function (LS) {
  'use strict';

  const SEED = 'dQw4w9WgXcQ';   // canción conocida para probar la radio

  const count = (s, re) => (String(s || '').match(re) || []).length;

  /**
   * Lista de comprobaciones. `io` = { fetchText(url), postJson(url, body) } (los mismos de LS.Native).
   * Cada una devuelve { ok, info }: info es una frase corta para enseñar tal cual.
   */
  LS.sourceChecks = function (io) {
    return [
      { id: 'yt', name: 'Búsqueda de YouTube', run: async () => {
        const html = await io.fetchText(LS.searchUrl('bad bunny', { videosOnly: true }));
        const n = LS.parseYouTube(html).length;
        return n > 0 ? { ok: true, info: `${n} vídeos` } : { ok: false, info: LS.diagnoseYouTube(html) };
      } },
      { id: 'ytm', name: 'Búsqueda de canciones (YouTube Music)', run: async () => {
        const txt = await io.postJson(LS.MUSIC_SEARCH_URL, LS.musicSearchBody('rosalia'));
        const n = count(txt, /"musicResponsiveListItemRenderer"/g);
        return n > 0 ? { ok: true, info: `${n} canciones` } : { ok: false, info: 'sin canciones: YouTube Music cambió su respuesta o bloquea esta conexión' };
      } },
      { id: 'radio', name: 'Radio automática', run: async () => {
        let json; try { json = JSON.parse(await io.postJson(LS.MUSIC_NEXT_URL, LS.radioBody(SEED))); } catch (e) { return { ok: false, info: 'respuesta ilegible' }; }
        const n = LS.parseYtmRadio(json, SEED).length;
        return n >= 5 ? { ok: true, info: `${n} canciones` } : { ok: false, info: `solo ${n} canciones: la radio cambió de formato` };
      } },
      { id: 'lyrics', name: 'Letras (LRCLIB)', run: async () => {
        const found = LS.pickLyrics(await io.fetchText('https://lrclib.net/api/search?q=' + encodeURIComponent('queen bohemian rhapsody')), 355);
        return found ? { ok: true, info: found.synced ? 'con letra sincronizada' : 'solo texto' } : { ok: false, info: 'no devolvió letra para una canción conocida' };
      } },
      { id: 'mb', name: 'Fichas de artista (MusicBrainz)', run: async () => {
        let json; try { json = JSON.parse(await io.fetchText(LS.artistSearchUrl('Rosalía'))); } catch (e) { return { ok: false, info: 'respuesta ilegible' }; }
        return LS.pickArtist(json, 'Rosalía') ? { ok: true, info: 'ficha encontrada' } : { ok: false, info: 'no encontró una ficha clara' };
      } },
    ];
  };

  /** Ejecuta las comprobaciones una a una (para no saturar) y avisa de cada resultado. onEach({ id, name, ok, info, ms }). */
  LS.runSourceChecks = async function (io, onEach, now) {
    const clock = now || (() => Date.now());
    const out = [];
    for (const c of LS.sourceChecks(io)) {
      const t0 = clock();
      let r;
      try { r = await c.run(); } catch (e) { r = { ok: false, info: e && e.message ? e.message : 'sin respuesta' }; }
      const row = { id: c.id, name: c.name, ok: !!r.ok, info: String(r.info || ''), ms: Math.max(0, clock() - t0) };
      out.push(row);
      if (onEach) onEach(row);
    }
    return out;
  };

  // ---------- Canciones sin letra ----------
  const NOLYRICS_MAX = 100;

  /** Añade (o sube al principio) una canción sin letra. Devuelve una lista nueva, sin repetidas y con un máximo. */
  LS.addMissingLyric = function (list, entry) {
    const key = String(entry && entry.key || '');
    const base = Array.isArray(list) ? list : [];
    if (!key) return base;
    const rest = base.filter((e) => e && e.key !== key);
    return [{ key, artist: String(entry.artist || '').slice(0, 120), title: String(entry.title || '').slice(0, 160) }, ...rest].slice(0, NOLYRICS_MAX);
  };

  /** Si después aparece la letra, se quita de la lista. */
  LS.removeMissingLyric = (list, key) => (Array.isArray(list) ? list : []).filter((e) => e && e.key !== key);

  /** Lista guardada con forma inesperada → lista válida. */
  LS.normalizeMissingLyrics = (list) => (Array.isArray(list) ? list : [])
    .filter((e) => e && typeof e.key === 'string' && e.key).slice(0, NOLYRICS_MAX)
    .map((e) => ({ key: e.key, artist: String(e.artist || '').slice(0, 120), title: String(e.title || '').slice(0, 160) }));
})(LS);
if (typeof module !== 'undefined' && module.exports) module.exports = LS;
