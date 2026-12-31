/* Pantallas de la guía: se dibujan en un lienzo que luego va sobre el aparato 3D.
   Son una recreación para orientar (no capturas): imitan el aviso real de cada sistema y resaltan lo que hay que pulsar. */

const UI = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const MONO = 'ui-monospace,Menlo,Consolas,monospace';
const ROJO = '#ff4d62', TINTA = '#1a060a';

/* Canciones de mentira, solo para que la app no salga vacía */
const TEMAS = [
  { t: 'Marea Alta', a: 'Los Faroles', d: 213, f: 'hq', x: .5 },
  { t: 'Cobre y Neón', a: 'Ana Vela', d: 187, f: 'medallo', x: .5 },
  { t: 'Domingo en Mute', a: 'Mar Adentro', d: 241, f: 'mansion', x: .3 },
  { t: 'Última Parada', a: 'Radio Ámbar', d: 198, f: 'tokyo', x: .5 },
];

const IMG = {};
/** Imágenes que usan las pantallas (fondos y logotipo). Si alguna no carga, se dibuja un degradado en su lugar. */
export function cargarImagenes(urls) {
  return Promise.all(Object.entries(urls).map(([k, u]) => new Promise((ok) => {
    const i = new Image(); i.decoding = 'async';
    i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => ok(); i.src = u;
  })));
}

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
function caratula(g, i, x, y, s, r) {
  const t = TEMAS[i]; g.save(); caja(g, x, y, s, s, r); g.clip(); cubre(g, t.f, x, y, s, s, t.x);
  const d = g.createLinearGradient(0, y + s * .4, 0, y + s); d.addColorStop(0, 'rgba(6,6,14,0)'); d.addColorStop(1, 'rgba(6,6,14,.86)'); g.fillStyle = d; g.fillRect(x, y, s, s);
  if (s > 90) texto(g, t.t, x + s * .07, y + s * .89, s * .095, '#fff', { p: 800, max: s * .86 });
  g.restore();
}
const min = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* Iconos de línea (24×24) */
const IC = {
  casa: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z', nota: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  video: 'M4 6h16v12H4zM10.5 9.5v5l4-2.5z', lista: 'M4 7h16M4 12h16M4 17h10', barras: 'M6 19v-6M12 19V5M18 19v-9', ajustes: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  corazon: 'M12 20S4 14.8 4 9.3C4 6.6 6 5 8 5c1.700 0 3.200 1 4 2.600C12.800 6 14.300 5 16 5c2 0 4 1.600 4 4.300C20 14.800 12 20 12 20z', mas: 'M12 5v14M5 12h14', abajo: 'M6 9l6 6 6-6',
  atras: 'M15 5l-7 7 7 7', lupa: 'M10.500 17a6.500 6.500 0 1 1 0-13 6.500 6.500 0 0 1 0 13zM15.500 15.500 20 20', azar: 'M4 7h3l9 10h4M4 17h3l2.500-2.800M13.500 9.800 16 7h4M18 5l2 2-2 2M18 15l2 2-2 2', repite: 'M5 11V9a2 2 0 0 1 2-2h12M17 5l2 2-2 2M19 13v2a2 2 0 0 1-2 2H5M7 19l-2-2 2-2',
  escudo: 'M12 3l7 3v5.500c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500V6z', baja: 'M12 4v11M7 10.500l5 5 5-5M5 20h14', cerrar: 'M6 6l12 12M18 6 6 18', check: 'M5 12.500 10 17 19 7', carpeta: 'M3.500 7h6l2 2h9v9.500h-17z',
};
const P2 = {}; const trazo = (k) => P2[k] || (P2[k] = new Path2D(IC[k]));
function icono(g, k, cx, cy, s, c, w = 1.9, lleno = false) { g.save(); g.translate(cx - s / 2, cy - s / 2); g.scale(s / 24, s / 24); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = c; if (lleno) g.fill(trazo(k)); g.stroke(trazo(k)); g.restore(); }
function play(g, cx, cy, r, c, tinta, on) {
  g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.fillStyle = tinta;
  if (on) { const a = r * .2, h = r * .74; pinta(g, cx - a * 1.75, cy - h / 2, a, h, a * .3, tinta); pinta(g, cx + a * .75, cy - h / 2, a, h, a * .3, tinta); }
  else { g.beginPath(); g.moveTo(cx - r * .27, cy - r * .42); g.lineTo(cx + r * .45, cy); g.lineTo(cx - r * .27, cy + r * .42); g.closePath(); g.fill(); }
}
function salto(g, cx, cy, s, d, c) { g.fillStyle = c; g.beginPath(); g.moveTo(cx + d * s * .5, cy); g.lineTo(cx - d * s * .4, cy - s * .6); g.lineTo(cx - d * s * .4, cy + s * .6); g.closePath(); g.fill(); g.fillRect(cx + d * s * .5 - (d < 0 ? 0 : s * .16), cy - s * .6, s * .16, s * 1.2); }

