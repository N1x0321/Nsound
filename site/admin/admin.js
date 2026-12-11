'use strict';
const REPO = 'N1x0321/Nsound';
const API = 'https://api.github.com';
const KEY = 'nsound.admin.token';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* El token vive solo en sessionStorage (esta pestaña, se borra al cerrarla): otra web del mismo dominio no puede leerlo. */
try { localStorage.removeItem(KEY); } catch {}
const store = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(t) { try { sessionStorage.setItem(KEY, t); } catch {} },
  clear() { try { sessionStorage.removeItem(KEY); } catch {} },
};
let token = null;
const cache = {};

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 3000);
}

class ApiError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
async function gh(path, method = 'GET', body) {
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  if (!r.ok) {
    let m = ''; try { m = (await r.json()).message || ''; } catch {}
    throw new ApiError(r.status, m);
  }
  return r.json();
}
const once = (k, f) => cache[k] ??= f().catch(e => { delete cache[k]; throw e; });

/* Fechas */
const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
function ago(iso) {
  const s = (new Date(iso) - Date.now()) / 1000;
  for (const [u, n] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]])
    if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), u);
  return 'ahora';
}
const dayFmt = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dateFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
const num = n => new Intl.NumberFormat('es').format(n);
const firstLine = s => String(s || '').split('\n')[0];
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[._«»-]+/g, ' ');

/* Acceso */
async function login(t, keep) {
  token = t;
  const repo = await gh('/repos/' + REPO);
  if (!repo.permissions?.push) throw new ApiError(403, 'sin permiso');
  const me = await gh('/user').catch(() => null);
  store.set(t, keep);
  return me;
}
function showApp(me) {
  $('#v-login').hidden = true; $('#tabs').hidden = false; $('#me').hidden = false;
  if (me?.avatar_url) { $('#avatar').src = me.avatar_url; $('#avatar').alt = me.login; } else $('#avatar').hidden = true;
  if (me?.login) $('#hello').textContent = 'Hola, ' + (me.name || me.login) + '. Estado del proyecto ahora mismo.';
  go(location.hash.slice(1) || 'resumen');
}
function showLogin(msg) {
  token = null;
  for (const id of ['resumen', 'historial', 'versiones', 'capturas', 'apps', 'web']) $('#v-' + id).hidden = true;
  $('#tabs').hidden = true; $('#me').hidden = true; $('#v-login').hidden = false;
  $('#lerr').textContent = msg || '';
}
function loginError(e) {
  if (e instanceof ApiError && e.status === 401) return 'GitHub no acepta ese token. Revisa que esté copiado entero y que no haya caducado.';
  if (e instanceof ApiError && (e.status === 403 || e.status === 404)) return 'Ese token no tiene acceso de escritura a N1x0321/Nsound.';
  return 'No se pudo conectar con GitHub. Prueba de nuevo.';
}
$('#loginf').addEventListener('submit', async ev => {
  ev.preventDefault();
  const t = $('#tok').value.trim();
  if (!t) { $('#lerr').textContent = 'Pega el token para entrar.'; return; }
  $('#lbtn').disabled = true; $('#lerr').textContent = '';
  try { const me = await login(t); $('#tok').value = ''; showApp(me); }
  catch (e) { token = null; $('#lerr').textContent = loginError(e); }
  finally { $('#lbtn').disabled = false; }
});
$('#out').addEventListener('click', () => { store.clear(); for (const k in cache) delete cache[k]; showLogin(); history.replaceState(null, '', location.pathname); });

