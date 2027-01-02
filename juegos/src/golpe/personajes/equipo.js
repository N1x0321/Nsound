// Lo que llevan encima: armas, máscara, gorras, cascos y bolsos.
import { FINISHES } from '../datos/tienda.js';
import { INK, poly, oval, line, grad } from './lienzo.js';

export const bags = {};
/** Armas que se empuñan con una mano. */
export const SHORT = new Set(['pistola', 'revolver']);
/** Arma de perfil apuntando a la izquierda, con la mano en (0,0). finish: acabado comprado en la tienda. */
export function gunSide(g, type, finish = 'fabrica') {
  const ink = (FINISHES[finish] || FINISHES.fabrica).ink, metal = grad(g, 0, -14, 0, 4, ...ink);
  if (type === 'revolver') {
    poly(g, '#5b3820', [[-2, -2], [7, -3], [13, 15], [3, 17]]); poly(g, metal, [[-46, -13], [8, -13], [8, -4], [-46, -6]]); poly(g, metal, [[-16, -15], [-2, -15], [-2, -1], [-16, -1]]); for (const y of [-11.5, -8, -4.5]) line(g, '#0a0a0e', 1.2, [[-14, y], [-4, y]]); line(g, '#0a0a0e', 2, [[8, -14], [12, -18]]);
  } else if (type === 'pistola') {
    poly(g, '#17181f', [[-3, -2], [7, -2], [10, 15], [0, 16]]);
    poly(g, metal, [[-30, -13], [8, -13], [8, -3], [-30, -3]]);
    poly(g, '#101118', [[-52, -12], [-30, -12], [-30, -4], [-52, -4]]);
    line(g, '#8d94a8', 1, [[-28, -11], [6, -11]]); line(g, '#0a0a0e', 1.5, [[-6, -12], [-6, -5]]);
  } else if (type === 'escopeta') {
    poly(g, '#5b3820', [[8, -8], [44, -2], [44, 12], [10, 2]]);
    poly(g, metal, [[-70, -12], [10, -12], [10, -3], [-70, -5]]);
    poly(g, '#6e4426', [[-50, -6], [-24, -6], [-24, 2], [-50, 2]]); poly(g, '#17181f', [[-2, -2], [6, -2], [9, 12], [0, 12]]);
  } else {
    const long = type === 'rifle' || type === 'fantasma';
    poly(g, '#1a1b22', [[8, -11], [long ? 46 : 32, -9], [long ? 46 : 32, 5], [10, -1]]);
    poly(g, metal, [[long ? -48 : -34, -14], [12, -14], [12, -2], [long ? -48 : -34, -4]]);
    poly(g, '#101118', [[long ? -76 : -50, -11], [long ? -48 : -34, -11], [long ? -48 : -34, -7], [long ? -76 : -50, -7]]);
    poly(g, '#23252f', long ? [[-20, -3], [-10, -3], [-14, 20], [-24, 18]] : [[-17, -3], [-9, -3], [-9, 22], [-17, 22]]);
    poly(g, '#17181f', [[-2, -2], [6, -2], [9, 13], [0, 13]]); poly(g, '#0c0d12', [[-20, -20], [0, -20], [0, -14], [-20, -14]]); line(g, '#ff3b5c', 2, [[-20, -17], [-17, -17]]); if (type === 'fantasma') poly(g, '#0c0d12', [[-92, -13], [-52, -13], [-52, -5], [-92, -5]]);
  }
}
function bolt(g, x, y, k, c = '#ff2f4f') { poly(g, c, [[3, -11], [-6, 2], [0, 2], [-4, 12], [7, -2], [1, -2], [6, -11]].map(([a, b]) => [x + a * k, y + b * k]), '#fff', 0.8); }
/** Tela y dibujo de cada pañuelo. */
const CLOTH = { rayo: ['#0d0b13', '#2b2738', '#16131d'], calavera: ['#0b0b0f', '#24242c', '#111116'], tiburon: ['#3a2418', '#8a5a3c', '#4a2e1e'], luz: ['#090b14', '#1b2036', '#0d101c'], oro: ['#a86a10', '#ffd978', '#b87a18'] };
const EMBLEM = {
  rayo: (g, x, y, k) => bolt(g, x, y, k), oro: (g, x, y, k) => bolt(g, x, y, k, '#1a1208'),
  calavera(g, x, y, k) { g.fillStyle = '#eceae2'; for (let i = -3; i < 4; i++) { g.beginPath(); g.roundRect(x + i * 5.2 * k - 2.1 * k, y - 7 * k, 4.2 * k, 6.5 * k, 1.4); g.roundRect(x + i * 4.6 * k - 1.9 * k, y + 1 * k, 3.8 * k, 5.6 * k, 1.4); g.fill(); } line(g, '#eceae2', 1.6, [[x - 18 * k, y - 9 * k], [x, y - 10 * k], [x + 18 * k, y - 9 * k]]); },
  tiburon(g, x, y, k) { poly(g, '#b3202c', [[-19, -3], [0, -9], [19, -3], [14, 7], [0, 11], [-14, 7]].map(([a, b]) => [x + a * k, y + b * k]), '#1a0d0a', 1.2); g.fillStyle = '#fff'; for (let i = -3; i < 3; i++) { for (const [q, s] of [[-5.5, 1], [7.5, -1]]) { g.beginPath(); g.moveTo(x + (i * 5.4) * k, y + q * k); g.lineTo(x + (i * 5.4 + 5.4) * k, y + q * k); g.lineTo(x + (i * 5.4 + 2.7) * k, y + (q + s * 5.5) * k); g.fill(); } } },
  luz(g, x, y, k) { for (const [c, w] of [['#3fd0ff', 5], ['#d8f8ff', 2]]) { g.strokeStyle = c; g.lineWidth = w * k; g.lineJoin = 'round'; g.beginPath(); for (let i = -4; i <= 4; i++) g.lineTo(x + i * 4.4 * k, y + (i % 2 ? 4 : -2) * k - (i * i) * 0.22 * k); g.stroke(); } },
};
export function bandana(g, view, [hx, hy], style = 'rayo') {
  const c = CLOTH[style] || CLOTH.rayo, art = EMBLEM[style] || EMBLEM.rayo;
  if (view === 'back') {
    poly(g, c[2], [[hx - 25, hy + 47], [hx + 25, hy + 47], [hx + 22, hy + 59], [hx - 22, hy + 59]]);
    poly(g, c[1], [[hx - 3, hy + 52], [hx - 15, hy + 78], [hx - 7, hy + 76], [hx, hy + 60], [hx + 8, hy + 79], [hx + 14, hy + 72], [hx + 4, hy + 52]]); oval(g, c[1], hx, hy + 53, 5, 4.5);
  } else if (view === 'front') {
    poly(g, grad(g, hx - 24, 0, hx + 24, 0, ...c), [[hx - 25, hy + 50], [hx, hy + 47], [hx + 25, hy + 50], [hx + 21, hy + 69], [hx + 9, hy + 84], [hx, hy + 94], [hx - 9, hy + 84], [hx - 21, hy + 69]]);
    art(g, hx, hy + 67, 0.95); line(g, '#4a445c', 1, [[hx - 20, hy + 57], [hx - 9, hy + 61]]); line(g, '#4a445c', 1, [[hx + 20, hy + 57], [hx + 10, hy + 61]]);
  } else {
    poly(g, grad(g, hx - 26, 0, hx + 20, 0, c[1], c[2], c[0]), [[hx - 31, hy + 53], [hx - 14, hy + 47], [hx + 12, hy + 47], [hx + 16, hy + 58], [hx + 8, hy + 72], [hx - 8, hy + 86], [hx - 21, hy + 79], [hx - 25, hy + 67]]);
    art(g, hx - 13, hy + 64, 0.62); poly(g, c[1], [[hx + 13, hy + 50], [hx + 30, hy + 60], [hx + 27, hy + 68], [hx + 12, hy + 58]]);
  }
}
export function eyes(g, view, [hx, hy], iris, skin) {
  if (view === 'back') return;
  const sk = `rgb(${(skin || [243, 198, 163]).join()})`;
  if (view === 'front') {
    poly(g, sk, [[hx - 22, hy + 33], [hx + 22, hy + 33], [hx + 21, hy + 50], [hx - 21, hy + 50]], null);
    for (const s of [-1, 1]) {
      const x = hx + s * 10.5;
      oval(g, '#fff', x, hy + 42, 6, 4.6, 0, null); oval(g, iris, x, hy + 42, 3.5, 4.4, 0, null); oval(g, '#0b0808', x, hy + 42, 1.7, 2.2, 0, null); oval(g, '#fff', x - 1.2, hy + 40.4, 1, 1, 0, null);
      line(g, INK, 2, [[x - 6.5, hy + 39], [x, hy + 37], [x + 6.5, hy + 39]]); line(g, '#3a241a', 2, [[x - 6, hy + 32.5], [x + 6, hy + 32]]);
    }
  } else {
    poly(g, sk, [[hx - 25, hy + 34], [hx + 4, hy + 34], [hx + 6, hy + 49], [hx - 25, hy + 50]], null);
    oval(g, '#fff', hx - 15, hy + 42, 4, 4.4, 0, null); oval(g, iris, hx - 16, hy + 42, 2.5, 4, 0, null); line(g, INK, 2, [[hx - 20, hy + 39], [hx - 10, hy + 38]]); line(g, '#3a241a', 2, [[hx - 21, hy + 33], [hx - 9, hy + 32]]);
  }
}
/** Uniformes: gorra y placa del policía, casco y chaleco del asalto, pinganillo del guardia. */
export function gear(g, type, view, [hx, hy]) {
  const front = view === 'front', back = view === 'back', bx = view === 'side' ? hx + 4 : 132, dy = hy - 25;
  if (type === 'guard') { if (front) { poly(g, '#a3202e', [[hx - 4, hy + 84], [hx + 4, hy + 84], [hx + 6, hy + 128], [hx, hy + 138], [hx - 6, hy + 128]], INK, 1.2); oval(g, '#ffd24a', hx + 30, hy + 108, 4, 5, 0, INK, 1); } else if (view === 'side') line(g, '#e9ecf5', 1.6, [[hx + 9, hy + 56], [hx + 13, hy + 72], [hx + 9, hy + 84]]); return; }
  if (type === 'cop') {
    const navy = grad(g, 0, hy - 8, 0, hy + 24, '#3a5fc0', '#1c2f70', '#131f4c');
    if (view === 'side') { poly(g, navy, [[hx - 30, hy + 12], [hx - 27, hy - 7], [hx - 5, hy - 13], [hx + 25, hy - 6], [hx + 28, hy + 14], [hx, hy + 19]]); poly(g, '#0c0e18', [[hx - 29, hy + 17], [hx - 46, hy + 27], [hx - 41, hy + 30], [hx - 8, hy + 23], [hx + 27, hy + 23], [hx + 27, hy + 13], [hx - 2, hy + 18]]); oval(g, '#ffd24a', hx - 25, hy + 6, 4, 6, 0, INK, 1); }
    else { poly(g, navy, [[hx - 33, hy + 8], [hx - 27, hy - 8], [hx, hy - 13], [hx + 27, hy - 8], [hx + 33, hy + 8], [hx + 27, hy + 17], [hx - 27, hy + 17]]); poly(g, '#0c0e18', [[hx - 27, hy + 14], [hx + 27, hy + 14], [hx + 27, hy + 23], [hx - 27, hy + 23]]); if (front) { poly(g, '#0c0e18', [[hx - 27, hy + 22], [hx + 27, hy + 22], [hx + 17, hy + 33], [hx - 17, hy + 33]]); oval(g, '#ffd24a', hx, hy + 4, 6, 7, 0, INK, 1); } }
    if (front) { poly(g, '#ffd24a', [[bx + 26, 118 + dy], [bx + 38, 118 + dy], [bx + 37, 130 + dy], [bx + 32, 136 + dy], [bx + 27, 130 + dy]], INK, 1.2); g.fillStyle = '#fff'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('POLICÍA', bx - 27, 128 + dy); line(g, '#11131c', 7, [[92, 244 + dy], [172, 244 + dy]]); oval(g, '#d9dde8', bx, 244 + dy, 6, 4.5, 0, INK, 1); }
    if (back) { g.fillStyle = '#fff'; g.font = 'bold 21px sans-serif'; g.textAlign = 'center'; g.fillText('POLICÍA', bx, 158 + dy); line(g, '#11131c', 7, [[92, 244 + dy], [172, 244 + dy]]); }
    return;
  }
  // asalto
  const hel = grad(g, 0, hy - 14, 0, hy + 40, '#6b776d', '#3a433c', '#222823');
  if (view === 'side') {
    poly(g, '#1c201e', [[hx - 30, hy + 50], [hx + 18, hy + 46], [hx + 18, hy + 72], [hx - 8, hy + 86], [hx - 24, hy + 76]]);
    poly(g, hel, [[hx - 32, hy + 28], [hx - 31, hy + 4], [hx - 20, hy - 7], [hx, hy - 12], [hx + 22, hy - 7], [hx + 36, hy + 14], [hx + 31, hy + 48], [hx + 10, hy + 44], [hx + 4, hy + 30]]);
    poly(g, 'rgba(150,215,255,.8)', [[hx - 34, hy + 29], [hx + 4, hy + 30], [hx + 3, hy + 47], [hx - 31, hy + 50]]);
    poly(g, '#262b28', [[bx - 26, 106 + dy], [bx + 26, 106 + dy], [bx + 30, 226 + dy], [bx - 28, 226 + dy]]); for (const y of [176, 198]) poly(g, '#39413b', [[bx - 24, y + dy], [bx + 4, y + dy], [bx + 4, y + 18 + dy], [bx - 24, y + 18 + dy]]);
  } else {
    if (front) poly(g, '#1c201e', [[hx - 25, hy + 46], [hx + 25, hy + 46], [hx + 20, hy + 76], [hx, hy + 90], [hx - 20, hy + 76]]);
    poly(g, hel, front ? [[hx - 35, hy + 40], [hx - 36, hy + 8], [hx - 27, hy - 5], [hx - 12, hy - 11], [hx + 12, hy - 11], [hx + 27, hy - 5], [hx + 36, hy + 8], [hx + 35, hy + 40], [hx + 27, hy + 46], [hx + 26, hy + 28], [hx - 26, hy + 28], [hx - 27, hy + 46]] : [[hx - 35, hy + 50], [hx - 36, hy + 8], [hx - 27, hy - 5], [hx - 12, hy - 11], [hx + 12, hy - 11], [hx + 27, hy - 5], [hx + 36, hy + 8], [hx + 35, hy + 50], [hx, hy + 60]]);
    if (front) { poly(g, 'rgba(150,215,255,.85)', [[hx - 27, hy + 30], [hx + 27, hy + 30], [hx + 24, hy + 50], [hx - 24, hy + 50]]); line(g, '#fff', 2, [[hx - 18, hy + 45], [hx - 8, hy + 34]]); }
    poly(g, '#262b28', [[bx - 38, 108 + dy], [bx - 22, 102 + dy], [bx - 14, 118 + dy], [bx + 14, 118 + dy], [bx + 22, 102 + dy], [bx + 38, 108 + dy], [bx + 42, 228 + dy], [bx - 42, 228 + dy]]);
    g.fillStyle = '#eef3ee'; g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.fillText('ASALTO', bx, 146 + dy);
    if (front) for (const x of [-36, -11, 14]) { poly(g, '#3b443d', [[bx + x, 176 + dy], [bx + x + 22, 176 + dy], [bx + x + 22, 212 + dy], [bx + x, 212 + dy]]); line(g, '#1a1e1b', 2, [[bx + x, 186 + dy], [bx + x + 22, 186 + dy]]); }
  }
}

/** Mochila o bolso tiburón, centrado en (x, y). */
function bagAt(g, type, x, y, h, a = 0, squash = 1) {
  const img = bags[type], w = (img.width / img.height) * h * squash;
  g.save(); g.translate(x, y); g.rotate(a); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
}
const strap = (g, pts) => { line(g, INK, 11, pts); line(g, '#33323c', 7.5, pts); line(g, '#5a5866', 1, pts); };
export const bagBack = (g, type) => (type === 'mochila' ? bagAt(g, type, 132, 172, 134) : (strap(g, [[88, 106], [166, 176]]), bagAt(g, type, 134, 200, 112, -0.1)));
export function bagFront(g, type) {
  if (type === 'mochila') for (const s of [-1, 1]) strap(g, [[132 + s * 30, 103], [132 + s * 36, 140], [132 + s * 42, 182]]);
  else { strap(g, [[176, 108], [92, 214]]); bagAt(g, type, 66, 252, 74, 0.08, 0.8); }
}
export const bagSide = (g, type, x) => (type === 'mochila' ? bagAt(g, type, x + 48, 166, 126, 0.06, 0.72) : bagAt(g, type, x + 36, 206, 104, 0.05, 0.72));
