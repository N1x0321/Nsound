/* Pantallas de la guía: se dibujan en un lienzo que luego va sobre el aparato 3D.
   La app sale de fotos de la propia Nsound (carpeta app/, las hace tools/guia). Los avisos de cada sistema son una recreación para orientar,
   con el aspecto de iOS 26, One UI 8, Windows 11 y macOS 26, y resaltan lo que hay que pulsar. */
import ZONAS from './app/zonas.js';

const UI = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const MONO = 'ui-monospace,Menlo,Consolas,monospace';
const ROJO = '#ff4d62';

const IMG = {}, pide = {};
const carga = (k, u) => pide[k] || (pide[k] = new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => { delete pide[k]; ok(); }; i.src = u; }));
/** Imágenes que usan las pantallas (fondos y logotipo). Si alguna no carga, se dibuja un degradado en su lugar. */
export function cargarImagenes(urls) { return Promise.all(Object.entries(urls).map(([k, u]) => carga(k, u))); }

/* ---------- Utilidades de dibujo ---------- */
function caja(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pinta(g, x, y, w, h, r, c) { g.fillStyle = c; caja(g, x, y, w, h, r); g.fill(); }
function texto(g, s, x, y, tam, c, o = {}) {
  g.fillStyle = c; g.textAlign = o.al || 'left'; g.textBaseline = o.base || 'middle';
  let t = tam; g.font = `${o.p || 400} ${t}px ${o.f || UI}`;
  if (o.max) while (g.measureText(s).width > o.max && t > (o.min || tam * .62)) { t -= .5; g.font = `${o.p || 400} ${t}px ${o.f || UI}`; }
  if (o.max && g.measureText(s).width > o.max) { while (s.length > 1 && g.measureText(s + '…').width > o.max) s = s.slice(0, -1); s += '…'; }
  g.fillText(s, x, y);
}
function lineas(g, s, tam, max, p = 400) {
  g.font = `${p} ${tam}px ${UI}`; const out = []; let l = '';
  for (const w of s.split(' ')) { const t = l ? l + ' ' + w : w; if (l && g.measureText(t).width > max) { out.push(l); l = w; } else l = t; }
  if (l) out.push(l); return out;
}
function parrafo(g, s, x, y, tam, c, max, o = {}) { const L = lineas(g, s, tam, max, o.p), lh = o.lh || tam * 1.36; L.forEach((l, i) => texto(g, l, x, y + i * lh, tam, c, o)); return L.length * lh; }
function cubre(g, k, x, y, w, h, px = .5, py = .5) {
  const i = IMG[k]; if (!i) { const d = g.createLinearGradient(x, y, x + w, y + h); d.addColorStop(0, '#3a1030'); d.addColorStop(1, '#12142a'); g.fillStyle = d; g.fillRect(x, y, w, h); return; }
  const s = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / s, sh = h / s;
  g.drawImage(i, (i.naturalWidth - sw) * px, (i.naturalHeight - sh) * py, sw, sh, x, y, w, h);
}
function logo(g, x, y, s, r = s * .23) { g.save(); caja(g, x, y, s, s, r); g.clip(); g.fillStyle = '#0b0c10'; g.fillRect(x, y, s, s); if (IMG.logo) g.drawImage(IMG.logo, x + s * .07, y + s * .07, s * .86, s * .86); g.restore(); }
const VELO = {};
/** Cristal: el fondo muy desenfocado (una copia diminuta ampliada, que va en todos los navegadores), un tinte y un filo de luz. */
function cristal(g, k, W, H, x, y, w, h, r, tinte, filo = .34) {
  if (!VELO[k] && IMG[k]) { const c = document.createElement('canvas'); c.width = Math.round(W / 34); c.height = Math.round(H / 34); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; cubre(q, k, 0, 0, c.width, c.height); VELO[k] = c; }
  g.save(); caja(g, x, y, w, h, r); g.clip(); if (VELO[k]) g.drawImage(VELO[k], 0, 0, W, H); else { g.fillStyle = '#23242e'; g.fillRect(x, y, w, h); } g.fillStyle = tinte; g.fillRect(x, y, w, h); g.restore();
  const d = g.createLinearGradient(x, y, x + w * .4, y + h); d.addColorStop(0, `rgba(255,255,255,${filo})`); d.addColorStop(.45, 'rgba(255,255,255,.07)'); d.addColorStop(1, `rgba(255,255,255,${filo * .6})`); g.strokeStyle = d; g.lineWidth = 1.5; caja(g, x + .75, y + .75, w - 1.5, h - 1.5, r); g.stroke();
}
/** Icono de app: degradado, símbolo y brillo arriba. */
function app(g, x, y, s, r, [c1, c2, k, c = '#fff']) { const d = g.createLinearGradient(0, y, 0, y + s); d.addColorStop(0, c1); d.addColorStop(1, c2); pinta(g, x, y, s, s, r, d); icono(g, k, x + s / 2, y + s / 2, s * .56, c, 1.8); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; caja(g, x + .5, y + .5, s - 1, s - 1, r); g.stroke(); }
const tam = (b) => (b > 1e6 ? (b / 1e6).toFixed(0) + ' MB' : (b / 1e3).toFixed(0) + ' KB');

/* Iconos de línea (24×24) */
const IC = {
  atras: 'M15 5l-7 7 7 7', abajo: 'M6 9l6 6 6-6', cerrar: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5 10 17 19 7', mas: 'M12 5v14M5 12h14', lupa: 'M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13zM15.5 15.5 20 20', baja: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  puntos: 'M12 5.5v.01M12 12v.01M12 18.500v.01', candado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', escudo: 'M12 3l7 3v5.500c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500V6z', escudook: 'M12 3l7 3v5.500c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500V6zM8.800 11.800l2.300 2.300 4.200-4.400',
  carpeta: 'M3.500 7h6l2 2h9v9.500h-17z', caja: 'M12 3.500 20 7.500v9L12 20.500 4 16.500v-9zM4 7.500l8 4 8-4M12 11.500v9', globo: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17', campana: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10.300 20.500h3.400',
  mensaje: 'M12 4.500c5 0 8.500 3 8.500 6.800S17 18 12 18c-1 0-2-.1-2.900-.4L5 19.500l.8-3.200C4.300 15 3.500 13.300 3.500 11.300 3.500 7.500 7 4.500 12 4.500z', foto: 'M4 5.500h16v13H4zM4 15.500l4.500-4.500 4 4 2.500-2.500 5 4.500M15.500 9.200v.01', camara: 'M3.500 8h4l1.500-2.500h6L16.500 8h4v11h-17zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z',
  mapa: 'M12 21s-6.500-5.800-6.500-11a6.500 6.500 0 0 1 13 0c0 5.200-6.500 11-6.500 11zM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600z', reloj: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 7.500V12l3 2', nube: 'M7.500 18a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 1.300 3.400 3.400 0 0 1-.5 6.700z', texto: 'M6 4h12v16H6zM9 8.500h6M9 12h6M9 15.500h4',
  ajustes: 'M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400zM12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2.100 2.100M15.900 15.900 18 18M18 6l-2.100 2.100M8.100 15.900 6 18', corazon: 'M12 20S4 14.800 4 9.300C4 6.600 6 5 8 5c1.700 0 3.200 1 4 2.600C12.800 6 14.300 5 16 5c2 0 4 1.600 4 4.300C20 14.800 12 20 12 20z',
  sobre: 'M3.500 6h17v12.500h-17zM4 6.500l8 6.500 8-6.500', tel: 'M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16 16 0 0 1 4.500 6.200 2 2 0 0 1 6.500 4z', wifi: 'M4 9.500a12 12 0 0 1 16 0M7 13a7.500 7.500 0 0 1 10 0M10 16.400a3 3 0 0 1 4 0', bateria: 'M4 8h14v8H4zM20 11v2', nota: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  mano: 'M5 12a7 7 0 0 1 14 0v3a5 5 0 0 1-5 5h-1a7 7 0 0 1-5.500-3zM9 12V6M12 11V4.500M15 12V6', pincel: 'M5 19l3-7 9-8 3 3-8 9z', chip: 'M7 7h10v10H7zM10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3', voz: 'M4 10v4h3l5 4V6l-5 4zM15.500 9a4 4 0 0 1 0 6',
};
const P2 = {}; const trazo = (k) => P2[k] || (P2[k] = new Path2D(IC[k]));
function icono(g, k, cx, cy, s, c, w = 1.9, lleno = false) { g.save(); g.translate(cx - s / 2, cy - s / 2); g.scale(s / 24, s / 24); g.lineWidth = k === 'puntos' ? 3.2 : w; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = c; if (lleno) g.fill(trazo(k)); g.stroke(trazo(k)); g.restore(); }

/* ---------- Base común ---------- */
class Pantalla {
  constructor(tipo, W, H, escala) {
    this.tipo = tipo; this.W = W; this.H = H; this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d');
    this.zonas = []; this.paso = null; this.ok = null; this.sucia = true; this.t = 0; this.aviso = 0; this.pin = 0; this.anillos = [];
    this.vista = 'home'; this.clave = null; this.quieta = matchMedia('(prefers-reduced-motion: reduce)').matches; this.escala(escala);
  }
  escala(s) { this.S = s; this.cv.width = Math.round(this.W * s); this.cv.height = Math.round(this.H * s); this.sucia = true; }
  poner(paso, ok) { this.paso = paso; this.ok = ok; this.pin = 0; this.aviso = 0; this.vista = 'home'; this.sucia = true; }
  zona(x, y, w, h, fn) { this.zonas.push({ x, y, w, h, fn }); }
  /** Zona que hay que pulsar: lleva el anillo que late y, al tocarla, pasa al siguiente paso. */
  meta(x, y, w, h, r, fn) { if (this.paso?.libre) { if (fn) this.zona(x, y, w, h, fn); return; } this.anillos.push([x, y, w, h, r]); this.zona(x - 6, y - 6, w + 12, h + 12, fn || (() => this.ok && this.ok())); }
  fallo() { this.aviso = 1.6; }
  toca(px, py) {
    for (let i = this.zonas.length - 1; i >= 0; i--) { const z = this.zonas[i]; if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) { z.fn(px, py); this.sucia = true; return true; } }
    if (this.anillos.length) this.fallo(); this.sucia = true; return false;
  }
  sobre(px, py) { return this.zonas.some((z) => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h); }
  avanza(dt) { this.t += dt; if (this.aviso > 0) { this.aviso -= dt; this.sucia = true; } }
  /** ¿Hay algo moviéndose en la pantalla? (el anillo que late) */
  viva() { return !this.quieta && (this.anillos.length > 0 || this.aviso > 0); }
  dibuja() {
    const g = this.g; g.setTransform(this.S, 0, 0, this.S, 0, 0); this.zonas = []; this.anillos = []; this.clave = null; g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, this.W, this.H);
    this.pintar(g);
    const p = this.quieta ? .6 : .5 + .5 * Math.sin(this.t * 3.4), k = this.W > 700 ? 1 : .9;
    for (const [x, y, w, h, r] of this.anillos) { const m = (5 + p * 4) * k; g.lineWidth = 9 * k; g.strokeStyle = `rgba(255,77,98,${.18 + .2 * p})`; caja(g, x - m - 3, y - m - 3, w + 2 * m + 6, h + 2 * m + 6, r + m + 3); g.stroke(); g.lineWidth = 4 * k; g.strokeStyle = ROJO; caja(g, x - m, y - m, w + 2 * m, h + 2 * m, r + m); g.stroke(); }
    if (this.aviso > 0) { g.globalAlpha = Math.min(1, this.aviso * 3); const w = 330, y = this.W > 700 ? this.H - 130 : this.H - 170; pinta(g, (this.W - w) / 2, y, w, 58, 29, 'rgba(12,13,20,.94)'); texto(g, 'Pulsa lo que está marcado', this.W / 2, y + 30, 22, '#fff', { p: 600, al: 'center' }); g.globalAlpha = 1; }
    this.sucia = false;
  }
  /** Foto de la app en un hueco de la pantalla. La carga la primera vez que hace falta y vuelve a dibujar cuando llega. */
  foto(g, x, y, w, h) {
    const k = `${this.tipo}-${this.vista}`; if (IMG[k]) g.drawImage(IMG[k], x, y, w, h); else { const d = g.createLinearGradient(x, y, x + w, y + h); d.addColorStop(0, '#12131b'); d.addColorStop(1, '#1d1118'); g.fillStyle = d; g.fillRect(x, y, w, h); logo(g, x + w / 2 - 40, y + h / 2 - 40, 80); carga(k, `app/${k}.webp`).then(() => { this.sucia = true; }); }
  }
  /** La app con sus botones: el menú cambia de apartado y el play abre «Reproduciendo». */
  nsound(g, x, y, w, h, fijo) {
    this.foto(g, x, y, w, h); if (fijo) return; const Z = ZONAS[this.tipo][this.vista], ve = (v) => () => { this.vista = v; };
    for (const [n, [a, b, c, d]] of Object.entries(Z)) {
      const q = [x + a * w, y + b * h, c * w, d * h], fn = n === 'dale' || n === 'mini' ? ve('suena') : n === 'cierra' ? ve('home') : n === 'play' ? ve(this.vista === 'suena' ? 'pausa' : 'suena') : ve(n);
      if (n === 'dale') this.meta(...q, this.tipo === 'win' ? 5 : q[3] / 2, fn); else this.zona(...q, fn);
    }
  }
}

