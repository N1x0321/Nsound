/* Guía de instalación en 3D. Solo carga el aparato que eliges y solo dibuja cuando algo cambia.
   Si el navegador no puede con el 3D, la misma pantalla se enseña en plano y la guía funciona igual. */
import { APARATOS, pasos } from './pasos.js';
import { Movil, Ordenador, cargarImagenes } from './pantallas.js';

const $ = (s) => document.querySelector(s);
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flojo = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
const denso = Math.min(devicePixelRatio || 1, 2);

let version = '0.8.0-beta.26';                 // reserva: la buena se lee de source.json, que se actualiza sola con cada beta
let PASOS = pasos(version), aparato = 'win', paso = -1, escena = null;

/* ---------- Pantallas ---------- */
const E = denso > 1 && !flojo ? 1.5 : 1.25;
const chica = matchMedia('(max-width:1180px)'), pantallas = { ios: new Movil('ios', 540, 1156, E), and: new Movil('and', 540, 1152, E), win: new Ordenador('win', E), mac: new Ordenador('mac', E) };

const ancho = () => Object.values(pantallas).forEach((p) => { p.estrecha = chica.matches; p.sucia = true; }); ancho(); chica.addEventListener('change', ancho);

/* ---------- Panel ---------- */
const sistema = () => { const u = navigator.userAgent; if (/iPhone|iPad|iPod/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1)) return 'ios'; if (/Android/.test(u)) return 'and'; if (/Mac/.test(u)) return 'mac'; return 'win'; };
const el = (t, p = {}, ...h) => { const e = document.createElement(t); for (const k in p) k in e ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...h.filter((x) => x != null)); return e; };

for (const [k, a] of Object.entries(APARATOS)) $('#aparatos').append(el('button', { type: 'button', role: 'tab', id: 'ap-' + k, textContent: a.n, onclick: () => ir(k, -1) }));

function pintaPanel() {
  const L = PASOS[aparato], a = APARATOS[aparato], s = L[paso], c = $('#paso');
  document.querySelectorAll('#aparatos button').forEach((b) => b.setAttribute('aria-selected', String(b.id === 'ap-' + aparato)));
  if (!s) c.replaceChildren(el('p', { className: 'n', textContent: `${L.length} pasos` }), el('h1', { textContent: `Instala Nsound en tu ${a.n === 'Windows' ? 'PC con Windows' : a.n === 'Android' ? 'móvil Android' : a.n}` }), el('p', { textContent: a.que }), el('p', { textContent: 'Lo que tienes que pulsar sale marcado en la pantalla. Tócalo para avanzar.' }));
  else c.replaceChildren(el('p', { className: 'n', textContent: `Paso ${paso + 1} de ${L.length}` }), s.on && s.on !== aparato ? el('span', { className: 'otro', textContent: 'Esto se hace en el ordenador' }) : null ?? '', el('h1', { textContent: s.t }), el('p', { textContent: s.s }), paso === 0 || s.fin ? el('a', { className: 'acc', href: '../#descargar', textContent: s.fin ? 'Ir a las descargas' : 'Abrir la página de descargas' }) : '');
  $('#avance').replaceChildren(...L.map((_, i) => el('i', { className: i <= paso ? 'on' : '' })));
  $('#antes').disabled = paso < 0; $('#despues').textContent = paso < 0 ? 'Empezar' : s.fin ? 'Volver al principio' : 'Siguiente';
  $('#lista').replaceChildren(...L.map((p, i) => { const b = el('button', { type: 'button', onclick: () => ir(aparato, i) }, el('span', { textContent: i + 1 }), el('span', { textContent: p.t })); if (i === paso) b.setAttribute('aria-current', 'step'); return el('li', {}, b); }));
}