/* ---------- Base común ---------- */
class Pantalla {
  constructor(tipo, W, H, escala) {
    this.tipo = tipo; this.W = W; this.H = H; this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d');
    this.zonas = []; this.paso = null; this.ok = null; this.sucia = true; this.t = 0; this.idx = 0; this.pos = 41; this.sonando = false; this.aviso = 0; this.pin = 0; this.anillos = [];
    this.vista = 'inicio'; this.clave = null; this.quieta = matchMedia('(prefers-reduced-motion: reduce)').matches; this.escala(escala);
  }
  escala(s) { this.S = s; this.cv.width = Math.round(this.W * s); this.cv.height = Math.round(this.H * s); this.sucia = true; }
  poner(paso, ok) { this.paso = paso; this.ok = ok; this.pin = 0; this.aviso = 0; this.sonando = false; this.vista = 'inicio'; this.sucia = true; }
  zona(x, y, w, h, fn) { this.zonas.push({ x, y, w, h, fn }); }
  /** Zona que hay que pulsar: lleva el anillo que late y, al tocarla, pasa al siguiente paso. */
  meta(x, y, w, h, r, fn) { if (this.paso?.libre) { if (fn) this.zona(x, y, w, h, fn); return; } this.anillos.push([x, y, w, h, r]); this.zona(x - 6, y - 6, w + 12, h + 12, fn || (() => this.ok && this.ok())); }
  fallo() { this.aviso = 1.6; }
  toca(px, py) {
    for (let i = this.zonas.length - 1; i >= 0; i--) { const z = this.zonas[i]; if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) { z.fn(px, py); this.sucia = true; return true; } }
    if (this.anillos.length) this.fallo(); this.sucia = true; return false;
  }
  sobre(px, py) { return this.zonas.some((z) => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h); }
  avanza(dt) {
    this.t += dt; if (this.aviso > 0) { this.aviso -= dt; this.sucia = true; }
    if (this.sonando) { this.pos += dt; if (this.pos >= TEMAS[this.idx].d) this.otra(1); }
  }
  /** ¿Hay algo moviéndose en la pantalla? (el anillo que late o la canción que avanza) */
  viva() { return !this.quieta && (this.anillos.length > 0 || this.sonando || this.aviso > 0); }
  otra(d) { this.idx = (this.idx + d + TEMAS.length) % TEMAS.length; this.pos = 0; }
  dibuja() {
    const g = this.g; g.setTransform(this.S, 0, 0, this.S, 0, 0); this.zonas = []; this.anillos = []; this.clave = null; g.globalAlpha = 1; g.clearRect(0, 0, this.W, this.H);
    this.pintar(g);
    const p = this.quieta ? .6 : .5 + .5 * Math.sin(this.t * 3.4), k = this.W > 700 ? 1 : .9;
    for (const [x, y, w, h, r] of this.anillos) { const m = (5 + p * 4) * k; g.lineWidth = 9 * k; g.strokeStyle = `rgba(255,77,98,${.18 + .2 * p})`; caja(g, x - m - 3, y - m - 3, w + 2 * m + 6, h + 2 * m + 6, r + m + 3); g.stroke(); g.lineWidth = 4 * k; g.strokeStyle = ROJO; caja(g, x - m, y - m, w + 2 * m, h + 2 * m, r + m); g.stroke(); }
    if (this.aviso > 0) { g.globalAlpha = Math.min(1, this.aviso * 3); const w = 330, y = this.W > 700 ? this.H - 130 : this.H - 170; pinta(g, (this.W - w) / 2, y, w, 58, 29, 'rgba(12,13,20,.94)'); texto(g, 'Pulsa lo que está marcado', this.W / 2, y + 30, 22, '#fff', { p: 600, al: 'center' }); g.globalAlpha = 1; }
    this.sucia = false;
  }
  olas(g, x, y, w, h, n, a = 1) { // barras de «Reproduciendo»: quietas en pausa
    const bw = w / n; for (let i = 0; i < n; i++) { const v = this.sonando ? .25 + .75 * Math.abs(Math.sin(this.t * 2.6 + i * .55) * Math.sin(this.t * 1.7 + i * .23)) : .16 + .1 * Math.abs(Math.sin(i * .7)); const hh = h * v, d = g.createLinearGradient(0, y + h - hh, 0, y + h); d.addColorStop(0, `rgba(255,77,98,${.16 * a})`); d.addColorStop(1, `rgba(255,77,98,${.62 * a})`); pinta(g, x + i * bw + 2, y + h - hh, bw - 4, hh, 3, d); }
  }
}