/* Capturas: los datos viven en un repositorio privado y se leen con el token */
const PRIV = 'N1x0321/Nsound-privado';
async function privRaw(path) {
  const r = await fetch(API + '/repos/' + PRIV + '/contents/' + path, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' }, cache: 'no-store' });
  if (!r.ok) throw new ApiError(r.status, '');
  return r;
}
async function loadCapturas() {
  const box = $('#capBox');
  if (box.dataset.done) return;
  let rows;
  try { rows = await (await privRaw('historial.json')).json(); }
  catch (e) {
    if (e instanceof ApiError && e.status === 404) { box.textContent = 'Tu token no llega a N1x0321/Nsound-privado. Añade ese repositorio al token con permiso de lectura de «Contents».'; return; }
    throw e;
  }
  box.textContent = '';
  const li = (ul, items) => { for (const t of items) { const l = document.createElement('li'); l.textContent = t; ul.append(l); } };
  for (const v of rows) {
    const c = document.createElement('div'); c.className = 'card cv';
    const h = document.createElement('div'); h.className = 'h';
    const t = document.createElement('h2'); t.textContent = v.name;
    const d = document.createElement('span'); d.className = 'd'; d.textContent = v.date || '';
    h.append(t, d); c.append(h);
    if (v.imgs.length) {
      const sh = document.createElement('div'); sh.className = 'shots';
      for (const im of v.imgs) {
        const f = document.createElement('figure'); if (im.wide) f.className = 'wide';
        const i = document.createElement('img'); i.alt = im.cap; i.loading = 'lazy';
        privRaw('img/' + im.f).then(r => r.blob()).then(b => { i.src = URL.createObjectURL(b); }).catch(() => { i.alt = 'No se pudo cargar la imagen'; });
        const fc = document.createElement('figcaption'); fc.textContent = im.cap;
        f.append(i, fc); sh.append(f);
      }
      c.append(sh);
    }
    const a = document.createElement('h3'); a.textContent = 'App'; const ua = document.createElement('ul'); li(ua, v.app.length ? v.app : ['Cambios menores y arreglos.']); c.append(a, ua);
    if (v.web.length) { const w = document.createElement('h3'); w.textContent = 'Web'; const uw = document.createElement('ul'); li(uw, v.web); c.append(w, uw); }
    box.append(c);
  }
  box.dataset.done = '1';
}

/* Navegación */
const VIEWS = { resumen: loadResumen, historial: loadHistorial, versiones: loadVersiones, capturas: loadCapturas, apps: loadVivo, web: loadVivo };
function go(v) {
  if (v === 'vivo') v = 'apps';   // enlaces guardados de antes
  if (!VIEWS[v]) v = 'resumen';
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-selected', String(b.dataset.v === v));
  for (const k in VIEWS) $('#v-' + k).hidden = k !== v;
  if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
  VIEWS[v]().catch(fail);
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) go(b.dataset.v); });
function fail(e) {
  if (e instanceof ApiError && e.status === 401) { store.clear(); showLogin('La sesión ha caducado. Vuelve a pegar el token.'); return; }
  toast(e instanceof ApiError && e.status === 403 ? 'GitHub ha limitado las consultas; espera un poco.' : 'No se pudo cargar. Prueba de nuevo.');
}

/* Datos */
const releases = () => once('rel', () => gh(`/repos/${REPO}/releases?per_page=100`));
const pulls = () => once('pr', () => gh(`/repos/${REPO}/pulls?state=all&per_page=100&sort=updated&direction=desc`));
const runs = () => once('runs', () => gh(`/repos/${REPO}/actions/runs?per_page=40`));
const commitPages = [];
const commitsPage = p => once('c' + p, () => gh(`/repos/${REPO}/commits?per_page=100&page=${p}`));
const totalDownloads = r => r.assets.reduce((n, a) => n + (a.name.endsWith('.sha256') ? 0 : a.download_count), 0);
const files = r => r.assets.filter(a => !a.name.endsWith('.sha256'));