function ir(k, n) {
  aparato = k; const L = PASOS[k]; paso = n >= L.length ? -1 : Math.max(-1, n);
  const s = L[paso], donde = s?.on || k, P = pantallas[donde];
  P.poner(s ? s.scr : { k: k === 'win' || k === 'mac' ? 'play' : 'app', libre: 1 }, s && !s.fin ? () => ir(k, paso + 1) : null);
  pintaPanel(); escena?.muestra(donde, APARATOS[k]);
  history.replaceState(null, '', paso < 0 ? '#' + k : `#${k}-${paso + 1}`);
}
$('#antes').onclick = () => ir(aparato, paso - 1);
$('#despues').onclick = () => ir(aparato, paso + 1);
$('#masBtn').onclick = (e) => { const m = $('#mas'); m.hidden = !m.hidden; e.currentTarget.setAttribute('aria-expanded', String(!m.hidden)); };
$('#detras').onclick = () => { const d = escena?.gira?.(); $('#detras').textContent = d ? 'Ver por delante' : 'Ver por detrás'; };
$('#centrar').onclick = () => escena?.centra?.();
$('#foto').onclick = () => escena?.foto?.((b) => { const u = URL.createObjectURL(b), a = el('a', { href: u, download: `nsound-guia-${aparato}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); });
addEventListener('keydown', (e) => { if (e.target.closest?.('input,textarea,summary') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowRight') ir(aparato, paso + 1); else if (e.key === 'ArrowLeft') ir(aparato, paso - 1); });

/* ---------- Plan B: la pantalla en plano ---------- */
function plana() {
  const caja = $('#plana'); caja.hidden = false; $('#c').hidden = true; $('#carga').classList.add('no'); ['#detras', '#centrar', '#foto'].forEach((q) => { $(q).hidden = true; });
  let P = null; const pos = (e) => { const r = P.cv.getBoundingClientRect(), b = 8; return [(e.clientX - r.left - b) / (r.width - 2 * b) * P.W, (e.clientY - r.top - b) / (r.height - 2 * b) * P.H]; };
  let t0 = performance.now(), u = 0; const bucle = (t) => { requestAnimationFrame(bucle); if (document.hidden || !P) return; const dt = Math.min(.1, (t - t0) / 1000); t0 = t; P.avanza(dt); if (P.sucia || (P.viva() && t - u > 60)) { u = t; P.dibuja(); } }; requestAnimationFrame(bucle);
  return { muestra(k) { P = pantallas[k]; P.sucia = true; caja.replaceChildren(P.cv); P.cv.onclick = (e) => P.toca(...pos(e)); P.dibuja(); if (P.clave && caja.scrollHeight > caja.clientHeight) caja.scrollTop = (P.clave[1] + P.clave[3] / 2) / P.H * P.cv.clientHeight - caja.clientHeight * .46; } };
}

/* ---------- Arranque ---------- */
async function arranca() {
  const [h, n] = location.hash.slice(1).split('-'); aparato = APARATOS[h] ? h : sistema(); paso = APARATOS[h] && +n ? Math.min(+n, PASOS[h].length) - 1 : -1; pintaPanel();
  const fuentes = document.fonts ? Promise.race([Promise.all([400, 500, 600, 700, 800].map((p) => document.fonts.load(`${p} 20px Inter`))), new Promise((r) => setTimeout(r, 2500))]).catch(() => 0) : 0;
  const datos = fetch('../source.json', { cache: 'no-cache' }).then((r) => r.json()).then((j) => { const m = /\/v(\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?)\//.exec(j.apps[0].downloadURL); if (m) { version = m[1]; PASOS = pasos(version); } }).catch(() => 0);
  const imgs = cargarImagenes({ logo: 'logo.webp', hq: 'fondos/hq.webp', medallo: 'fondos/medallo.webp', tokyo: 'fondos/tokyo.webp', mansion: 'fondos/mansion.webp' });
  try { const m = await import('./escena.js'); escena = await m.creaEscena({ canvas: $('#c'), caja: $('#escena'), carga: $('#carga'), pantallas, flojo, denso, calma, falla: () => { if (!escena?.plana) { escena = { ...plana(), plana: true }; ir(aparato, paso); } } }); }
  catch (e) { console.warn('Sin 3D:', e.message); escena = { ...plana(), plana: true }; }
  await datos; ir(aparato, paso);
  Promise.all([imgs, fuentes]).then(() => { Object.values(pantallas).forEach((p) => { p.sucia = true; }); escena.ambiente?.(); });
}
arranca();