/* ---------- Teléfonos ---------- */
export class Movil extends Pantalla {
  constructor(tipo, W, H, s) { super(tipo, W, H, s); this.ios = tipo === 'ios'; this.fondo = this.ios ? 'hq' : 'medallo'; }
  barra(g, c = '#fff') {
    const W = this.W, y = this.ios ? 48 : 40;
    texto(g, '20:38', this.ios ? 92 : 40, y, this.ios ? 27 : 24, c, { p: 600, al: this.ios ? 'center' : 'left' });
    const x = W - (this.ios ? 134 : 120); g.fillStyle = c; for (let i = 0; i < 4; i++) { const h = 6 + i * 4.5; pinta(g, x + i * 7.5, y + 9 - h, 5, h, 1.5, c); }
    g.strokeStyle = c; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + 50, y + 8, 3 + i * 6.500, -Math.PI * .78, -Math.PI * .22); g.stroke(); }
    g.globalAlpha = .5; g.lineWidth = 2; caja(g, x + 72, y - 9, 34, 18, 5.500); g.stroke(); g.globalAlpha = 1; pinta(g, x + 75, y - 6, 23, 12, 3, c);
    if (this.ios) { pinta(g, W / 2 - 78, 24, 156, 46, 23, '#000'); g.fillStyle = '#0d1226'; g.beginPath(); g.arc(W / 2 + 52, 47, 11, 0, 7); g.fill(); g.fillStyle = '#1d2a5c'; g.beginPath(); g.arc(W / 2 + 52, 47, 5, 0, 7); g.fill(); }
  }
  gesto(g, c = '#fff') { const w = this.ios ? 180 : 130; pinta(g, (this.W - w) / 2, this.H - 20, w, this.ios ? 7 : 5, 4, c); }
  tapiz(g, osc) { cubre(g, this.fondo, 0, 0, this.W, this.H, .5); g.fillStyle = `rgba(6,6,14,${osc})`; g.fillRect(0, 0, this.W, this.H); }
  pintar(g) {
    const s = this.paso || { k: 'app' };
    ({ dlg: () => this.dialogo(g, s), pin: () => this.codigo(g, s), list: () => this.lista(g, s), pweb: () => this.web(g, s), notif: () => this.notificacion(g, s), home: () => this.inicio(g, true), app: () => this.app(g) }[s.k] || (() => this.app(g)))();
    if (s.k !== 'pweb' && s.k !== 'app') { this.barra(g); this.gesto(g); }
  }
  dialogo(g, s) {
    this.tapiz(g, .62); const W = this.W, H = this.H;
    if (this.ios) {
      const w = 424, x = (W - w) / 2, L = lineas(g, s.p, 23, w - 72), T = lineas(g, s.b, 28, w - 64, 700), fila = s.bt.length < 2 || s.bt.some((b) => b[0].length > 13), hb = 76;
      const h = 46 + T.length * 36 + 10 + L.length * 31 + 34 + (fila ? s.bt.length * hb : hb), y = (H - h) / 2;
      this.clave = [x, y, w, h]; pinta(g, x, y, w, h, 40, 'rgba(40,40,46,.98)'); T.forEach((l, i) => texto(g, l, W / 2, y + 56 + i * 36, 28, '#fff', { p: 700, al: 'center' })); L.forEach((l, i) => texto(g, l, W / 2, y + 62 + T.length * 36 + i * 31, 23, '#d6d6de', { al: 'center' }));
      const by = y + h - (fila ? s.bt.length * hb : hb); g.fillStyle = 'rgba(255,255,255,.14)';
      s.bt.forEach((b, i) => {
        const bw = fila ? w : w / s.bt.length, bx = fila ? x : x + i * bw, yy = fila ? by + i * hb : by;
        g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(bx, yy, bw, 1.5); if (!fila && i) g.fillRect(bx, yy, 1.5, hb);
        texto(g, b[0], bx + bw / 2, yy + hb / 2, 27, '#3b9bff', { p: b[1] ? 700 : 400, al: 'center', max: bw - 24 });
        if (b[1]) this.meta(bx + 12, yy + 11, bw - 24, hb - 22, 20); else this.zona(bx, yy, bw, hb, () => this.fallo());
      });
    } else {
      const w = W - 36, x = 18, L = lineas(g, s.p, 24, w - 76), T = lineas(g, s.b, 31, w - 76, 700), h = 54 + T.length * 40 + 14 + L.length * 33 + 116, y = H - h - 54;
      this.clave = [x, y, w, h]; pinta(g, x, y, w, h, 46, '#26262b'); T.forEach((l, i) => texto(g, l, x + 38, y + 62 + i * 40, 31, '#fff', { p: 700 })); L.forEach((l, i) => texto(g, l, x + 38, y + 72 + T.length * 40 + i * 33, 24, '#c9c9d2'));
      const bw = (w - 48) / s.bt.length; s.bt.forEach((b, i) => { const bx = x + 24 + i * bw, by = y + h - 88; texto(g, b[0], bx + bw / 2, by + 30, 26, b[1] ? '#8ab8ff' : '#e6e6ee', { p: 700, al: 'center', max: bw - 26 }); if (b[1]) this.meta(bx + 10, by, bw - 20, 60, 22); else this.zona(bx, by, bw, 60, () => this.fallo()); });
    }
  }
  codigo(g, s) {
    this.tapiz(g, .74); const W = this.W, r = 50; icono(g, 'escudo', W / 2, 172, 52, '#fff'); texto(g, s.b, W / 2, 238, 31, '#fff', { p: 600, al: 'center' }); texto(g, s.p, W / 2, 280, 22, '#c9c9d6', { al: 'center', max: W - 60 });
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W / 2 - 95 + i * 38, 342, 9, 0, 7); g.lineWidth = 2.500; g.strokeStyle = g.fillStyle = '#fff'; if (i < this.pin) g.fill(); else g.stroke(); }
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'].forEach((k, i) => { if (!k) return; const cx = W / 2 + (i % 3 - 1) * 132, cy = 460 + Math.floor(i / 3) * 124; g.fillStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); texto(g, k, cx, cy + 2, 43, '#fff', { p: 400, al: 'center' }); this.zona(cx - 60, cy - 60, 120, 120, () => { if (++this.pin >= 6) { this.pin = 0; this.ok && this.ok(); } }); });
    this.anillos.push([W / 2 - 194, 398, 388, 496, 60]); this.clave = [40, 220, W - 80, 700];
  }
  lista(g, s) {
    const W = this.W, ios = this.ios; g.fillStyle = '#000'; g.fillRect(0, 0, W, this.H); icono(g, 'atras', 44, 130, 34, ios ? '#3b9bff' : '#fff', 2.400); if (ios) texto(g, 'Ajustes', 64, 130, 26, '#3b9bff');
    const T = lineas(g, s.h, 38, W - 72, 700); T.forEach((l, i) => texto(g, l, 36, 204 + i * 46, 38, '#fff', { p: 700 })); let y = 214 + T.length * 46;
    s.r.forEach((r) => {
      const L = r[1] ? lineas(g, r[1], 21, W - (r[3] ? 210 : 110)) : [], h = Math.max(88, 62 + L.length * 27 + (L.length ? 6 : 0)); pinta(g, 22, y, W - 44, h, ios ? 26 : 34, '#1c1c1f');
      texto(g, r[0], 50, L.length ? y + 38 : y + h / 2, 26, '#fff', { p: 500, max: W - (r[3] ? 190 : 100) }); L.forEach((l, i) => texto(g, l, 50, y + 70 + i * 27, 21, '#9a9aa6'));
      if (r[3]) { const x = W - 118, on = !r[2]; pinta(g, x, y + h / 2 - 20, 70, 40, 20, on ? '#34c759' : '#4a4a52'); g.fillStyle = '#fff'; g.beginPath(); g.arc(on ? x + 50 : x + 20, y + h / 2, 16, 0, 7); g.fill(); } else { g.save(); g.translate(W - 50, y + h / 2); g.scale(-1, 1); icono(g, 'atras', 0, 0, 22, '#6c6c78', 2.400); g.restore(); }
      if (r[2]) this.meta(26, y + 4, W - 52, h - 8, ios ? 22 : 30); else this.zona(22, y, W - 44, h, () => this.fallo()); y += h + 16;
    });
    if (s.n) parrafo(g, s.n, 44, y + 20, 21, '#8a8a96', W - 88);
    this.clave = [20, 100, W - 40, Math.max(420, y - 60)];
  }
  web(g, s) {
    const W = this.W; g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, this.H); g.fillStyle = '#1f1f25'; g.fillRect(0, 0, W, 162); this.barra(g);
    pinta(g, 22, 86, W - 44, 58, 29, '#34343c'); texto(g, s.url, 50, 116, 21, '#d6d6de', { max: W - 110 });
    logo(g, 34, 200, 60); texto(g, 'Nsound', 110, 218, 28, '#fff', { p: 700 }); texto(g, s.h, 110, 248, 20, '#9aa4b2');
    texto(g, 'Archivos', 36, 326, 26, '#fff', { p: 700 });
    s.rows.forEach((r, i) => { const y = 356 + i * 128; pinta(g, 22, y, W - 44, 112, 22, '#161b22'); texto(g, r[0], 46, y + 38, 22, '#e8ecf4', { p: 600, max: W - 96 }); texto(g, r[1], 46, y + 78, 20, '#9aa4b2'); pinta(g, W - 190, y + 58, 144, 42, 14, r[2] ? ROJO : '#2b3240'); texto(g, 'Descargar', W - 118, y + 80, 20, r[2] ? TINTA : '#fff', { p: 700, al: 'center' }); if (r[2]) this.meta(W - 190, y + 58, 144, 42, 14); else this.zona(22, y, W - 44, 112, () => this.fallo()); });
    this.gesto(g); this.clave = [20, 80, W - 40, 560];
  }
  notificacion(g, s) {
    this.tapiz(g, .55); const W = this.W; texto(g, 'Notificaciones', 34, 124, 26, '#fff', { p: 600 }); pinta(g, 20, 160, W - 40, 150, 36, '#2a2a30'); g.fillStyle = '#3b82f6'; g.beginPath(); g.arc(70, 216, 27, 0, 7); g.fill(); icono(g, 'baja', 70, 216, 32, '#fff', 2.200);
    texto(g, s.app, 114, 194, 20, '#b4b4c0'); texto(g, s.b, 114, 228, 24, '#fff', { p: 700, max: W - 160 }); texto(g, s.p, 114, 266, 21, '#c9c9d4', { max: W - 160 }); this.meta(24, 164, W - 48, 142, 32); this.clave = [20, 60, W - 40, 420];
  }
  inicio(g) {
    this.tapiz(g, .28); const W = this.W, s = 98, gap = (W - 4 * s) / 5, app = ['Mensajes', 'Fotos', 'Cámara', 'Mapas', 'Reloj', 'Tiempo', 'Notas', 'Nsound', 'Archivos', 'Ajustes', 'Salud', 'Correo'];
    const col = ['#34c759', '#f4b740', '#5b5f6b', '#4aa8ff', '#1b1c22', '#3f86ff', '#ffd54a', '', '#4a7dff', '#8a8d97', '#ff5a7a', '#2f7bff'], ic = ['lista', 'video', 'video', 'casa', 'abajo', 'mas', 'lista', '', 'carpeta', 'ajustes', 'corazon', 'lista'];
    app.forEach((a, i) => { const x = gap + (i % 4) * (s + gap), y = 130 + Math.floor(i / 4) * 164, n = a === 'Nsound'; if (n) logo(g, x, y, s, this.ios ? 24 : 34); else { g.globalAlpha = .78; pinta(g, x, y, s, s, this.ios ? 24 : 34, col[i]); icono(g, ic[i], x + s / 2, y + s / 2, 50, '#fff'); g.globalAlpha = 1; } g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 6; texto(g, a, x + s / 2, y + s + 22, 20, '#fff', { p: n ? 700 : 500, al: 'center' }); g.shadowBlur = 0; if (n) this.meta(x, y, s, s, 26); }); this.clave = [20, 100, W - 40, 560];
    pinta(g, 22, this.H - 166, W - 44, 126, 46, 'rgba(255,255,255,.2)'); ['#34c759', '#3f86ff', '#5b5f6b', '#ff5a7a'].forEach((c, i) => pinta(g, gap + i * (s + gap), this.H - 152, s, s, this.ios ? 24 : 34, c));
  }
  /* La app: Inicio y «Reproduciendo» como en la beta actual */
  app(g) { if (this.vista === 'player') this.player(g); else this.appInicio(g); this.barra(g); this.gesto(g); }
  appInicio(g) {
    const W = this.W, H = this.H, t = TEMAS[this.idx]; g.fillStyle = '#0b0c10'; g.fillRect(0, 0, W, H); const d = g.createRadialGradient(W, 60, 10, W, 60, 420); d.addColorStop(0, 'rgba(214,35,63,.38)'); d.addColorStop(1, 'rgba(214,35,63,0)'); g.fillStyle = d; g.fillRect(0, 0, W, 500);
    pinta(g, 22, 90, W - 116, 62, 31, 'rgba(255,255,255,.08)'); texto(g, 'Buscar música y vídeos', 50, 122, 22, '#9a9daa'); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(W - 54, 121, 31, 0, 7); g.fill(); icono(g, 'ajustes', W - 54, 121, 30, '#fff');
    texto(g, 'Buenas tardes', 24, 200, 37, '#fff', { p: 800 }); [['Todo', 88], ['Música', 108], ['Vídeos', 108]].reduce((x, [n, w], i) => { pinta(g, x, 232, w, 52, 26, i ? 'rgba(255,255,255,.08)' : ROJO); texto(g, n, x + w / 2, 259, 21, i ? '#fff' : TINTA, { p: 600, al: 'center' }); return x + w + 10; }, 24);
    g.save(); caja(g, 22, 306, W - 44, 278, 32); g.clip(); cubre(g, t.f, 22, 306, W - 44, 278, t.x, .2); const e = g.createLinearGradient(0, 380, 0, 584); e.addColorStop(0, 'rgba(8,8,16,.05)'); e.addColorStop(1, 'rgba(8,8,16,.9)'); g.fillStyle = e; g.fillRect(22, 306, W - 44, 278); g.restore();
    texto(g, t.t, 46, 474, 32, '#fff', { p: 800 }); texto(g, t.a + ' · ' + min(t.d), 46, 506, 20, '#d6d6e0'); pinta(g, 46, 526, 164, 44, 22, ROJO); g.fillStyle = TINTA; g.beginPath(); g.moveTo(66, 538); g.lineTo(80, 548); g.lineTo(66, 558); g.fill(); texto(g, 'Reproducir', 90, 549, 20, TINTA, { p: 700 });
    const ini = () => { this.sonando = true; this.vista = 'player'; if (this.pos > 30) this.pos = 0; }; if (!this.sonando) this.meta(46, 526, 164, 44, 22, ini); else this.zona(46, 526, 164, 44, ini);
    pinta(g, 24, 616, 5, 26, 2, ROJO); texto(g, 'Hecho para ti: tus radios', 40, 630, 25, '#fff', { p: 700 });
    [1, 2, 3].forEach((n, i) => { const i2 = (this.idx + n) % 4, x = 22 + i * 214; caratula(g, i2, x, 660, 200, 22); this.zona(x, 660, 200, 200, () => { this.idx = i2; this.pos = 0; this.sonando = true; }); });
    const y = H - 258; pinta(g, 14, y, W - 28, 100, 34, '#17181f'); caratula(g, this.idx, 28, y + 14, 72, 16); texto(g, t.t, 116, y + 38, 23, '#fff', { p: 700, max: 210 }); texto(g, t.a, 116, y + 67, 19, '#9a9daa', { max: 210 }); play(g, W - 126, y + 50, 31, ROJO, TINTA, this.sonando); salto(g, W - 62, y + 50, 17, 1, '#fff');
    this.zona(14, y, 330, 100, () => { this.vista = 'player'; }); this.zona(W - 168, y, 80, 100, () => { this.sonando = !this.sonando; }); this.zona(W - 86, y, 72, 100, () => this.otra(1));
    pinta(g, 14, H - 148, W - 28, 108, 36, '#14151b'); [['casa', 'Inicio'], ['nota', 'Música'], ['video', 'Vídeos'], ['lista', 'Biblioteca'], ['barras', 'Semana']].forEach(([k, n], i) => { const cx = 14 + (W - 28) * (i + .5) / 5; if (!i) pinta(g, cx - 42, H - 140, 84, 92, 24, 'rgba(255,77,98,.16)'); icono(g, k, cx, H - 108, 30, i ? '#c4c6d0' : ROJO); texto(g, n, cx, H - 72, 17, i ? '#c4c6d0' : ROJO, { p: 500, al: 'center' }); });
  }
  player(g) {
    const W = this.W, H = this.H, t = TEMAS[this.idx], d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#5c0c1c'); d.addColorStop(.42, '#170a12'); d.addColorStop(1, '#0b0c10'); g.fillStyle = d; g.fillRect(0, 0, W, H); this.olas(g, 0, H - 440, W, 440, 26);
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(54, 122, 30, 0, 7); g.fill(); icono(g, 'abajo', 54, 123, 32, '#fff', 2.300); this.zona(14, 84, 80, 80, () => { this.vista = 'inicio'; });
    caratula(g, this.idx, (W - 392) / 2, 176, 392, 38); texto(g, t.t, W / 2, 622, 34, '#fff', { p: 800, al: 'center' }); texto(g, t.a, W / 2, 660, 22, '#c6c8d4', { al: 'center' });
    const x = 40, w = W - 80, y = 712, p = this.pos / t.d; pinta(g, x, y, w, 8, 4, 'rgba(255,255,255,.2)'); pinta(g, x, y, Math.max(8, w * p), 8, 4, ROJO); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + w * p, y + 4, 12, 0, 7); g.fill(); texto(g, min(this.pos), x, y + 34, 19, '#b4b6c2'); texto(g, min(t.d), x + w, y + 34, 19, '#b4b6c2', { al: 'right' }); this.zona(x, y - 26, w, 56, (px) => { this.pos = Math.max(0, Math.min(t.d - 1, (px - x) / w * t.d)); });
    const c = 830; play(g, W / 2, c, 54, ROJO, TINTA, this.sonando); salto(g, W / 2 - 112, c, 30, -1, '#fff'); salto(g, W / 2 + 112, c, 30, 1, '#fff'); icono(g, 'azar', W / 2 - 202, c, 34, '#b4b6c2'); icono(g, 'repite', W / 2 + 202, c, 34, '#b4b6c2');
    if (this.sonando) this.zona(W / 2 - 60, c - 60, 120, 120, () => { this.sonando = false; }); else this.meta(W / 2 - 54, c - 54, 108, 108, 54, () => { this.sonando = true; }); this.zona(W / 2 - 154, c - 46, 84, 92, () => this.otra(-1)); this.zona(W / 2 + 70, c - 46, 84, 92, () => this.otra(1));
    [['corazon'], ['mas'], [, 'Radio', 84], [, 'Cola', 76], [, 'Letra', 78]].reduce((bx, [k, n, bw = 62], i) => { pinta(g, bx, 920, bw, 56, 18, 'rgba(255,255,255,.1)'); if (k) icono(g, k, bx + bw / 2, 948, 28, i ? '#fff' : ROJO, 2, !i); else texto(g, n, bx + bw / 2, 949, 19, '#fff', { p: 600, al: 'center' }); return bx + bw + 11; }, (W - (62 * 2 + 84 + 76 + 78 + 44)) / 2);
  }
}