async function loadResumen() {
  const [rel, run, pr, c] = await Promise.allSettled([releases(), runs(), pulls(), commitsPage(1)]);
  if (rel.status === 'fulfilled') {
    const r = rel.value.find(x => !x.draft);
    $('#s-rel').innerHTML = r ? `<div class="big"><a href="${esc(r.html_url)}" target="_blank" rel="noopener" style="color:inherit">${esc(r.tag_name)}</a></div>
      <div class="mut">${esc(ago(r.published_at))} · ${files(r).length} archivos · ${num(totalDownloads(r))} descargas</div>` : '<p class="mut">Todavía no hay ninguna versión publicada.</p>';
  } else $('#s-rel').innerHTML = '<p class="mut">No se pudo cargar.</p>';
  if (run.status === 'fulfilled') {
    const seen = new Map();
    for (const w of run.value.workflow_runs) if (!seen.has(w.name)) seen.set(w.name, w);
    $('#s-runs').innerHTML = [...seen.values()].slice(0, 6).map(w => {
      const st = w.status !== 'completed' ? ['run', 'en curso'] : w.conclusion === 'success' ? ['ok', 'bien'] : ['bad', w.conclusion === 'cancelled' ? 'cancelada' : 'falló'];
      return `<li><span class="dot ${st[0]}"></span><span class="t"><a href="${esc(w.html_url)}" target="_blank" rel="noopener" style="color:inherit">${esc(w.name)}</a> <span class="mut">· ${st[1]}</span></span><span class="r">${esc(ago(w.created_at))}</span></li>`;
    }).join('') || '<li class="mut">Sin compilaciones recientes.</li>';
  } else $('#s-runs').innerHTML = '<li class="mut">Hace falta el permiso «Actions» en el token.</li>';
  if (c.status === 'fulfilled' && c.value[0]) {
    const x = c.value[0];
    $('#s-commit').innerHTML = `<a href="${esc(x.html_url)}" target="_blank" rel="noopener" style="color:inherit;font-weight:600">${esc(firstLine(x.commit.message))}</a>
      <div class="mut">${esc(x.sha.slice(0, 7))} · ${esc(x.commit.author?.name)} · ${esc(ago(x.commit.author?.date))}</div>`;
  } else $('#s-commit').innerHTML = '<p class="mut">No se pudo cargar.</p>';
  if (pr.status === 'fulfilled') {
    const open = pr.value.filter(p => p.state === 'open');
    $('#s-prs').innerHTML = open.map(p => `<li><span class="t"><a href="${esc(p.html_url)}" target="_blank" rel="noopener" style="color:inherit">${esc(p.title)}</a></span><span class="r">#${p.number}</span></li>`).join('')
      || '<li class="mut">Ninguno: todo está en main.</li>';
  } else $('#s-prs').innerHTML = '<li class="mut">Hace falta el permiso «Pull requests» en el token.</li>';
}

/* Historial */
let filter = 'all', query = '', page = 0, noMore = false;
async function loadHistorial() {
  if (page === 0) await moreCommits();
  else renderFeed();
}
async function moreCommits() {
  const b = $('#moreb'); b.disabled = true;
  try {
    const next = await commitsPage(page + 1);
    page++;
    const have = new Set(commitPages.map(c => c.sha));
    commitPages.push(...next.filter(c => !have.has(c.sha)));
    noMore = next.length < 100;
  } finally { b.disabled = false; }
  renderFeed();
}
$('#moreb').addEventListener('click', () => moreCommits().catch(fail));
async function events() {
  const [rel, pr] = await Promise.all([releases().catch(() => []), pulls().catch(() => [])]);
  const ev = [];
  for (const c of commitPages) {
    if (c.parents?.length > 1) continue; // los «Merge pull request» ya salen como PR
    ev.push({ k: 'commit', at: c.commit.author?.date, title: firstLine(c.commit.message), url: c.html_url, meta: c.sha.slice(0, 7) + ' · ' + (c.commit.author?.name || '') });
  }
  for (const p of pr) {
    if (p.state === 'open') ev.push({ k: 'pr', at: p.created_at, title: p.title, url: p.html_url, meta: '#' + p.number + ' · abierto' });
    else if (p.merged_at) ev.push({ k: 'pr', at: p.merged_at, title: p.title, url: p.html_url, meta: '#' + p.number + ' · fusionado' });
  }
  for (const r of rel) if (!r.draft) ev.push({ k: 'release', at: r.published_at, title: r.name || r.tag_name, url: r.html_url, meta: r.tag_name + ' · ' + files(r).length + ' archivos · ' + num(totalDownloads(r)) + ' descargas' });
  // con el historial a medias, no mostrar PRs y versiones más antiguos que el último cambio cargado
  const oldest = !noMore && commitPages.length ? commitPages[commitPages.length - 1].commit.author?.date : null;
  return ev.filter(e => e.at && (!oldest || e.at >= oldest)).sort((a, b) => b.at.localeCompare(a.at));
}
const KIND = { commit: 'Cambio', pr: 'PR', release: 'Versión' };
async function renderFeed() {
  const q = norm(query).trim();
  const list = (await events()).filter(e => (filter === 'all' || e.k === filter) && (!q || norm(e.title + ' ' + e.meta).includes(q)));
  let html = '', day = '';
  for (const e of list) {
    const d = dayFmt.format(new Date(e.at));
    if (d !== day) { day = d; html += `<h3 class="day">${esc(d)}</h3>`; }
    html += `<div class="ev"><span class="k${e.k === 'release' ? ' rel' : ''}">${KIND[e.k]}</span><div class="b"><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a><div class="m">${esc(e.meta)} · ${esc(new Date(e.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }))}</div></div></div>`;
  }
  $('#feed').innerHTML = html || `<p class="mut">${q ? 'Nada coincide con «' + esc(query) + '» en lo cargado.' : 'No hay nada de este tipo en lo cargado.'}</p>`;
  $('#moreb').hidden = noMore;
}
document.querySelector('.chips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  filter = b.dataset.f;
  for (const c of document.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === b));
  renderFeed();
});
let qh;
$('#q').addEventListener('input', e => { clearTimeout(qh); qh = setTimeout(() => { query = e.target.value.trim(); renderFeed(); }, 180); });