/* ---------- Teléfonos ---------- */
const APPS = [['Mensajes', ['#6be36f', '#1fae3c', 'mensaje']], ['Fotos', ['#ffd76a', '#f08a3c', 'foto']], ['Cámara', ['#7d828f', '#43464f', 'camara']], ['Mapas', ['#6fd0ff', '#2a7bea', 'mapa']], ['Reloj', ['#3a3c46', '#15161b', 'reloj']], ['Tiempo', ['#6db8ff', '#2766d8', 'nube']], ['Notas', ['#ffe08a', '#e9b32f', 'texto', '#5a4310']], ['Nsound'], ['Archivos', ['#79a8ff', '#3c62e0', 'carpeta']], ['Ajustes', ['#a3a7b3', '#5f636e', 'ajustes']], ['Salud', ['#ff9ab0', '#ef4468', 'corazon']], ['Correo', ['#6fc0ff', '#1f6ff0', 'sobre']]];
const BASE = [['#6be36f', '#1fae3c', 'tel'], ['#6fc0ff', '#1f6ff0', 'globo'], ['#7d828f', '#43464f', 'camara'], ['#ff9ab0', '#ef4468', 'nota']];
const NUMERO = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };

export class Movil extends Pantalla {
  constructor(tipo, W, H, s) { super(tipo, W, H, s); this.ios = tipo === 'ios'; this.fondo = this.ios ? 'hq' : 'medallo'; }
  vidrio(g, x, y, w, h, r, tinte = 'rgba(38,38,46,.62)', filo) { cristal(g, this.fondo, this.W, this.H, x, y, w, h, r, tinte, filo); }
  barra(g, c = '#fff') {
    const W = this.W, y = this.ios ? 48 : 38;
    texto(g, '20:38', this.ios ? 92 : 38, y, this.ios ? 27 : 23, c, { p: 600, al: this.ios ? 'center' : 'left' });
    const x = W - (this.ios ? 134 : 124); g.fillStyle = c; for (let i = 0; i < 4; i++) { const h = 6 + i * 4.5; pinta(g, x + i * 7.5, y + 9 - h, 5, h, 1.5, c); }
    g.strokeStyle = c; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + 50, y + 8, 3 + i * 6.5, -Math.PI * .78, -Math.PI * .22); g.stroke(); }
    if (this.ios) { g.globalAlpha = .42; pinta(g, x + 72, y - 10, 37, 20, 6.5, c); g.globalAlpha = 1; pinta(g, x + 72, y - 10, 30, 20, 6.5, c); g.globalAlpha = .5; pinta(g, x + 111, y - 3.5, 3, 7, 1.5, c); g.globalAlpha = 1; texto(g, '82', x + 88, y + .5, 14, '#000', { p: 700, al: 'center' }); }
    else { pinta(g, x + 72, y - 10, 38, 20, 10, c); texto(g, '82', x + 91, y + .5, 14, '#000', { p: 700, al: 'center' }); }
    if (this.ios) { pinta(g, W / 2 - 78, 24, 156, 46, 23, '#000'); g.fillStyle = '#0d1226'; g.beginPath(); g.arc(W / 2 + 52, 47, 11, 0, 7); g.fill(); g.fillStyle = '#1d2a5c'; g.beginPath(); g.arc(W / 2 + 52, 47, 5, 0, 7); g.fill(); }
  }
  gesto(g, c = '#fff') { const w = this.ios ? 180 : 130; pinta(g, (this.W - w) / 2, this.H - 18, w, this.ios ? 7 : 5, 4, c); }
  tapiz(g, osc) { cubre(g, this.fondo, 0, 0, this.W, this.H, .5); g.fillStyle = `rgba(6,6,14,${osc})`; g.fillRect(0, 0, this.W, this.H); const d = g.createLinearGradient(0, 0, 0, 110); d.addColorStop(0, 'rgba(6,6,14,.8)'); d.addColorStop(1, 'rgba(6,6,14,0)'); g.fillStyle = d; g.fillRect(0, 0, this.W, 110); }
  pintar(g) {
    const s = this.paso || { k: 'app' };
    ({ dlg: () => (this.ios ? this.avisoIos(g, s) : this.avisoAnd(g, s)), pin: () => this.codigo(g, s), list: () => this.lista(g, s), pweb: () => this.web(g, s), notif: () => this.notificacion(g, s), home: () => this.inicio(g), app: () => this.nsound(g, 0, 0, this.W, this.H) }[s.k])();
    this.barra(g); this.gesto(g);
  }
  /* iOS 26: cristal, texto a la izquierda y botones en cápsula */
  avisoIos(g, s) {
    this.tapiz(g, .42); const W = this.W, w = 440, x = (W - w) / 2, L = lineas(g, s.p, 23, w - 72), T = lineas(g, s.b, 27, w - 72, 700), fila = s.bt.some((b) => b[0].length > 12), hb = 66, by0 = 42 + T.length * 35 + 8 + L.length * 31 + 26;
    const h = by0 + (fila ? s.bt.length * (hb + 10) - 10 : hb) + 26, y = (this.H - h) / 2; this.clave = [x, y, w, h];
    this.vidrio(g, x, y, w, h, 52, 'rgba(30,30,38,.78)', .5); T.forEach((l, i) => texto(g, l, x + 36, y + 52 + i * 35, 27, '#fff', { p: 700 })); L.forEach((l, i) => texto(g, l, x + 36, y + 58 + T.length * 35 + i * 31, 23, '#dcdce6'));
    s.bt.forEach((b, i) => {
      const bw = fila ? w - 48 : (w - 58) / 2, bx = x + 24 + (fila ? 0 : i * (bw + 10)), yy = y + by0 + (fila ? i * (hb + 10) : 0);
      pinta(g, bx, yy, bw, hb, hb / 2, b[1] ? '#0a84ff' : 'rgba(255,255,255,.16)'); texto(g, b[0], bx + bw / 2, yy + hb / 2 + 1, 25, '#fff', { p: 600, al: 'center', max: bw - 34 });
      if (b[1]) this.meta(bx, yy, bw, hb, hb / 2); else this.zona(bx, yy, bw, hb, () => this.fallo());
    });
  }
  /* Android: el instalador y los avisos de One UI salen abajo; los de Chrome y Play Protect, centrados con los botones a la derecha */
  avisoAnd(g, s) {
    this.tapiz(g, .5); const W = this.W, H = this.H, goo = s.de === 'goo', x = goo ? 34 : 14, w = W - 2 * x, m = 36, ic = s.ic ? 78 : 0, per = s.de === 'per', L = lineas(g, s.p, 24, w - 2 * m), T = lineas(g, s.b, 29, w - 2 * m, 700), hb = per ? s.bt.length * 74 - 10 : 60;
    const h = 38 + ic + T.length * 38 + 10 + L.length * 32 + 34 + hb + 26, y = goo ? (H - h) / 2 : H - h - 40, al = per ? 'center' : 'left', tx = per ? W / 2 : x + m; this.clave = [x, y, w, h];
    if (goo) pinta(g, x, y, w, h, 40, '#2a2b31'); else this.vidrio(g, x, y, w, h, 46, 'rgba(34,34,40,.9)', .2);
    if (s.ic) { const ix = per ? W / 2 - 28 : x + m; if (s.ic === 'logo') logo(g, ix, y + 34, 56, 18); else { pinta(g, ix, y + 34, 56, 56, 18, s.ic === 'escudook' ? '#17452a' : '#2f4a7d'); icono(g, s.ic, ix + 28, y + 62, 34, s.ic === 'escudook' ? '#7be0a0' : '#a9c7ff', 2); } }
    T.forEach((l, i) => texto(g, l, tx, y + 56 + ic + i * 38, 29, '#fff', { p: 700, al })); L.forEach((l, i) => texto(g, l, tx, y + 66 + ic + T.length * 38 + i * 32, 24, '#cdcdd6', { al }));
    const by = y + h - 26 - hb; let bx = x + w - 24;
    if (goo) [...s.bt].reverse().forEach((b) => { g.font = `700 22px ${UI}`; const bw = g.measureText(b[0]).width + 38; bx -= bw; if (b[2]) pinta(g, bx, by, bw, 58, 29, '#a9c7ff'); texto(g, b[0], bx + bw / 2, by + 30, 22, b[2] ? '#0f2a57' : '#a9c7ff', { p: 700, al: 'center', max: bw - 24 }); if (b[1]) this.meta(bx + 6, by + 2, bw - 12, 54, 27); else this.zona(bx, by, bw, 58, () => this.fallo()); bx -= 4; });
    else if (per) s.bt.forEach((b, i) => { const yy = by + i * 74; pinta(g, x + 24, yy, w - 48, 64, 32, 'rgba(255,255,255,.12)'); texto(g, b[0], W / 2, yy + 33, 25, '#fff', { p: 600, al: 'center' }); if (b[1]) this.meta(x + 24, yy, w - 48, 64, 32); else this.zona(x + 24, yy, w - 48, 64, () => this.fallo()); });
    else { const bw = (w - 48) / s.bt.length; s.bt.forEach((b, i) => { const cx = x + 24 + i * bw; if (i) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(cx - 1, by + 18, 2, 24); } texto(g, b[0], cx + bw / 2, by + 31, 26, '#fff', { p: 700, al: 'center', max: bw - 26 }); if (b[1]) this.meta(cx + 12, by, bw - 24, 60, 30); else this.zona(cx, by, bw, 60, () => this.fallo()); }); }
  }
  codigo(g, s) {
    this.tapiz(g, .62); const W = this.W, r = 52; texto(g, s.b, W / 2, 226, 31, '#fff', { p: 600, al: 'center' }); texto(g, s.p, W / 2, 268, 22, '#d5d5e0', { al: 'center', max: W - 60 });
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W / 2 - 95 + i * 38, 330, 9, 0, 7); g.lineWidth = 2.5; g.strokeStyle = g.fillStyle = '#fff'; if (i < this.pin) g.fill(); else g.stroke(); }
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'].forEach((k, i) => { if (!k) return; const cx = W / 2 + (i % 3 - 1) * 132, cy = 460 + Math.floor(i / 3) * 124; this.vidrio(g, cx - r, cy - r, 2 * r, 2 * r, r, 'rgba(255,255,255,.17)', .55); const n = NUMERO[k]; texto(g, k, cx, cy + (n ? -8 : 1), 41, '#fff', { p: 400, al: 'center' }); if (n) texto(g, n, cx, cy + 24, 13, '#fff', { p: 700, al: 'center' }); this.zona(cx - 60, cy - 60, 120, 120, () => { if (++this.pin >= 6) { this.pin = 0; this.ok && this.ok(); } }); });
    texto(g, 'Cancelar', W - 92, this.H - 84, 23, '#fff', { al: 'center' }); this.anillos.push([W / 2 - 194, 398, 388, 496, 60]); this.clave = [40, 210, W - 80, 710];
  }
  /* Ajustes. Fila: [título, detalle, ¿es la que se pulsa?, 'si'|'no' interruptor o 'radio', icono] */
  lista(g, s) {
    const W = this.W, ios = this.ios; g.fillStyle = '#000'; g.fillRect(0, 0, W, this.H); let y;
    if (ios) { pinta(g, 24, 92, 58, 58, 29, '#1f1f24'); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.5; caja(g, 24.75, 92.75, 56.5, 56.5, 28); g.stroke(); icono(g, 'atras', 51, 121, 32, '#fff', 2.3); texto(g, s.h, W / 2 + (s.h.length > 22 ? 32 : 0), 122, 26, '#fff', { p: 600, al: 'center', max: W - 150 }); y = 190; }
    else { icono(g, 'atras', 42, 116, 32, '#fff', 2.2); const T = lineas(g, s.h, 36, W - 72, 700); T.forEach((l, i) => texto(g, l, 34, 188 + i * 44, 36, '#fff', { p: 700 })); y = 200 + T.length * 44; }
    if (s.hd) { texto(g, s.hd, 44, y + 12, 22, '#9a9aa6', { p: 600 }); y += 40; }
    const R = ios ? 36 : 38, pad = 28, filas = s.r.map((r) => { const bx = r[4] ? 74 : 0, der = r[3] ? 120 : 60, L = r[1] ? lineas(g, r[1], 21, W - 44 - 2 * pad - bx - der) : []; return { r, bx, der, L, h: Math.max(90, 60 + L.length * 27 + (L.length ? 10 : 0)) }; });
    if (s.junto) pinta(g, 22, y, W - 44, filas.reduce((a, f) => a + f.h, 0), R, '#17171b');
    filas.forEach(({ r, bx, der, L, h }, n) => {
      if (!s.junto) pinta(g, 22, y, W - 44, h, R, '#17171b'); else if (n) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(50, y, W - 100, 1); }
      const tx = 22 + pad + bx; if (r[4]) { if (r[4] === 'logo') logo(g, 46, y + h / 2 - 27, 54, 17); else app(g, 46, y + h / 2 - 27, 54, 17, ['#8d93a2', '#565b69', r[4]]); }
      texto(g, r[0], tx, L.length ? y + 36 : y + h / 2, 26, '#fff', { p: 500, max: W - 66 - tx - der + 44 }); L.forEach((l, i) => texto(g, l, tx, y + 67 + i * 27, 21, '#9a9aa6'));
      const cy = y + h / 2, on = r[3] === 'si';
      if (r[3] === 'radio') { g.lineWidth = 3; g.strokeStyle = on ? '#4c8dff' : '#7d7d88'; g.beginPath(); g.arc(W - 72, cy, 14, 0, 7); g.stroke(); if (r[5]) { g.fillStyle = '#4c8dff'; g.beginPath(); g.arc(W - 72, cy, 7.5, 0, 7); g.fill(); } }
      else if (r[3]) { const tw = ios ? 84 : 72, th = 38, bxx = W - 48 - tw; pinta(g, bxx, cy - th / 2, tw, th, th / 2, on ? (ios ? '#34c759' : '#3e8bff') : '#43434b'); const kw = ios ? 50 : 30; pinta(g, on ? bxx + tw - kw - 4 : bxx + 4, cy - th / 2 + 4, kw, th - 8, 15, '#fff'); }
      else { g.save(); g.translate(W - 52, cy); g.scale(-1, 1); icono(g, 'atras', 0, 0, 22, '#6c6c78', 2.4); g.restore(); }
      if (r[2]) this.meta(27, y + 5, W - 54, h - 10, R - 5); else this.zona(22, y, W - 44, h, () => this.fallo()); y += h + (s.junto ? 0 : 16);
    });
    if (s.n) y += parrafo(g, s.n, 46, y + 26, 21, '#8a8a96', W - 92); this.clave = [20, 84, W - 40, Math.max(420, y - 40)];
  }
  /* Chrome en la página de la versión en GitHub: el archivo se descarga tocando su nombre */
  web(g, s) {
    const W = this.W; g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, this.H); g.fillStyle = '#1d1d22'; g.fillRect(0, 0, W, 132);
    pinta(g, 20, 68, W - 116, 50, 25, '#303037'); icono(g, 'candado', 46, 93, 22, '#c9c9d2'); texto(g, s.url, 66, 94, 20, '#e4e4ea', { max: W - 200, min: 20 }); g.strokeStyle = '#e4e4ea'; g.lineWidth = 2.4; caja(g, W - 82, 81, 25, 25, 7); g.stroke(); texto(g, '1', W - 69.5, 94, 15, '#e4e4ea', { p: 700, al: 'center' }); icono(g, 'puntos', W - 32, 93, 27, '#e4e4ea');
    icono(g, 'caja', 48, 176, 34, '#9aa4b2'); texto(g, 'N1x0321 / Nsound', 76, 177, 24, '#7cb7ff', { p: 600 }); texto(g, s.v, 32, 240, 34, '#f0f3f8', { p: 700, max: W - 200 }); const a = g.measureText(s.v).width; if (a < W - 230) { g.strokeStyle = '#b9862c'; g.lineWidth = 1.6; caja(g, 32 + a + 18, 223, 124, 34, 17); g.stroke(); texto(g, 'Pre-release', 32 + a + 80, 241, 18, '#e0a83c', { p: 600, al: 'center' }); }
    g.fillStyle = '#e8ecf4'; g.beginPath(); g.moveTo(34, 300); g.lineTo(50, 300); g.lineTo(42, 310); g.fill(); texto(g, 'Assets', 62, 305, 25, '#f0f3f8', { p: 700 }); pinta(g, 156, 290, 44, 30, 15, '#2b313b'); texto(g, String(s.n), 178, 306, 18, '#dfe4ec', { p: 600, al: 'center' });
    const h = 100, y0 = 340; g.strokeStyle = '#30363d'; g.lineWidth = 1.5; caja(g, 22, y0, W - 44, s.rows.length * h, 14); g.stroke();
    s.rows.forEach((r, i) => { const y = y0 + i * h; if (i) { g.fillStyle = '#30363d'; g.fillRect(22, y, W - 44, 1.5); } icono(g, 'caja', 50, y + 38, 26, '#8b949e'); texto(g, r[0], 74, y + 39, 22, '#7cb7ff', { p: 500, max: W - 130 }); texto(g, r[1], 74, y + 72, 18, '#8b949e'); if (r[2]) this.meta(30, y + 7, W - 60, h - 14, 14); else this.zona(22, y, W - 44, h, () => this.fallo()); });
    this.clave = [10, 60, W - 20, 600];
  }
  notificacion(g, s) {
    this.tapiz(g, .3); const W = this.W; g.fillStyle = 'rgba(8,8,14,.5)'; g.fillRect(0, 0, W, this.H); texto(g, '20:38', 32, 118, 46, '#fff', { p: 600 }); texto(g, 'lunes, 28 de diciembre', 34, 160, 20, '#d5d5e0');
    this.vidrio(g, 16, 196, W - 32, 142, 40, 'rgba(48,48,56,.86)', .24); pinta(g, 42, 222, 52, 52, 17, '#3f7df0'); icono(g, 'baja', 68, 247, 30, '#fff', 2.2);
    texto(g, s.app + ' · ahora', 112, 226, 19, '#b9b9c6'); texto(g, s.b, 112, 260, 24, '#fff', { p: 700, max: W - 156 }); texto(g, s.p, 112, 298, 21, '#cfcfda', { max: W - 156 }); this.meta(20, 200, W - 40, 134, 36);
    texto(g, 'Ajustes de notificaciones', 34, 378, 19, '#c9c9d4', { p: 600 }); texto(g, 'Borrar', W - 34, 378, 19, '#c9c9d4', { p: 600, al: 'right' }); this.clave = [10, 80, W - 20, 340];
  }
  inicio(g) {
    this.tapiz(g, .16); const W = this.W, H = this.H, s = 92, gap = (W - 4 * s) / 5, R = this.ios ? 26 : 34;
    APPS.forEach(([a, c], i) => { const x = gap + (i % 4) * (s + gap), y = 128 + Math.floor(i / 4) * 156, n = !c; if (n) logo(g, x, y, s, R); else app(g, x, y, s, R, c); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 7; texto(g, a, x + s / 2, y + s + 21, 19, '#fff', { p: n ? 700 : 500, al: 'center' }); g.shadowBlur = 0; if (n) this.meta(x, y, s, s, R); }); this.clave = [20, 100, W - 40, 520];
    if (this.ios) { this.vidrio(g, W / 2 - 62, H - 204, 124, 40, 20, 'rgba(255,255,255,.14)'); icono(g, 'lupa', W / 2 - 36, H - 184, 19, '#fff', 2.4); texto(g, 'Buscar', W / 2 + 10, H - 183, 19, '#fff', { p: 600, al: 'center' }); this.vidrio(g, 20, H - 148, W - 40, 122, 50, 'rgba(255,255,255,.15)', .5); }
    BASE.forEach((c, i) => app(g, gap + i * (s + gap), H - 133, s, R, c));
  }
}

