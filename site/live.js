/* Web en vivo: la web pública, el HQ 3D y la guía 3D leen config.json (lo cambia el creador desde el panel privado) para
   mostrar un aviso, poner las descargas en pausa, ocultar secciones o cerrar por mantenimiento. Solo lee un fichero
   estático de este mismo sitio; no envía nada. Si no se puede leer, la página se queda tal cual.
   Uso: <script src="live.js" data-page="home|hq|guia" defer></script> */
(function () {
  'use strict';
  var me = document.currentScript;
  var page = (me && me.getAttribute('data-page')) || 'home';
  var base = me ? me.src : location.href;
  var KEY = 'nsound.web.notice';
  var SECTIONS = ['proyectos', 'hq', 'guia', 'novedades'];

  function text(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }
  function httpsUrl(v) { var s = text(v, 500); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : ''; }
  function notice(n) {
    if (!n || typeof n !== 'object' || n.active !== true) return null;
    var t = text(n.title, 80), b = text(n.text, 280);
    if (!t && !b) return null;
    return { id: text(n.id, 60) || t + '|' + b, title: t, text: b, url: httpsUrl(n.url), warn: n.level === 'warning' };
  }
  function parse(raw) {
    var o = raw && typeof raw === 'object' ? raw : {};
    var w = o.web && typeof o.web === 'object' ? o.web : {};
    var s = w.sections && typeof w.sections === 'object' ? w.sections : {};
    var sections = {};
    SECTIONS.forEach(function (k) { sections[k] = s[k] !== false; });
    var m = w.maintenance && typeof w.maintenance === 'object' ? w.maintenance : {};
    return {
      notice: w.useAppNotice !== false ? notice(o.notice) : notice(w.notice),
      downloadsPaused: w.downloadsPaused === true,
      pausedText: text(w.pausedText, 200),
      sections: sections,
      maintenance: m.active === true ? (text(m.text, 280) || 'Estamos haciendo unos cambios. Volvemos enseguida.') : null,
    };
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }

  var css = '.nlive-bar{position:relative;z-index:60;display:flex;align-items:center;gap:10px;margin:10px auto;width:min(1120px,calc(100% - 32px));padding:8px 8px 8px 16px;border-radius:14px;' +
    'background:rgba(20,22,30,.92);color:#f4f4f8;border:1px solid rgba(255,255,255,.14);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 10px 30px -12px rgba(0,0,0,.5)}' +
    '.nlive-bar.warn{border-color:#ff4d62}.nlive-bar span{flex:1;min-width:0;overflow-wrap:anywhere}.nlive-bar a{color:#ff6b7d;font-weight:700;margin-left:6px}' +
    '.nlive-bar button{flex:none;width:40px;height:40px;border:0;border-radius:50%;background:transparent;color:inherit;font-size:18px;cursor:pointer}.nlive-bar button:hover{background:rgba(255,255,255,.08)}' +
    '.nlive-fixed{position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));margin:0}' +
    '.nlive-full{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:24px;background:#0b0c10;color:#f4f4f8;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center}' +
    '.nlive-full div{max-width:460px}.nlive-full img{width:72px;height:72px;border-radius:18px;margin:0 auto 18px;display:block}.nlive-full h1{font-size:1.6rem;margin:0 0 8px}.nlive-full p{color:#a2a7b8;margin:0 0 20px}' +
    '.nlive-full a{display:inline-flex;align-items:center;min-height:44px;padding:10px 22px;border-radius:999px;background:#ff4d62;color:#fff;font-weight:700;text-decoration:none}' +
    '.nlive-paused{padding:20px;border-radius:20px;border:1px solid rgba(255,77,98,.5);background:rgba(255,77,98,.08)}.nlive-paused h3{margin:0 0 4px}.nlive-paused p{margin:0;opacity:.85}';

  function style() { if (document.getElementById('nlive-css')) return; var s = document.createElement('style'); s.id = 'nlive-css'; s.textContent = css; document.head.appendChild(s); }

  function full(title, body, link) {
    style();
    var logo = new URL(page === 'home' ? 'logo.png' : '../logo.png', base).href;
    var d = document.createElement('div');
    d.className = 'nlive-full'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'nlive-h');
    d.innerHTML = '<div><img alt="" src="' + esc(logo) + '"><h1 id="nlive-h">' + esc(title) + '</h1><p>' + esc(body) + '</p>' + (link ? '<a href="' + esc(link[1]) + '">' + esc(link[0]) + '</a>' : '') + '</div>';
    document.body.appendChild(d);
    document.documentElement.style.overflow = 'hidden';
  }

  function bar(n) {
    if (!n || get(KEY) === n.id) return;
    style();
    var d = document.createElement('div');
    d.className = 'nlive-bar' + (n.warn ? ' warn' : '') + (page === 'home' ? '' : ' nlive-fixed');
    d.setAttribute('role', 'status');
    d.innerHTML = '<span>' + (n.title ? '<b>' + esc(n.title) + '</b> ' : '') + esc(n.text) + (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">Ver más</a>' : '') + '</span>' +
      '<button type="button" aria-label="Cerrar este aviso" title="Cerrar este aviso">✕</button>';
    d.querySelector('button').onclick = function () { set(KEY, n.id); d.remove(); };
    var header = document.querySelector('header.top');
    if (page === 'home' && header) header.insertAdjacentElement('afterend', d); else document.body.appendChild(d);
  }

  function hide(el) { if (el) el.hidden = true; }

  function home(c) {
    if (c.downloadsPaused) {
      var dls = document.getElementById('dls');
      if (dls) {
        var p = document.createElement('div');
        p.className = 'nlive-paused';
        p.innerHTML = '<h3>Descargas en pausa</h3><p>' + esc(c.pausedText || 'Estamos arreglando la versión. Vuelve en un rato.') + '</p>';
        dls.hidden = true;
        dls.insertAdjacentElement('beforebegin', p);
      }
    }
    if (!c.sections.proyectos) hide(document.getElementById('proyectos'));
    if (!c.sections.hq) document.querySelectorAll('a[href="hq/"]').forEach(function (a) { hide(a.classList.contains('card') ? a : null); });
    if (!c.sections.guia) document.querySelectorAll('a[href="guia/"]').forEach(function (a) { hide(a.classList.contains('card') ? a : null); });
    if (!c.sections.novedades) {
      var tl = document.querySelector('.timeline');
      if (tl) { hide(tl); var h = tl.previousElementSibling; if (h && /^h2$/i.test(h.tagName)) hide(h); }
    }
  }

  function apply(c) {
    if (c.maintenance) { full('Volvemos enseguida', c.maintenance, null); return; }
    if ((page === 'hq' && !c.sections.hq) || (page === 'guia' && !c.sections.guia)) {
      full(page === 'hq' ? 'El HQ está cerrado un momento' : 'La guía está cerrada un momento', 'Vuelve en un rato. Mientras tanto, tienes todo lo demás en la web.', ['Ir a la web', new URL('../', base).href]);
      return;
    }
    bar(c.notice);
    if (page === 'home') home(c);
  }

  var url = new URL('config.json', base);
  url.searchParams.set('t', String(Math.floor(Date.now() / 60000)));
  fetch(url.href, { cache: 'no-store', credentials: 'omit' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (raw) {
      var c = parse(raw);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { apply(c); }); else apply(c);
    })
    .catch(function () { /* sin config: la web se queda tal cual */ });
})();