/* Versiones */
function platform(name) {
  if (/android\.apk$/.test(name)) return 'Android';
  if (/\.ipa$/.test(name)) return 'iPhone';
  if (/macos/.test(name)) return 'Mac';
  if (/windows/.test(name)) return 'Windows';
  return 'Otros';
}
async function loadVersiones() {
  const rel = (await releases()).filter(r => !r.draft);
  $('#rels').innerHTML = rel.map(r => {
    const byP = {};
    for (const a of files(r)) (byP[platform(a.name)] ??= []).push(a);
    const rows = Object.entries(byP).map(([p, as]) => {
      const n = as.reduce((s, a) => s + a.download_count, 0);
      return `<tr><td>${esc(p)}</td><td class="mut">${as.length === 1 ? esc(as[0].name.replace(/^Nsound-[^-]+-[^-]+-/, '')) : as.length + ' archivos'}</td><td class="n">${num(n)}</td></tr>`;
    }).join('');
    return `<div class="card rel"><div class="h"><a href="${esc(r.html_url)}" target="_blank" rel="noopener">${esc(r.name || r.tag_name)}</a>
      ${r.prerelease ? '<span class="tag">beta</span>' : ''}<span class="mut">${esc(dateFmt.format(new Date(r.published_at)))} · ${num(totalDownloads(r))} descargas</span></div>
      <div class="tbl"><table><thead><tr><th>Plataforma</th><th>Archivo</th><th class="n">Descargas</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="mut">Sin archivos.</td></tr>'}</tbody></table></div></div>`;
  }).join('') || '<p class="mut">Todavía no hay ninguna versión publicada.</p>';
}