/* ---------- Ordenadores ---------- */
export class Ordenador extends Pantalla {
  constructor(tipo, s) { super(tipo, 1280, tipo === 'mac' ? 800 : 720, s); this.mac = tipo === 'mac'; this.fondo = this.mac ? 'mansion' : 'tokyo'; }
  tapiz(g, osc) { cubre(g, this.fondo, 0, 0, this.W, this.H); if (osc) { g.fillStyle = `rgba(6,7,16,${osc})`; g.fillRect(0, 0, this.W, this.H); } }
  marco(g) {
    const W = this.W, H = this.H;
    if (this.mac) {
      g.fillStyle = 'rgba(12,12,20,.72)'; g.fillRect(0, 0, W, 28); texto(g, 'Nsound', 24, 15, 15, '#fff', { p: 700 }); ['Archivo', 'Edición', 'Visualización', 'Ventana', 'Ayuda'].reduce((x, n) => { texto(g, n, x, 15, 15, '#fff'); return x + g.measureText(n).width + 24; }, 104); texto(g, '20:38', W - 20, 15, 15, '#fff', { p: 500, al: 'right' });
      const s = 50, n = 7, dw = n * (s + 12) + 12, x = (W - dw) / 2; pinta(g, x, H - 74, dw, 66, 20, 'rgba(255,255,255,.22)'); ['#3f86ff', '#34c759', '#f4b740', '', '#8f7bff', '#5fd0c4', '#8a8d97'].forEach((c, i) => { const ix = x + 12 + i * (s + 12); if (c) pinta(g, ix, H - 66, s, s, 13, c); else logo(g, ix, H - 66, s, 13); });
    } else {
      g.fillStyle = 'rgba(20,22,34,.92)'; g.fillRect(0, H - 48, W, 48); const x = W / 2 - 128; g.fillStyle = '#4cc2ff'; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => g.fillRect(x + a * 12, H - 35 + b * 12, 10.500, 10.500));
      ['#e8b84a', '#3f9bff', '#34c7a5', ''].forEach((c, i) => { const ix = x + 48 + i * 46; if (c) pinta(g, ix, H - 39, 28, 28, 7, c); else logo(g, ix, H - 39, 28, 7); }); texto(g, '20:38', W - 20, H - 24, 16, '#fff', { p: 500, al: 'right' });
    }
  }
  ventana(g, x, y, w, h, tit, claro) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 46; g.shadowOffsetY = 16; pinta(g, x, y, w, h, this.mac ? 14 : 10, claro ? '#f3f3f7' : '#15161d'); g.restore(); g.save(); caja(g, x, y, w, h, this.mac ? 14 : 10); g.clip(); g.fillStyle = claro ? '#e4e4ea' : '#1d1f29'; g.fillRect(x, y, w, 42); g.restore(); const c = claro ? '#2a2a32' : '#e6e7ee';
    if (this.mac) { ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(x + 24 + i * 22, y + 21, 7, 0, 7); g.fill(); }); texto(g, tit, x + w / 2, y + 22, 16, c, { p: 600, al: 'center' }); }
    else { texto(g, tit, x + 18, y + 22, 16, c, { p: 500 }); g.strokeStyle = c; g.lineWidth = 1.600; const a = x + w; g.beginPath(); g.moveTo(a - 126, y + 21); g.lineTo(a - 114, y + 21); g.stroke(); g.strokeRect(a - 78, y + 15, 11, 11); icono(g, 'cerrar', a - 26, y + 21, 18, c, 2); }
  }
  boton(g, x, y, w, h, s, si, o = {}) { pinta(g, x, y, w, h, o.r ?? 8, si ? (o.c || ROJO) : (o.c2 || 'rgba(255,255,255,.12)')); texto(g, s, x + w / 2, y + h / 2 + 1, o.t || 18, si ? (o.i || '#fff') : (o.i2 || '#fff'), { p: 600, al: 'center', max: w - 18 }); if (si) this.meta(x, y, w, h, o.r ?? 8); else this.zona(x, y, w, h, () => this.fallo()); }
  pintar(g) {
    const s = this.paso || { k: 'play' };
    if (s.k === 'play' || s.k === 'desk') { this.tapiz(g, .1); this.appPC(g, s.k === 'desk'); this.marco(g); return; }
    this.tapiz(g, .3); this.marco(g);
    ({ web: () => this.web(g, s), baja: () => { this.web(g, { ...s, quieto: 1 }); this.descarga(g, s); }, smart: () => this.smart(g, s), inst: () => this.instalador(g, s), dlg: () => this.dlgMac(g, s), sl: () => this.sideloadly(g, s), dmg: () => this.dmg(g), sys: () => this.sistema(g), term: () => this.terminal(g) })[s.k]();
  }
  web(g, s) {                                        // en pantallas pequeñas la ventana es más estrecha, para que se lea
    const e = this.estrecha, w = e ? 640 : 1100, x = (this.W - w) / 2, y = this.mac ? 60 : 34, h = 596; this.ventana(g, x, y, w, h, 'Descargas de Nsound'); g.save(); caja(g, x, y, w, h, 12); g.clip(); g.fillStyle = '#262834'; g.fillRect(x, y + 42, w, 54); pinta(g, x + 116, y + 51, w - 232, 36, 18, '#15161d'); texto(g, s.url, x + 142, y + 70, 17, '#c6c8d4'); g.fillStyle = '#0d1117'; g.fillRect(x, y + 96, w, h - 96); g.restore();
    if (!s.quieto) this.clave = e ? [x, y + 42, w, 500] : [x + 20, y + 100, w - 40, 420]; logo(g, x + 40, y + 122, 60); texto(g, s.h.split('|')[0], x + 118, y + 142, 27, '#fff', { p: 700 }); texto(g, s.h.split('|')[1] || '', x + 118, y + 170, 17, '#9aa4b2'); texto(g, 'Archivos', x + 40, y + 226, 21, '#fff', { p: 700 });
    if (e) s.rows.forEach((r, i) => { const yy = y + 250 + i * 112; pinta(g, x + 24, yy, w - 48, 100, 14, '#161b22'); texto(g, r[0], x + 44, yy + 30, 23, '#e8ecf4', { p: 600, max: w - 90 }); texto(g, r[1], x + 44, yy + 70, 20, '#9aa4b2'); if (!s.quieto) this.boton(g, x + w - 204, yy + 48, 160, 42, 'Descargar', !!r[2], { r: 12, i: TINTA, t: 20 }); });
    else s.rows.forEach((r, i) => { const yy = y + 250 + i * 84; pinta(g, x + 40, yy, w - 80, 70, 12, '#161b22'); icono(g, 'baja', x + 74, yy + 35, 26, '#8b949e'); texto(g, r[0], x + 104, yy + 26, 20, '#e8ecf4', { p: 600, max: 640 }); texto(g, r[1], x + 104, yy + 50, 16, '#9aa4b2'); if (!s.quieto) this.boton(g, x + w - 210, yy + 14, 146, 42, 'Descargar', !!r[2], { r: 12, i: TINTA }); });
  }
  descarga(g, s) { const w = 470, x = 1160 - w, y = 128; this.zonas = []; this.clave = [x - 20, y - 40, w + 40, 330]; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 36; pinta(g, x, y, w, 250, 12, '#2b2d38'); g.restore(); texto(g, 'Descargas', x + 24, y + 32, 20, '#fff', { p: 700 }); icono(g, 'escudo', x + 42, y + 92, 34, '#f4b740'); parrafo(g, s.p, x + 74, y + 74, 18, '#e2e3ea', w - 104); this.zona(0, 0, this.W, this.H, () => this.fallo()); this.boton(g, x + 74, y + 186, 160, 42, s.bt[0], false); this.boton(g, x + 250, y + 186, 180, 42, s.bt[1], true, { c: '#4c8dff' }); }
  smart(g, s) { const w = 640, h = 440, x = (this.W - w) / 2, y = 96; this.clave = [x, y, w, h]; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, this.W, this.H); this.zona(0, 0, this.W, this.H, () => this.fallo()); pinta(g, x, y, w, h, 4, '#0b5cad'); texto(g, 'Windows protegió su PC', x + 40, y + 62, 34, '#fff', { p: 400 }); const a = parrafo(g, s.p, x + 40, y + 120, 19, '#e4eefc', w - 80, { lh: 28 }); if (!s.fin) { texto(g, 'Más información', x + 40, y + 146 + a, 20, '#fff', { p: 600 }); const m = g.measureText('Más información').width; g.fillStyle = '#fff'; g.fillRect(x + 40, y + 158 + a, m, 1.500); this.meta(x + 32, y + 128 + a, m + 16, 38, 6); } else { texto(g, 'Aplicación:   ' + s.fin, x + 40, y + 150 + a, 18, '#fff', { max: w - 80 }); texto(g, 'Editor:   Editor desconocido', x + 40, y + 182 + a, 18, '#fff'); this.boton(g, x + 176, y + h - 74, 262, 44, 'Ejecutar de todas formas', true, { c: '#fff', i: '#0b3f78', r: 3 }); } this.boton(g, x + w - 182, y + h - 74, 142, 44, 'No ejecutar', false, { c2: 'rgba(255,255,255,.2)', r: 3 }); }
  instalador(g, s) { const w = 660, h = 420, x = (this.W - w) / 2, y = 104; this.clave = [x, y, w, h]; this.ventana(g, x, y, w, h, 'Instalar Nsound'); this.zona(0, 0, this.W, this.H, () => this.fallo()); logo(g, x + w / 2 - 54, y + 78, 108); texto(g, s.b, x + w / 2, y + 224, 28, '#fff', { p: 700, al: 'center' }); parrafo(g, s.p, x + w / 2, y + 264, 18, '#b4b6c2', w - 140, { al: 'center' }); this.boton(g, x + w / 2 - 130, y + h - 82, 260, 50, s.bt, true, { r: 25, t: 20, i: TINTA }); }
  dlgMac(g, s) { const w = 430, T = lineas(g, s.b, 21, w - 60, 700), L = lineas(g, s.p, 17, w - 60), h = 142 + T.length * 27 + L.length * 24 + s.bt.length * 50 + 14, x = (this.W - w) / 2, y = (this.H - h) / 2 - 20; this.clave = [x - 40, y, w + 80, h]; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, this.W, this.H); this.zona(0, 0, this.W, this.H, () => this.fallo()); g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 44; pinta(g, x, y, w, h, 22, '#ececf1'); g.restore(); logo(g, this.W / 2 - 36, y + 26, 72); T.forEach((l, i) => texto(g, l, this.W / 2, y + 128 + i * 27, 21, '#1c1c22', { p: 700, al: 'center' })); L.forEach((l, i) => texto(g, l, this.W / 2, y + 134 + T.length * 27 + i * 24, 17, '#4a4a55', { al: 'center' })); s.bt.forEach((b, i) => this.boton(g, x + 26, y + h - 14 - (s.bt.length - i) * 50, w - 52, 42, b[0], !!b[1], { c: '#0a76ff', c2: '#fff', i2: '#1c1c22', r: 11 })); }
  sideloadly(g, s) {
    const w = 720, h = 560, x = (this.W - w) / 2, y = 44; this.clave = [x, y, w, h]; this.ventana(g, x, y, w, h, 'Sideloadly', true); this.zona(0, 0, this.W, this.H, () => this.fallo()); const campo = (n, v, yy, ic) => { texto(g, n, x + 44, yy, 16, '#5b6072', { p: 600 }); g.fillStyle = '#fff'; g.strokeStyle = '#c6cad6'; g.lineWidth = 1.500; caja(g, x + 44, yy + 16, w - 88, 48, 9); g.fill(); g.stroke(); let a = x + 62; if (ic) { logo(g, x + 54, yy + 24, 32, 8); a = x + 100; } texto(g, v, a, yy + 41, 18, '#1b1f2d', { max: w - 170 }); };
    campo('Tu iPhone (conectado por cable)', 'iPhone', y + 84); campo('Archivo .ipa: arrástralo aquí', s.ipa, y + 178, 1); campo('Tu Apple ID', 'tu@correo.com', y + 272); texto(g, 'Al pulsar Start te pedirá la contraseña de tu Apple ID.', x + w / 2, y + 384, 17, '#5b6072', { al: 'center' }); this.boton(g, x + w / 2 - 110, y + 424, 220, 58, 'Start', true, { c: '#2d6cdf', r: 14, t: 23 });
  }
  dmg(g) { const w = 700, h = 430, x = (this.W - w) / 2, y = 130; this.clave = [x, y, w, h]; this.ventana(g, x, y, w, h, 'Nsound', true); this.zona(0, 0, this.W, this.H, () => this.fallo()); logo(g, x + 104, y + 126, 136, 32); pinta(g, x + w - 244, y + 134, 60, 24, 8, '#3f8cff'); pinta(g, x + w - 244, y + 146, 144, 108, 16, '#5aa2ff'); texto(g, 'A', x + w - 172, y + 201, 44, '#dcebff', { p: 700, al: 'center' }); texto(g, 'Nsound', x + 172, y + 292, 19, '#1c1c22', { p: 600, al: 'center' }); texto(g, 'Aplicaciones', x + w - 172, y + 292, 19, '#1c1c22', { p: 600, al: 'center' }); g.strokeStyle = '#9a9aa8'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 282, y + 198); g.lineTo(x + w - 296, y + 198); g.moveTo(x + w - 318, y + 178); g.lineTo(x + w - 296, y + 198); g.lineTo(x + w - 318, y + 218); g.stroke(); texto(g, 'Arrastra el icono a la carpeta (aquí basta con tocarlo)', x + w / 2, y + h - 44, 17, '#5a5a66', { al: 'center' }); this.meta(x + 104, y + 126, 136, 136, 32); }
  sistema(g) { const w = 860, h = 540, x = (this.W - w) / 2, y = 84; this.clave = [x + 236, y + 40, w - 250, 300]; this.ventana(g, x, y, w, h, 'Privacidad y seguridad', true); this.zona(0, 0, this.W, this.H, () => this.fallo()); g.fillStyle = '#e6e6ec'; g.fillRect(x, y + 42, 226, h - 56); ['General', 'Aspecto', 'Privacidad y seguridad', 'Batería', 'Sonido'].forEach((n, i) => { if (i === 2) pinta(g, x + 12, y + 62 + i * 44, 202, 36, 8, '#0a76ff'); texto(g, n, x + 26, y + 81 + i * 44, 16, i === 2 ? '#fff' : '#2a2a32', { p: 500, max: 180 }); }); texto(g, 'Seguridad', x + 258, y + 92, 24, '#1c1c22', { p: 700 }); g.fillStyle = '#fff'; caja(g, x + 256, y + 122, w - 290, 166, 14); g.fill(); parrafo(g, 'Se ha bloqueado «Nsound» para proteger el Mac.', x + 280, y + 156, 18, '#1c1c22', w - 340, { p: 600 }); parrafo(g, 'Apple no ha podido comprobar que esté libre de software malicioso.', x + 280, y + 186, 16, '#6a6a76', w - 340); this.boton(g, x + w - 250, y + 232, 190, 40, 'Abrir igualmente', true, { c: '#0a76ff', r: 10 }); }
  terminal(g) { const w = 800, h = 420, x = (this.W - w) / 2, y = 140; this.clave = [x, y, w, h]; this.ventana(g, x, y, w, h, 'Terminal'); this.zona(0, 0, this.W, this.H, () => this.fallo()); texto(g, 'tu@mac ~ %', x + 30, y + 88, 21, '#9aa4b2', { f: MONO }); texto(g, 'xattr -cr /Applications/Nsound.app', x + 170, y + 88, 21, '#7ee787', { f: MONO }); this.boton(g, x + w - 230, y + h - 78, 196, 46, 'Pulsar Intro', true, { r: 12, i: TINTA }); }
  /* La app de escritorio: menú arriba en Windows, a un lado en Mac */
  appPC(g, aviso) {
    const mac = this.mac, x = 64, y = mac ? 48 : 22, w = 1152, h = mac ? 660 : 632, t = TEMAS[this.idx]; this.ventana(g, x, y, w, h, 'Nsound'); g.save(); caja(g, x, y, w, h, 12); g.clip(); const d = g.createLinearGradient(x, y, x + w, y + h); d.addColorStop(0, '#1a1c28'); d.addColorStop(1, '#2b1118'); g.fillStyle = d; g.fillRect(x, y + 42, w, h);
    const lado = mac ? 206 : 0, X = x + lado + 28; const menu = [['casa', 'Inicio'], ['nota', 'Música'], ['video', 'Vídeos'], ['lista', 'Biblioteca'], ['barras', 'Tu semana'], ['ajustes', 'Ajustes']];
    if (mac) { g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(x, y + 42, lado, h); logo(g, x + 22, y + 62, 34, 9); texto(g, 'Nsound', x + 68, y + 80, 20, '#fff', { p: 700 }); menu.forEach(([k, n], i) => { if (!i) pinta(g, x + 12, y + 114, lado - 24, 40, 10, 'rgba(255,77,98,.18)'); icono(g, k, x + 36, y + 134 + i * 46, 21, i ? '#c4c6d0' : ROJO); texto(g, n, x + 60, y + 135 + i * 46, 17, i ? '#d6d8e0' : '#fff', { p: 500 }); }); }
    else menu.reduce((mx, [k, n], i) => { icono(g, k, mx + 10, y + 68, 19, '#e2e3ea'); texto(g, n, mx + 28, y + 69, 16, '#e2e3ea', { p: 500 }); const m = g.measureText(n).width; if (!i) pinta(g, mx + 6, y + 88, m + 22, 3, 2, ROJO); return mx + m + 62; }, x + 26);
    const Y = y + (mac ? 60 : 108), cw = x + w - X - 28; texto(g, 'Buenas tardes', X, Y + 18, 29, '#fff', { p: 800 }); g.save(); caja(g, X, Y + 46, cw, 206, 20); g.clip(); cubre(g, t.f, X, Y + 46, cw, 206, .5, .3); const e = g.createLinearGradient(X, 0, X + cw * .7, 0); e.addColorStop(0, 'rgba(10,10,20,.88)'); e.addColorStop(1, 'rgba(10,10,20,0)'); g.fillStyle = e; g.fillRect(X, Y + 46, cw, 206); g.restore(); texto(g, t.t, X + 30, Y + 118, 34, '#fff', { p: 800 }); texto(g, t.a + ' · ' + min(t.d), X + 30, Y + 152, 18, '#c9cbd6'); pinta(g, X + 30, Y + 180, 156, 44, 22, ROJO); g.fillStyle = TINTA; g.beginPath(); g.moveTo(X + 50, Y + 192); g.lineTo(X + 64, Y + 202); g.lineTo(X + 50, Y + 212); g.fill(); texto(g, 'Reproducir', X + 76, Y + 203, 18, TINTA, { p: 700 });
    texto(g, 'Hecho para ti', X, Y + 288, 21, '#fff', { p: 700 }); const n = mac ? 4 : 5, cs = Math.min(150, (cw - (n - 1) * 18) / n), hueco = (cw - n * cs) / (n - 1); for (let i = 0; i < n; i++) caratula(g, (this.idx + i) % 4, X + i * (cs + hueco), Y + 312, cs, 16); g.restore();
    const by = y + h - 92; pinta(g, x + 14, by, w - 28, 78, 22, '#1c1319'); caratula(g, this.idx, x + 28, by + 12, 54, 12); texto(g, t.t, x + 98, by + 29, 18, '#fff', { p: 700 }); texto(g, t.a, x + 98, by + 53, 15, '#a6a8b4'); const c = x + w / 2; salto(g, c - 58, by + 28, 17, -1, '#fff'); play(g, c, by + 28, 22, ROJO, TINTA, this.sonando); salto(g, c + 58, by + 28, 17, 1, '#fff');
    const bw = 430, bx = c - bw / 2, p = this.pos / t.d; pinta(g, bx, by + 62, bw, 5, 2.500, 'rgba(255,255,255,.2)'); pinta(g, bx, by + 62, Math.max(5, bw * p), 5, 2.500, ROJO); texto(g, min(this.pos), bx - 12, by + 65, 14, '#a6a8b4', { al: 'right' }); texto(g, min(t.d), bx + bw + 12, by + 65, 14, '#a6a8b4'); this.olas(g, x + w - 210, by + 16, 150, 46, 16);
    const dale = () => { this.sonando = !this.sonando; }; this.zona(c - 88, by, 60, 56, () => this.otra(-1)); this.zona(c + 28, by, 60, 56, () => this.otra(1)); this.zona(c - 26, by, 52, 54, dale); if (this.sonando || aviso) this.zona(X + 30, Y + 180, 156, 44, dale); else this.meta(X + 30, Y + 180, 156, 44, 22, dale);
    if (aviso) { this.clave = [this.W / 2 - 340, y + 10, 680, 300]; const aw = 640, ax = this.W / 2 - aw / 2, ay = y + 50; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; pinta(g, ax, ay, aw, 66, 18, '#2a2c3a'); g.restore(); texto(g, 'Hay una versión nueva de Nsound', ax + 26, ay + 34, 19, '#fff', { p: 600 }); this.boton(g, ax + aw - 218, ay + 12, 198, 42, 'Actualizar ahora', true, { r: 13, i: TINTA }); }
  }
}