/* ---------- Ordenadores ---------- */
const GRIS = '#23242c', AZUL = '#0a84ff';
export class Ordenador extends Pantalla {
  constructor(tipo, s) { super(tipo, 1280, tipo === 'mac' ? 800 : 720, s); this.mac = tipo === 'mac'; this.fondo = this.mac ? 'mansion' : 'tokyo'; }
  vidrio(g, x, y, w, h, r, tinte, filo) { cristal(g, this.fondo, this.W, this.H, x, y, w, h, r, tinte, filo); }
  tapiz(g, osc) { cubre(g, this.fondo, 0, 0, this.W, this.H); if (osc) { g.fillStyle = `rgba(6,7,16,${osc})`; g.fillRect(0, 0, this.W, this.H); } }
  marco(g) {
    const W = this.W, H = this.H;
    if (this.mac) { // macOS 26: barra de menús transparente y Dock de cristal
      const d = g.createLinearGradient(0, 0, 0, 34); d.addColorStop(0, 'rgba(4,5,12,.6)'); d.addColorStop(1, 'rgba(4,5,12,0)'); g.fillStyle = d; g.fillRect(0, 0, W, 34); texto(g, this.paso?.menu || 'Nsound', 24, 15, 15, '#fff', { p: 700 }); let x = 24 + g.measureText(this.paso?.menu || 'Nsound').width + 24; for (const n of ['Archivo', 'Edición', 'Visualización', 'Ventana', 'Ayuda']) { texto(g, n, x, 15, 15, '#fff'); x += g.measureText(n).width + 24; }
      texto(g, 'lun 28 dic  20:38', W - 20, 15, 15, '#fff', { p: 500, al: 'right' }); icono(g, 'wifi', W - 172, 15, 19, '#fff', 2.2); icono(g, 'bateria', W - 204, 15, 21, '#fff', 2);
      const s = 50, L = [['#6fc0ff', '#1f6ff0', 'carpeta'], ['#7fd6ff', '#2f86f2', 'globo'], ['#6be36f', '#1fae3c', 'mensaje'], ['#ffd76a', '#f08a3c', 'foto'], null, ['#ffe08a', '#e9b32f', 'texto', '#5a4310'], ['#a3a7b3', '#5f636e', 'ajustes'], ['#3a3c46', '#15161b', 'chip']], dw = L.length * (s + 12) + 12, dx = (W - dw) / 2; this.vidrio(g, dx, H - 76, dw, 68, 26, 'rgba(255,255,255,.13)', .5); L.forEach((c, i) => { const ix = dx + 12 + i * (s + 12); if (c) app(g, ix, H - 67, s, 14, c); else logo(g, ix, H - 67, s, 14); });
    } else { // Windows 11
      this.vidrio(g, 0, H - 48, W, 50, 0, 'rgba(26,28,40,.8)', .14); const n = 6, x = W / 2 - (44 + 190 + n * 42) / 2, d = g.createLinearGradient(0, H - 36, 0, H - 12); d.addColorStop(0, '#7fdcff'); d.addColorStop(1, '#1c8ff0'); g.fillStyle = d; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => g.fillRect(x + a * 12.5, H - 36 + b * 12.5, 11, 11));
      pinta(g, x + 40, H - 40, 176, 32, 16, 'rgba(255,255,255,.1)'); icono(g, 'lupa', x + 60, H - 24, 17, '#e4e6ee', 2.2); texto(g, 'Buscar', x + 78, H - 23, 15, '#c9ccd8');
      [['#ffd76a', '#e8a02c', 'carpeta', '#6a4300'], ['#7fd6ff', '#2f86f2', 'globo'], ['#8f7bff', '#5a46d8', 'foto'], ['#a3a7b3', '#5f636e', 'ajustes'], null].forEach((c, i) => { const ix = x + 230 + i * 42; if (c) app(g, ix, H - 39, 30, 7, c); else { logo(g, ix, H - 39, 30, 7); pinta(g, ix + 8, H - 5, 14, 3, 1.5, ROJO); } });
      texto(g, '20:38', W - 18, H - 32, 14, '#fff', { al: 'right' }); texto(g, '28/12/2026', W - 18, H - 14, 14, '#fff', { al: 'right' }); icono(g, 'wifi', W - 146, H - 23, 18, '#fff', 2); icono(g, 'voz', W - 122, H - 23, 18, '#fff', 2); icono(g, 'bateria', W - 172, H - 23, 19, '#fff', 1.8);
    }
  }
  ventana(g, x, y, w, h, tit, c = '#1b1c23') {
    const r = this.mac ? 24 : 9, th = 42; g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 46; g.shadowOffsetY = 16; pinta(g, x, y, w, h, r, c); g.restore(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; caja(g, x + .5, y + .5, w - 1, h - 1, r); g.stroke();
    if (this.mac) { ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(x + 28 + i * 23, y + 23, 7.5, 0, 7); g.fill(); }); if (tit) texto(g, tit, x + w / 2, y + 24, 16, '#e8e9f0', { p: 600, al: 'center' }); }
    else { if (tit) texto(g, tit, x + 18, y + 22, 15, '#e6e7ee'); this.cruces(g, x + w, y); } return th;
  }
  cruces(g, a, y, c = '#e6e7ee') { g.strokeStyle = c; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a - 122, y + 21); g.lineTo(a - 111, y + 21); g.stroke(); caja(g, a - 76, y + 16, 10.5, 10.5, 2); g.stroke(); icono(g, 'cerrar', a - 25, y + 21, 19, c, 1.7); }
  recorta(g, x, y, w, h, r, fn) { g.save(); caja(g, x, y, w, h, r); g.clip(); fn(); g.restore(); }
  boton(g, x, y, w, h, s, si, o = {}) { const r = o.r ?? (this.mac ? h / 2 : 5); pinta(g, x, y, w, h, r, si ? (o.c || AZUL) : (o.c2 || 'rgba(255,255,255,.13)')); if (o.filo) { g.strokeStyle = o.filo; g.lineWidth = 1.5; caja(g, x, y, w, h, r); g.stroke(); } texto(g, s, x + w / 2, y + h / 2 + 1, o.t || 18, si ? (o.i || '#fff') : (o.i2 || '#fff'), { p: 600, al: 'center', max: w - 18 }); if (si) this.meta(x, y, w, h, r); else this.zona(x, y, w, h, () => this.fallo()); }
  tapa(g, a = .3) { if (a) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, this.W, this.H); } this.zona(0, 0, this.W, this.H, () => this.fallo()); }
  pintar(g) {
    const s = this.paso || { k: 'play' };
    if (s.k === 'play' || s.k === 'desk') { this.tapiz(g, .1); this.escritorio(g, s.k === 'desk' && s); this.marco(g); return; }
    this.tapiz(g, .14); this.marco(g);
    ({ web: () => this.web(g, s), sitio: () => this.sitio(g, s), baja: () => { this.web(g, s, 1); this.descarga(g, s); }, smart: () => this.smart(g, s), inst: () => this.asistente(g, s), dlg: () => this.avisoMac(g, s), acerca: () => this.acerca(g), sl: () => this.sideloadly(g, s), dmg: () => this.dmg(g), sys: () => this.sistema(g), term: () => this.terminal(g) })[s.k]();
  }
  /* Marco del navegador. Devuelve dónde empieza la página. */
  navegador(g, s, w, h) {
    const x = (this.W - w) / 2, y = this.mac ? 44 : 16, e = this.estrecha; this.ventana(g, x, y, w, h, '', '#1f2129');
    if (this.mac) { pinta(g, x + w * .24, y + 8, w * .52, 32, 16, '#2e3039'); texto(g, s.url, x + w / 2, y + 25, 15, '#e4e6ee', { al: 'center', max: w * .46 }); }
    else { pinta(g, x + 10, y + 7, e ? 200 : 250, 36, 9, '#33363f'); icono(g, 'globo', x + 30, y + 24, 17, '#c9ccd6'); texto(g, s.k === 'sitio' ? 'Sideloadly' : 'Releases · Nsound', x + 46, y + 25, 14, '#e8eaf0', { max: e ? 150 : 196 }); }
    const by = y + (this.mac ? 48 : 43), bh = this.mac ? 0 : 46; if (!this.mac) { g.fillStyle = '#33363f'; g.fillRect(x, by, w, bh); icono(g, 'atras', x + 26, by + 23, 20, '#c9ccd6'); pinta(g, x + 50, by + 7, w - 100, 32, 16, '#23252d'); icono(g, 'candado', x + 70, by + 23, 16, '#aeb2be'); texto(g, s.url, x + 86, by + 24, 16, '#e4e6ee', { max: w - 200 }); icono(g, 'puntos', x + w - 26, by + 23, 21, '#c9ccd6'); }
    return [x, by + bh, h - (by + bh - y), y];
  }
  /* Página de la versión en GitHub: el archivo se descarga pulsando su nombre. En pantallas pequeñas la ventana es más estrecha, para que se lea. */
  web(g, s, quieto) {
    const e = this.estrecha, w = e ? 640 : 1100, h = this.mac ? 664 : 640, [x, y, ph] = this.navegador(g, s, w, h), r = this.mac ? 24 : 9; this.recorta(g, x, y - 20, w, ph + 20, r, () => { g.fillStyle = '#0d1117'; g.fillRect(x, y, w, ph); });
    const m = e ? 28 : 56, X = x + m, cw = w - 2 * m; icono(g, 'caja', X + 12, y + 32, 26, '#9aa4b2'); texto(g, 'N1x0321 / Nsound', X + 34, y + 33, 19, '#7cb7ff', { p: 600 }); texto(g, s.v, X, y + 84, e ? 30 : 32, '#f0f3f8', { p: 700 }); const a = g.measureText(s.v).width; g.strokeStyle = '#b9862c'; g.lineWidth = 1.5; caja(g, X + a + 16, y + 69, 108, 30, 15); g.stroke(); texto(g, 'Pre-release', X + a + 70, y + 85, 15, '#e0a83c', { p: 600, al: 'center' });
    g.fillStyle = '#e8ecf4'; g.beginPath(); g.moveTo(X + 2, y + 136); g.lineTo(X + 16, y + 136); g.lineTo(X + 9, y + 145); g.fill(); texto(g, 'Assets', X + 28, y + 141, 21, '#f0f3f8', { p: 700 }); pinta(g, X + 106, y + 128, 38, 26, 13, '#2b313b'); texto(g, String(s.n), X + 125, y + 142, 15, '#dfe4ec', { p: 600, al: 'center' });
    const f = e ? 88 : 62, y0 = y + 170; g.strokeStyle = '#30363d'; g.lineWidth = 1.5; caja(g, X, y0, cw, s.rows.length * f, 10); g.stroke();
    s.rows.forEach((q, i) => {
      const yy = y0 + i * f; if (i) { g.fillStyle = '#30363d'; g.fillRect(X, yy, cw, 1.5); } icono(g, 'caja', X + 26, yy + (e ? 32 : f / 2), 22, '#8b949e'); texto(g, q[0], X + 48, yy + (e ? 33 : f / 2 + 1), e ? 24 : 19, '#7cb7ff', { p: 500, max: cw - (e ? 64 : 200) }); const tw = Math.min(g.measureText(q[0]).width, cw - (e ? 64 : 200));
      if (e) texto(g, q[1], X + 48, yy + 65, 17, '#8b949e'); else texto(g, q[1], X + cw - 22, yy + f / 2 + 1, 16, '#8b949e', { al: 'right' });
      if (quieto) return; if (q[2]) { if (e) this.meta(X + 6, yy + 6, cw - 12, f - 12, 8); else this.meta(X + 10, yy + 9, tw + 54, f - 18, 8); } else this.zona(X, yy, cw, f, () => this.fallo());
    });
    this.clave = e ? [x, y, w, 170 + s.rows.length * f + 24] : [x + 20, y, w - 40, 430];
  }
  sitio(g, s) {
    const e = this.estrecha, w = e ? 640 : 1100, [x, y, ph] = this.navegador(g, s, w, 640); this.recorta(g, x, y - 20, w, ph + 20, 9, () => { const d = g.createLinearGradient(0, y, 0, y + ph); d.addColorStop(0, '#f7f8fc'); d.addColorStop(1, '#e6ebf7'); g.fillStyle = d; g.fillRect(x, y, w, ph); }); const cx = this.W / 2;
    texto(g, 'Sideloadly', cx, y + 92, 54, '#1a2238', { p: 800, al: 'center' }); texto(g, 'Instala archivos .ipa en tu iPhone desde el ordenador', cx, y + 150, e ? 21 : 23, '#4d5872', { al: 'center', max: w - 60 });
    const bw = e ? 420 : 340, col = !e; s.bt.forEach((b, i) => { const bx = col ? cx - bw - 14 + i * (bw + 28) : cx - bw / 2, yy = y + 214 + (col ? 0 : i * 88); this.boton(g, bx, yy, bw, 68, b[0], !!b[1], { r: 16, c: '#2d6cdf', c2: '#fff', i2: '#1f3a78', filo: '#2d6cdf', t: 23 }); }); this.clave = [cx - 300, y + 40, 600, 380];
  }
  descarga(g, s) {
    const w = 510, x = this.estrecha ? (this.W - w) / 2 + 60 : 1160 - w, y = 96, h = 262; this.zonas = []; this.tapa(g, 0); this.clave = [x - 20, y - 60, w + 40, 360]; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 36; pinta(g, x, y, w, h, 10, '#2b2d36'); g.restore(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; caja(g, x + .5, y + .5, w - 1, h - 1, 10); g.stroke();
    texto(g, 'Descargas', x + 24, y + 34, 20, '#fff', { p: 700 }); icono(g, 'carpeta', x + w - 74, y + 33, 21, '#c9ccd6'); icono(g, 'puntos', x + w - 34, y + 33, 21, '#c9ccd6'); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, y + 60, w, 1); icono(g, 'escudo', x + 42, y + 102, 34, '#f4b740'); parrafo(g, s.p, x + 74, y + 86, 18, '#e2e3ea', w - 104); this.boton(g, x + 74, y + h - 62, 160, 42, s.bt[0], false, { r: 6 }); this.boton(g, x + 250, y + h - 62, 180, 42, s.bt[1], true, { c: '#4c8dff', r: 6 });
  }
  smart(g, s) {
    const w = 640, h = 440, x = (this.W - w) / 2, y = 96; this.clave = [x, y, w, h]; this.tapa(g, .4); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; pinta(g, x, y, w, h, 2, '#0a5dad'); g.restore(); icono(g, 'cerrar', x + w - 30, y + 30, 24, '#fff', 1.6); texto(g, 'Windows protegió su PC', x + 40, y + 66, 34, '#fff'); const a = parrafo(g, s.p, x + 40, y + 124, 19, '#eef5ff', w - 80, { lh: 28 });
    if (!s.fin) { texto(g, 'Más información', x + 40, y + 150 + a, 20, '#fff', { p: 600 }); const m = g.measureText('Más información').width; g.fillStyle = '#fff'; g.fillRect(x + 40, y + 162 + a, m, 1.5); this.meta(x + 32, y + 132 + a, m + 16, 38, 6); }
    else { texto(g, 'Aplicación:   ' + s.fin, x + 40, y + 154 + a, 18, '#fff', { max: w - 80 }); texto(g, 'Editor:   Editor desconocido', x + 40, y + 186 + a, 18, '#fff'); this.boton(g, x + 176, y + h - 74, 262, 44, 'Ejecutar de todas formas', true, { c: 'rgba(255,255,255,.12)', r: 2, filo: '#fff' }); }
    this.boton(g, x + w - 182, y + h - 74, 142, 44, 'No ejecutar', false, { c2: 'rgba(255,255,255,.12)', r: 2, filo: '#fff' });
  }
  /* El instalador de Nsound (windows/installer/nsound.iss), con sus colores, sus textos y su imagen */
  asistente(g, s) {
    const w = 800, h = 520, x = (this.W - w) / 2, y = 72, F = '#161a1c', P = '#262a2e', T = '#eef0f5', S = '#bcc4d6', R = '#ff2a4d', pie = h - 74; this.clave = [x, y, w, h]; this.tapa(g, .2); this.ventana(g, x, y, w, h, `Instalar - Nsound ${s.v}`, F); const Y = y + 42;
    if (s.fase !== 'novedades' && s.fase !== 'listo') {
      if (IMG.instalador) this.recorta(g, x + 1, Y, 214, pie - 42, 0, () => g.drawImage(IMG.instalador, x + 1, Y, 214, 214 / 328 * 628)); else { g.fillStyle = '#1c2436'; g.fillRect(x + 1, Y, 214, pie - 42); logo(g, x + 62, Y + 90, 90); carga('instalador', 'app/instalador.webp').then(() => { this.sucia = true; }); }
      const X = x + 246, cw = w - 280, fin = s.fase === 'fin'; let yy = Y + 44; for (const l of lineas(g, fin ? 'Nsound está instalada' : 'Te damos la bienvenida a Nsound', 29, cw, 600)) { texto(g, l, X, yy, 29, T, { p: 600 }); yy += 38; } yy += 14;
      for (const t of fin ? ['Ya puedes empezar a escuchar. Se actualizará sola cuando haya una versión nueva.'] : ['Música y vídeos gratis, sin cuentas ni suscripciones.', '•  Ecualizador y reproducción en segundo plano', '•  Sin permisos de administrador', '•  Tu biblioteca se conserva al actualizar', `Versión ${s.v}. Pulsa Siguiente para continuar.`]) yy += parrafo(g, t, X, yy, 18, S, cw, { lh: 26 }) + (t[0] === '•' ? 4 : 14);
    } else {
      const nov = s.fase === 'novedades'; texto(g, nov ? 'Novedades de Nsound' : 'Listo para instalar', x + 34, Y + 30, 20, T, { p: 700 }); texto(g, nov ? 'Lo más nuevo, antes de instalar' : 'Ya está todo preparado para instalar Nsound en tu PC', x + 34, Y + 56, 16, S); logo(g, x + w - 82, Y + 14, 54, 6);
      if (nov) [['Estilos que se adaptan', 'Colores claros u oscuros según tu equipo.'], ['Álbumes y radios con lista', 'Abre uno y elige tú la canción.'], ['Cola con fotos y menú', 'Cada canción con su portada y opciones.'], ['Letras y ecualizador', 'Sigue la letra y ajusta los graves y agudos.'], ['Se actualiza sola', 'Se instala encima, sin tocar tu biblioteca.'], ['Sin cuentas ni suscripciones', 'Música y vídeos gratis.']].forEach(([a, b], i) => { const cw = (w - 80) / 2, cx = x + 34 + (i % 2) * (cw + 12), cy = Y + 92 + Math.floor(i / 2) * 100; g.fillStyle = P; g.fillRect(cx, cy, cw, 90); g.fillStyle = R; g.fillRect(cx, cy, 5, 90); texto(g, a, cx + 20, cy + 22, 17, T, { p: 700 }); parrafo(g, b, cx + 20, cy + 48, 16, S, cw - 34, { lh: 22 }); });
      else { parrafo(g, 'Pulsa Instalar para continuar, o Atrás si quieres revisar o cambiar algo.', x + 34, Y + 104, 18, S, w - 68); pinta(g, x + 34, Y + 136, w - 68, 216, 0, '#2c3238'); [['Carpeta de destino:', T], ['      AppData\\Local\\Programs\\Nsound', S], ['Tareas adicionales:', T], ['      Crear un icono en el escritorio', S]].forEach(([t, c], i) => texto(g, t, x + 52, Y + 164 + i * 30 + (i > 1 ? 12 : 0), 17, c)); }
    }
    const by = y + h - 54, B = (bx, t, si) => this.boton(g, bx, by, si && t.length > 10 ? 140 : 112, 36, t, si, { c: R, c2: P, r: 0, t: 16 }); if (s.fase === 'fin') B(x + w - 166, 'Abrir Nsound', true); else { if (s.fase !== 'hola') B(x + w - 388, 'Atrás'); B(x + w - 268, s.fase === 'listo' ? 'Instalar' : 'Siguiente', true); B(x + w - 142, 'Cancelar'); }
  }
  /* macOS 26: aviso de cristal, texto a la izquierda y botones en cápsula */
  avisoMac(g, s) {
    const w = 440, m = 30, T = lineas(g, s.b, 21, w - 2 * m, 700), L = lineas(g, s.p, 17, w - 2 * m), h = 108 + T.length * 27 + 8 + L.length * 24 + 20 + s.bt.length * 52 + 16, x = (this.W - w) / 2, y = (this.H - h) / 2 - 24; this.clave = [x - 40, y, w + 80, h]; this.tapa(g, .3); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 50; g.shadowOffsetY = 14; pinta(g, x, y, w, h, 34, GRIS); g.restore(); this.vidrio(g, x, y, w, h, 34, 'rgba(38,39,48,.86)', .5);
    logo(g, x + m, y + 26, 62, 16); T.forEach((l, i) => texto(g, l, x + m, y + 118 + i * 27, 21, '#fff', { p: 700 })); L.forEach((l, i) => texto(g, l, x + m, y + 126 + T.length * 27 + i * 24, 17, '#d3d5de')); s.bt.forEach((b, i) => this.boton(g, x + 24, y + h - 18 - (s.bt.length - i) * 52, w - 48, 44, b[0], !!b[1]));
  }
  acerca(g) {
    const w = 440, h = 520, x = (this.W - w) / 2, y = 104; this.clave = [x - 30, y, w + 60, h]; this.tapa(g, .16); this.ventana(g, x, y, w, h, '', GRIS); const c = this.W / 2; g.strokeStyle = '#d9dbe3'; g.lineWidth = 4; caja(g, c - 78, y + 62, 156, 100, 10); g.stroke(); this.recorta(g, c - 74, y + 66, 148, 92, 7, () => cubre(g, 'mansion', c - 74, y + 66, 148, 92)); pinta(g, c - 104, y + 164, 208, 9, 5, '#d9dbe3');
    texto(g, 'MacBook Pro', c, y + 218, 28, '#fff', { p: 700, al: 'center' }); [['Chip', 'Apple M3'], ['Memoria', '16 GB'], ['macOS', 'Tahoe 26']].forEach(([a, b], i) => { const yy = y + 278 + i * 46; texto(g, a, c - 16, yy, 19, '#a9acb8', { al: 'right' }); texto(g, b, c + 8, yy, 19, '#fff', { p: 600 }); }); this.meta(c - 116, y + 258, 246, 40, 12); this.boton(g, c - 98, y + h - 80, 196, 42, 'Más información…', false);
  }
  sideloadly(g, s) {
    const w = 760, h = 560, x = (this.W - w) / 2, y = 44, G = '#3b3f4a'; this.clave = [x, y, w, h]; this.tapa(g, .1); this.ventana(g, x, y, w, h, 'Sideloadly', '#262932');
    pinta(g, x + 34, y + 74, 168, 168, 18, '#30343f'); g.setLineDash([9, 8]); g.strokeStyle = '#6d7486'; g.lineWidth = 2; caja(g, x + 34, y + 74, 168, 168, 18); g.stroke(); g.setLineDash([]); logo(g, x + 78, y + 96, 80); texto(g, '.ipa', x + 118, y + 210, 22, '#fff', { p: 700, al: 'center' });
    const campo = (n, v, yy) => { texto(g, n, x + 232, yy, 16, '#a9afbe', { p: 600 }); pinta(g, x + 232, yy + 16, w - 266, 46, 7, G); texto(g, v, x + 250, yy + 40, 18, '#fff', { max: w - 306 }); }; campo('Dispositivo', 'iPhone · conectado por USB', y + 84); campo('Tu Apple ID', 'tu@correo.com', y + 180);
    texto(g, 'Archivo', x + 34, y + 282, 16, '#a9afbe', { p: 600 }); pinta(g, x + 34, y + 298, w - 68, 46, 7, G); texto(g, s.ipa, x + 52, y + 322, 18, '#fff', { max: w - 110 }); texto(g, 'Al pulsar Start te pedirá la contraseña de tu Apple ID.', x + w / 2, y + 384, 17, '#b7bccb', { al: 'center' }); this.boton(g, x + w / 2 - 120, y + 412, 240, 60, 'Start', true, { c: '#2d6cdf', r: 10, t: 24 }); pinta(g, x + 34, y + 502, w - 68, 12, 6, G); texto(g, 'Listo para empezar', x + 34, y + 534, 15, '#a9afbe');
  }
  dmg(g) {
    const w = 700, h = 430, x = (this.W - w) / 2, y = 130; this.clave = [x, y, w, h]; this.tapa(g, 0); this.ventana(g, x, y, w, h, `Nsound`, '#24252d'); logo(g, x + 104, y + 120, 136, 32); const d = g.createLinearGradient(0, y + 130, 0, y + 250); d.addColorStop(0, '#7cc4ff'); d.addColorStop(1, '#3b8df5'); pinta(g, x + w - 244, y + 126, 62, 26, 9, '#4f9cf5'); pinta(g, x + w - 244, y + 140, 144, 108, 16, d); texto(g, 'A', x + w - 172, y + 196, 46, '#e8f4ff', { p: 700, al: 'center' });
    texto(g, 'Nsound', x + 172, y + 288, 19, '#fff', { p: 600, al: 'center' }); texto(g, 'Aplicaciones', x + w - 172, y + 288, 19, '#fff', { p: 600, al: 'center' }); g.strokeStyle = '#9a9dab'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 282, y + 194); g.lineTo(x + w - 296, y + 194); g.moveTo(x + w - 318, y + 174); g.lineTo(x + w - 296, y + 194); g.lineTo(x + w - 318, y + 214); g.stroke(); texto(g, 'Arrastra el icono a la carpeta (aquí basta con tocarlo)', x + w / 2, y + h - 44, 17, '#b4b7c4', { al: 'center' }); this.meta(x + 104, y + 120, 136, 136, 32);
  }
  sistema(g) {
    const w = 900, h = 560, x = (this.W - w) / 2, y = 76; this.clave = [x + 266, y + 20, w - 270, 410]; this.tapa(g, 0); this.ventana(g, x, y, w, h, '', '#1d1e25'); this.vidrio(g, x + 10, y + 10, 246, h - 20, 18, 'rgba(48,50,62,.82)', .3); ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(x + 32 + i * 22, y + 34, 7, 0, 7); g.fill(); });
    pinta(g, x + 24, y + 58, 218, 34, 17, 'rgba(255,255,255,.09)'); icono(g, 'lupa', x + 44, y + 75, 17, '#c9ccd6', 2); texto(g, 'Buscar', x + 60, y + 76, 15, '#b4b7c4'); [['Wi-Fi', '#6fc0ff', '#1f6ff0', 'wifi'], ['General', '#a3a7b3', '#5f636e', 'ajustes'], ['Aspecto', '#8d93ff', '#5a46d8', 'pincel'], ['Privacidad y seguridad', '#6fa8ff', '#2a62e0', 'mano'], ['Sonido', '#ff9ab0', '#ef4468', 'voz'], ['Batería', '#7fe089', '#27a546', 'bateria']].forEach(([n, a, b, k], i) => { const yy = y + 108 + i * 46; if (i === 3) pinta(g, x + 18, yy, 230, 40, 12, AZUL); app(g, x + 28, yy + 7, 26, 7, [a, b, k]); texto(g, n, x + 64, yy + 21, 16, '#fff', { p: 500, max: 176 }); });
    texto(g, 'Privacidad y seguridad', x + 290, y + 40, 21, '#fff', { p: 700 }); texto(g, 'Seguridad', x + 292, y + 96, 18, '#fff', { p: 700 }); pinta(g, x + 282, y + 118, w - 308, 72, 18, '#2a2b34'); texto(g, 'Permitir aplicaciones de', x + 304, y + 155, 17, '#fff', { max: 220 }); texto(g, 'App Store y desarrolladores conocidos', x + w - 46, y + 155, 15, '#b4b7c4', { al: 'right', max: 280 });
    pinta(g, x + 282, y + 206, w - 308, 196, 18, '#2a2b34'); let yy = y + 238; yy += parrafo(g, 'Se ha bloqueado «Nsound» para proteger el Mac.', x + 304, yy, 18, '#fff', w - 356, { p: 600 }) + 8; parrafo(g, 'Apple no ha podido comprobar que esté libre de software malicioso.', x + 304, yy, 16, '#b4b7c4', w - 356); this.boton(g, x + w - 238, y + 342, 190, 42, 'Abrir igualmente', true);
  }
  terminal(g) { const w = 820, h = 420, x = (this.W - w) / 2, y = 130; this.clave = [x, y, w, h]; this.tapa(g, 0); this.ventana(g, x, y, w, h, 'tu — -zsh — 80×24', '#15161b'); texto(g, 'tu@MacBook-Pro ~ %', x + 30, y + 84, 20, '#9aa4b2', { f: MONO }); texto(g, 'xattr -cr /Applications/Nsound.app', x + 30, y + 120, 24, '#7ee787', { f: MONO, max: w - 60 }); const c = Math.min(g.measureText('xattr -cr /Applications/Nsound.app').width, w - 60); pinta(g, x + 36 + c, y + 107, 12, 26, 1, '#c9d1d9'); this.boton(g, x + w - 230, y + h - 78, 196, 48, 'Pulsar Intro', true); }
  /* Nsound abierta en el escritorio. `aviso`: hay una versión nueva. */
  escritorio(g, aviso) {
    const mac = this.mac, th = mac ? 34 : 0, w = mac ? 1100 : 1180, ph = mac ? w * 733 / 1240 : w * 800 / 1520, h = ph + th, x = (this.W - w) / 2, y = mac ? 36 : (this.H - 48 - h) / 2; this.ventana(g, x, y, w, h, mac ? 'Nsound' : '', '#15161d');
    if (mac) { g.fillStyle = '#23242b'; this.recorta(g, x, y, w, 60, 24, () => g.fillRect(x, y, w, th)); ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(x + 26 + i * 22, y + th / 2, 7, 0, 7); g.fill(); }); texto(g, 'Nsound', this.W / 2, y + th / 2 + 1, 15, '#e8e9f0', { p: 600, al: 'center' }); }
    g.save(); g.beginPath(); const r = mac ? 20 : 9; g.moveTo(x, y + th); if (mac) g.lineTo(x + w, y + th); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + r, r); } g.arcTo(x + w, y + h, x + w - r, y + h, r); g.arcTo(x, y + h, x, y + h - r, r); if (mac) g.lineTo(x, y + th); else g.arcTo(x, y, x + r, y, r); g.closePath(); g.clip(); this.nsound(g, x, y + th, w, ph, !!aviso); g.restore();
    if (!aviso) return; this.tapa(g, 0); const e = this.estrecha ? 1.5 : 1, bw = 560 * e, bh = 50 * e, bx = x + 26, by = y + 76; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26; pinta(g, bx, by, bw, bh, 12, '#261a22'); g.restore(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; caja(g, bx + .5, by + .5, bw - 1, bh - 1, 12); g.stroke();
    texto(g, 'Hay una versión nueva', bx + 20 * e, by + bh / 2 + 1, 18 * e, '#fff', { p: 600 }); texto(g, 'Actualizar ahora', bx + bw - 146 * e, by + bh / 2 + 1, 18 * e, '#ff6e80', { p: 700, al: 'center' }); icono(g, 'cerrar', bx + bw - 26 * e, by + bh / 2, 18 * e, '#d6d8e0', 1.8); this.meta(bx + bw - 232 * e, by + 7 * e, 172 * e, bh - 14 * e, 8); this.clave = [x, y + 20, 620 * e, 330 * e];
  }
}
