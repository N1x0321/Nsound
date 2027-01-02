// Trazos y utilidades para dibujar encima de los originales.
export const CW = 264;
export const CH = 456; // medidas en las que se dibuja a una persona
export const FOOT = 444; // altura a la que apoyan los pies
export const PXM = 234.5; // puntos de dibujo por metro
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const loadImg = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
export const INK = '#120f18';
export const poly = (g, fill, pts, stroke = INK, w = 1.6) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); }
};
export const oval = (g, fill, x, y, rx, ry, a = 0, stroke = INK, w = 1.6) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
export const line = (g, c, w, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
export const grad = (g, x0, y0, x1, y1, ...c) => { const l = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
