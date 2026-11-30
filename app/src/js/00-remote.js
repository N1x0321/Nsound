/* «Apps en vivo»: un config.json público (site/config.json) que el creador cambia desde el panel /admin y que todas las apps
   leen al abrirse. Sirve para dar un aviso, apagar una función que falle sin sacar versión nueva y pedir una versión mínima.
   Es una simple descarga de un fichero estático: no lleva ningún dato del usuario. Mismas reglas que
   windows/LibreStream.Core/Services/Updates/RemoteConfig.cs. Requiere 00-update.js (parseVersion y compareVersions). */
var LS = globalThis.LS = globalThis.LS || {};
(function (LS) {
  'use strict';

  LS.REMOTE_URL = 'https://n1x0321.github.io/Nsound/config.json';
  /** Funciones que se pueden apagar a distancia. Si el fichero no dice nada de una, sigue encendida. */
  LS.REMOTE_FEATURES = ['mixes', 'radio', 'downloads', 'eq'];
  const KEY = 'ls.remote';
  const EVERY = 15 * 60 * 1000;      // como mucho una descarga cada 15 minutos
  const RELEASES = 'https://github.com/N1x0321/Nsound/releases/latest';

  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const httpsUrl = (v) => { const s = text(v, 500); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : ''; };

  /** Deja el fichero en una forma segura: lo que no se entiende se ignora, nunca rompe la app. */
  LS.parseRemoteConfig = function (raw) {
    const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const features = {};
    for (const f of LS.REMOTE_FEATURES) features[f] = !(o.features && o.features[f] === false);
    let notice = null;
    const n = o.notice;
    if (n && typeof n === 'object' && n.active !== false) {
      const title = text(n.title, 80), body = text(n.text, 280);
      const id = text(n.id, 60) || (title + '|' + body);
      if (title || body) notice = { id, title, text: body, url: httpsUrl(n.url), level: n.level === 'warning' ? 'warning' : 'info' };
    }
    const min = LS.parseVersion(o.minVersion);
    return { features, notice, minVersion: min && !min.dev ? min.text : null };
  };

  /**
   * Qué franja enseñar arriba: primero «actualiza» si la versión instalada es más vieja que la mínima (no se puede
   * descartar, pero la app sigue funcionando), si no, el aviso del creador mientras no se haya cerrado.
   */
  LS.remoteBanner = function (cfg, installed, dismissedId) {
    const have = LS.parseVersion(installed), min = LS.parseVersion(cfg && cfg.minVersion);
    if (have && !have.dev && min && LS.compareVersions(have, min) < 0)
      return { kind: 'outdated', id: 'min:' + min.text, title: 'Actualiza Nsound', text: `Esta versión ya no funciona bien. Instala la ${min.text} o una más nueva.`, url: RELEASES, level: 'warning', closable: false };
    const n = cfg && cfg.notice;
    if (n && n.id !== dismissedId) return Object.assign({ kind: 'notice', closable: true }, n);
    return null;
  };

  /** opts: storage, fetchText(url), now(), online(). La última configuración buena se guarda para usarla sin conexión. */
  LS.createRemoteConfig = function (opts) {
    const storage = opts.storage, now = opts.now || (() => Date.now()), online = opts.online || (() => true);
    let state = {};
    try { const s = JSON.parse(storage.getItem(KEY) || '{}'); if (s && typeof s === 'object') state = s; } catch (e) { /* roto: de cero */ }
    const save = () => { try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* sin espacio */ } };
    let busy = null;
    const current = () => LS.parseRemoteConfig(state.config);
    return {
      current,
      dismissed: () => state.dismissed || null,
      dismiss(id) { state.dismissed = id; save(); },
      async refresh(force) {
        const since = now() - state.lastCheck;
        if (!busy && online() && (force || !(since >= 0 && since < EVERY))) {
          busy = (async () => {
            state.lastCheck = now(); save();
            try {
              const cfg = JSON.parse(await opts.fetchText(LS.REMOTE_URL + '?t=' + Math.floor(now() / 60000)));
              if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) { state.config = cfg; save(); }
            } catch (e) { /* sin conexión o fichero roto: se queda la última buena */ }
          })().finally(() => { busy = null; });
        }
        await busy;
        return current();
      },
    };
  };
})(LS);
if (typeof module !== 'undefined' && module.exports) module.exports = LS;