/* Apps en vivo: edita site/config.json en main. Las apps lo leen al abrirse y cada 15 min (app/src/js/00-remote.js). */
const CONFIG_PATH = 'site/config.json';
const FEATURES = [
  ['mixes', 'Hecho para ti', 'Las radios de Inicio.'],
  ['radio', 'Radio automática', 'Seguir con canciones parecidas al acabar la cola.'],
  ['downloads', 'Descargas', 'Descargar el contenido libre del catálogo (Android, iPhone, Mac y demo; Windows solo añade tus archivos y no se ve afectado).'],
  ['eq', 'Ecualizador', 'Si se apaga, el sonido va directo.'],
];
const SECTIONS = [
  ['proyectos', 'Proyectos', 'El bloque con la guía, el HQ y la demo.'],
  ['hq', 'HQ 3D', 'Si se apaga, su tarjeta desaparece y la página dice que está cerrado.'],
  ['guia', 'Guía 3D', 'Igual que el HQ.'],
  ['novedades', 'Novedades', 'La lista de cambios de Inicio.'],
];
const NOTICE0 = { active: false, id: '', title: '', text: '', url: '', level: 'info' };
const DEFAULT_CFG = {
  notice: { ...NOTICE0 }, features: { mixes: true, radio: true, downloads: true, eq: true }, minVersion: '',
  web: { useAppNotice: true, notice: { ...NOTICE0 }, downloadsPaused: false, pausedText: '', sections: { proyectos: true, hq: true, guia: true, novedades: true }, maintenance: { active: false, text: '' } },
};
let vivo = null;   // { sha, cfg: lo publicado, draft: lo que se edita, tags }
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const b64enc = s => { let b = ''; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b); };
const clone = o => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const urlOk = u => !u || /^https:\/\/[^\s"'<>]+$/.test(u);
const withoutId = c => ({ ...c, notice: { ...c.notice, id: '' }, web: { ...c.web, notice: { ...c.web.notice, id: '' } } });
const obj = v => (v && typeof v === 'object' ? v : {});
function normNotice(v) {
  const n = obj(v);
  return { active: n.active === true, id: String(n.id || ''), title: String(n.title || ''), text: String(n.text || ''), url: String(n.url || ''), level: n.level === 'warning' ? 'warning' : 'info' };
}
function normalize(c) {
  const o = obj(c), w = obj(o.web), m = obj(w.maintenance);
  return {
    notice: normNotice(o.notice),
    features: Object.fromEntries(FEATURES.map(([k]) => [k, !(o.features && o.features[k] === false)])),
    minVersion: String(o.minVersion || ''),
    web: {
      useAppNotice: w.useAppNotice !== false,
      notice: normNotice(w.notice),
      downloadsPaused: w.downloadsPaused === true,
      pausedText: String(w.pausedText || ''),
      sections: Object.fromEntries(SECTIONS.map(([k]) => [k, !(w.sections && w.sections[k] === false)])),
      maintenance: { active: m.active === true, text: String(m.text || '') },
    },
  };
}
/* Formulario de un aviso: p = «n» (apps) o «w» (web) */
const noticeForm = (p, n) => `
        <div class="field"><label for="${p}Title">Título</label><input type="text" id="${p}Title" maxlength="80" value="${esc(n.title)}" placeholder="Por ejemplo: Novedades"></div>
        <div class="field"><label for="${p}Text">Texto</label><textarea id="${p}Text" maxlength="280" placeholder="Qué quieres contar">${esc(n.text)}</textarea><div class="hint" id="${p}Count"></div></div>
        <div class="field"><label for="${p}Url">Enlace (opcional)</label><input type="url" id="${p}Url" value="${esc(n.url)}" placeholder="https://…" aria-describedby="${p}UrlHint"><div class="hint" id="${p}UrlHint">Solo direcciones que empiecen por https://</div></div>
        <label class="check" style="margin:0"><input type="checkbox" id="${p}Warn" ${n.level === 'warning' ? 'checked' : ''}> Importante (se resalta)</label>
        <div><div class="hint" style="margin-bottom:6px;font-size:13px;color:var(--mut)">Así se verá:</div><div class="preview" id="${p}Prev"></div></div>`;
function readNotice(p, n) {
  n.title = $('#' + p + 'Title').value; n.text = $('#' + p + 'Text').value; n.url = $('#' + p + 'Url').value.trim();
  n.level = $('#' + p + 'Warn').checked ? 'warning' : 'info';
}
function paintNotice(p, n) {
  $('#' + p + 'Count').textContent = n.text.length + ' / 280';
  $('#' + p + 'UrlHint').style.color = urlOk(n.url) ? '' : 'var(--bad)';
  $('#' + p + 'Prev').className = 'preview' + (n.level === 'warning' ? ' warn' : '');
  $('#' + p + 'Prev').innerHTML = `<span style="flex:1"><b>${esc(n.title)}</b> ${esc(n.text)} ${n.url ? '<a>Ver más</a>' : ''}</span><span aria-hidden="true">✕</span>`;
}
const noticeBad = n => n.active && ((!n.title.trim() && !n.text.trim()) || !urlOk(n.url));
function stampNotice(n, old) {
  n.title = n.title.trim(); n.text = n.text.trim();
  // aviso nuevo o cambiado: otra id, así vuelve a salir a quien cerró el anterior
  const changed = n.active && (!old.active || n.title !== old.title || n.text !== old.text || n.url !== old.url || n.level !== old.level);
  n.id = changed ? 'n-' + new Date().toISOString().replace(/[:.]/g, '-') : old.id;
}
async function loadVivo(force) {
  if (vivo && !force) return renderVivo();
  const [file, rel] = await Promise.all([
    gh(`/repos/${REPO}/contents/${CONFIG_PATH}?ref=main`).catch(e => { if (e.status === 404) return null; throw e; }),
    releases().catch(() => []),
  ]);
  let cfg = clone(DEFAULT_CFG);
  if (file) { try { cfg = normalize(JSON.parse(b64dec(file.content))); } catch { /* roto: se reescribe al publicar */ } }
  vivo = { sha: file?.sha, cfg, draft: clone(cfg), tags: rel.filter(r => !r.draft).map(r => r.tag_name.replace(/^v/, '')) };
  renderVivo();
}
function renderVivo() {
  const d = vivo.draft, n = d.notice, w = d.web;
  const opts = ['<option value="">Ninguna (no se pide actualizar)</option>'].concat(vivo.tags.map(t => `<option value="${esc(t)}"${t === d.minVersion ? ' selected' : ''}>${esc(t)}</option>`));
  if (d.minVersion && !vivo.tags.includes(d.minVersion)) opts.push(`<option value="${esc(d.minVersion)}" selected>${esc(d.minVersion)}</option>`);
  const bar = part => `<div class="actions" data-part="${part}">
      <button class="btn main" data-act="save" type="button">Publicar cambios</button>
      <button class="btn" data-act="undo" type="button">Descartar</button>
      <button class="btn" data-act="reset" type="button">Restaurar valores por defecto</button>
      <span class="saved vstate" role="status"></span>
    </div>`;
  $('#appsBox').innerHTML = `<div class="form">
    <div class="card">
      <div class="sw first"><div><b>Aviso para todos</b><span>Una franja arriba en todas las apps. Cada usuario puede cerrarla.</span></div>
        <input type="checkbox" class="tg" id="nOn" aria-label="Mostrar el aviso" ${n.active ? 'checked' : ''}></div>
      <div class="form" id="nForm" style="margin-top:12px" ${n.active ? '' : 'hidden'}>${noticeForm('n', n)}
      </div>
    </div>
    <div class="card"><h2>Funciones</h2><p class="mut" style="margin:-6px 0 4px;font-size:14px">Pon una en pausa si falla y vuelve a encenderla cuando esté arreglada.</p>
      ${FEATURES.map(([k, t, h]) => `<div class="sw"><div><b>${esc(t)}</b><span>${esc(h)}</span></div><input type="checkbox" class="tg" data-feat="${k}" aria-label="${esc(t)}" ${d.features[k] ? 'checked' : ''}></div>`).join('')}
    </div>
    <div class="card"><h2>Versión mínima</h2>
      <div class="field"><label for="minV">Pedir que actualice quien tenga una versión anterior a</label><select id="minV">${opts.join('')}</select>
        <div class="hint">Le sale «Actualiza Nsound» sin poder cerrarlo, pero la app sigue funcionando.</div></div>
    </div>
    ${bar('apps')}
  </div>`;
  $('#webBox').innerHTML = `<div class="form">
    <div class="card">
      <div class="sw first"><div><b>Modo mantenimiento</b><span>Toda la web, el HQ y la guía muestran solo «Volvemos enseguida». Este panel sigue funcionando.</span></div>
        <input type="checkbox" class="tg" id="mOn" aria-label="Modo mantenimiento" ${w.maintenance.active ? 'checked' : ''}></div>
      <div class="field" id="mForm" style="margin-top:12px" ${w.maintenance.active ? '' : 'hidden'}><label for="mText">Mensaje (opcional)</label><input type="text" id="mText" maxlength="280" value="${esc(w.maintenance.text)}" placeholder="Estamos haciendo unos cambios. Volvemos enseguida."></div>
    </div>
    <div class="card">
      <div class="sw first"><div><b>Aviso en la web</b><span>Una franja arriba en la web, el HQ y la guía.</span></div>
        <input type="checkbox" class="tg" id="wOn" aria-label="Mostrar aviso en la web" ${w.notice.active || w.useAppNotice ? 'checked' : ''}></div>
      <div id="wBox" style="margin-top:12px" ${w.notice.active || w.useAppNotice ? '' : 'hidden'}>
        <label class="check" style="margin:0 0 12px"><input type="checkbox" id="wSame" ${w.useAppNotice ? 'checked' : ''}> El mismo aviso que las apps</label>
        <div class="form" id="wForm" ${w.useAppNotice ? 'hidden' : ''}>${noticeForm('w', w.notice)}</div>
      </div>
    </div>
    <div class="card">
      <div class="sw first"><div><b>Descargas en pausa</b><span>Los botones de descarga se cambian por un mensaje. Útil si una versión sale mal.</span></div>
        <input type="checkbox" class="tg" id="dOn" aria-label="Descargas en pausa" ${w.downloadsPaused ? 'checked' : ''}></div>
      <div class="field" id="dForm" style="margin-top:12px" ${w.downloadsPaused ? '' : 'hidden'}><label for="dText">Mensaje (opcional)</label><input type="text" id="dText" maxlength="200" value="${esc(w.pausedText)}" placeholder="Estamos arreglando la versión. Vuelve en un rato."></div>
    </div>
    <div class="card"><h2>Secciones visibles</h2>
      ${SECTIONS.map(([k, t, h]) => `<div class="sw"><div><b>${esc(t)}</b><span>${esc(h)}</span></div><input type="checkbox" class="tg" data-sec="${k}" aria-label="${esc(t)}" ${w.sections[k] ? 'checked' : ''}></div>`).join('')}
    </div>
    ${bar('web')}
  </div>`;
  paintVivo();
}
function readDraft() {
  if (!$('#nOn')) return;
  const d = vivo.draft;
  d.notice.active = $('#nOn').checked;
  readNotice('n', d.notice);
  for (const t of document.querySelectorAll('[data-feat]')) d.features[t.dataset.feat] = t.checked;
  d.minVersion = $('#minV').value;
  const w = d.web, on = $('#wOn').checked;
  w.useAppNotice = on && $('#wSame').checked;
  w.notice.active = on && !$('#wSame').checked;
  readNotice('w', w.notice);
  w.maintenance.active = $('#mOn').checked; w.maintenance.text = $('#mText').value;
  w.downloadsPaused = $('#dOn').checked; w.pausedText = $('#dText').value;
  for (const t of document.querySelectorAll('[data-sec]')) w.sections[t.dataset.sec] = t.checked;
}
function paintVivo() {
  const d = vivo.draft, n = d.notice, w = d.web;
  $('#nForm').hidden = !n.active;
  paintNotice('n', n);
  const wOn = w.useAppNotice || w.notice.active;
  $('#wBox').hidden = !wOn; $('#wForm').hidden = w.useAppNotice;
  paintNotice('w', w.notice);
  $('#mForm').hidden = !w.maintenance.active;
  $('#dForm').hidden = !w.downloadsPaused;
  const dirtyOf = part => !same(partOf(withoutId(d), part), partOf(withoutId(vivo.cfg), part));
  const bad = noticeBad(n) ? 'apps' : noticeBad(w.notice) ? 'web' : '';
  const any = dirtyOf('apps') || dirtyOf('web');
  for (const box of document.querySelectorAll('[data-part]')) {
    const part = box.dataset.part, other = part === 'apps' ? 'web' : 'apps', mine = dirtyOf(part);
    box.querySelector('[data-act=save]').disabled = !any || !!bad;
    box.querySelector('[data-act=undo]').disabled = !mine;
    box.querySelector('.vstate').textContent = bad ? `El aviso ${bad === 'apps' ? 'de las apps' : 'de la web'} necesita título o texto, y el enlace tiene que empezar por https://`
      : mine ? (part === 'web' && w.maintenance.active && !vivo.cfg.web.maintenance.active ? 'Ojo: al publicar, la web queda cerrada por mantenimiento.' : 'Hay cambios sin publicar.')
      : dirtyOf(other) ? `Hay cambios sin publicar en «${other === 'apps' ? 'Apps' : 'Web'}»; se publican juntos.` : vivo.sha ? 'Todo publicado.' : '';
  }
}
/* Cada pestaña edita su parte del mismo config.json */
function partOf(c, part) { return part === 'web' ? c.web : { notice: c.notice, features: c.features, minVersion: c.minVersion }; }
function setPart(target, src, part) {
  if (part === 'web') { const id = target.web.notice.id; target.web = clone(src.web); target.web.notice.id = id; return; }
  const id = target.notice.id;
  target.notice = clone(src.notice); target.notice.id = id; target.features = clone(src.features); target.minVersion = src.minVersion;
}
const vState = text => { for (const el of document.querySelectorAll('.vstate')) el.textContent = text; };
const inVivo = el => el.closest('#appsBox, #webBox');
for (const ev of ['input', 'change']) document.addEventListener(ev, e => { if (vivo && inVivo(e.target)) { readDraft(); paintVivo(); } });
document.addEventListener('click', e => {
  const b = vivo && inVivo(e.target) && e.target.closest('[data-act]');
  if (!b) return;
  const part = b.closest('[data-part]').dataset.part;
  readDraft();
  if (b.dataset.act === 'undo') { setPart(vivo.draft, vivo.cfg, part); renderVivo(); }
  if (b.dataset.act === 'reset') { setPart(vivo.draft, DEFAULT_CFG, part); renderVivo(); }
  if (b.dataset.act === 'save') saveVivo().catch(err => {
    for (const s of document.querySelectorAll('[data-act=save]')) s.disabled = false;
    if (err instanceof ApiError && (err.status === 403 || err.status === 404))
      for (const el of document.querySelectorAll('.vstate')) el.innerHTML = 'Tu token no puede guardar. En <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">tus tokens</a>, edítalo y pon <b>Contents</b> en «Read and write».';
    else if (err instanceof ApiError && err.status === 409) { vState('La configuración cambió mientras editabas. He cargado la última: revisa y vuelve a publicar.'); loadVivo(true).catch(fail); }
    else if (err instanceof ApiError && err.status === 401) fail(err);
    else vState('No se pudo publicar. Prueba de nuevo.');
  });
});
async function saveVivo() {
  readDraft();
  const d = clone(vivo.draft), c = vivo.cfg, old = c.notice;
  stampNotice(d.notice, old);
  stampNotice(d.web.notice, c.web.notice);
  d.web.maintenance.text = d.web.maintenance.text.trim(); d.web.pausedText = d.web.pausedText.trim();
  const parts = [];
  if (!same(d.notice, old)) parts.push(d.notice.active ? 'aviso «' + (d.notice.title || d.notice.text).slice(0, 40) + '»' : 'sin aviso');
  for (const [k, t] of FEATURES) if (d.features[k] !== c.features[k]) parts.push(t + (d.features[k] ? ' encendido' : ' en pausa'));
  if (d.minVersion !== c.minVersion) parts.push(d.minVersion ? 'versión mínima ' + d.minVersion : 'sin versión mínima');
  const w = d.web, cw = c.web;
  if (w.maintenance.active !== cw.maintenance.active) parts.push(w.maintenance.active ? 'web en mantenimiento' : 'web abierta');
  if (w.useAppNotice !== cw.useAppNotice || !same(w.notice, cw.notice)) parts.push(w.useAppNotice ? 'web con el aviso de las apps' : w.notice.active ? 'aviso en la web' : 'web sin aviso');
  if (w.downloadsPaused !== cw.downloadsPaused) parts.push(w.downloadsPaused ? 'descargas de la web en pausa' : 'descargas de la web abiertas');
  for (const [k, t] of SECTIONS) if (w.sections[k] !== cw.sections[k]) parts.push(t + (w.sections[k] ? ' visible' : ' oculto'));
  for (const s of document.querySelectorAll('[data-act=save]')) s.disabled = true;
  vState('Publicando…');
  const body = { message: 'config: ' + (parts.join(', ') || 'apps y web') + ' (desde el panel)', content: b64enc(JSON.stringify(d, null, 2) + '\n'), branch: 'main' };
  if (vivo.sha) body.sha = vivo.sha;
  const r = await gh(`/repos/${REPO}/contents/${CONFIG_PATH}`, 'PUT', body);
  vivo.sha = r.content.sha; vivo.cfg = clone(d); vivo.draft = clone(d);
  for (const k of ['c1', 'runs']) delete cache[k];
  page = 0; commitPages.length = 0;
  renderVivo();
  vState('Publicado. Llega en 2 o 3 minutos: las apps al abrirse (o en menos de 15 min si ya están abiertas) y la web al recargarla.');
  toast('Cambios publicados');
}

/* Arranque */
(async () => {
  const t = store.get();
  if (!t) return showLogin();
  try { showApp(await login(t)); }
  catch (e) { if (e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 404)) { store.clear(); showLogin(loginError(e)); } else showLogin(loginError(e)); }
})();
