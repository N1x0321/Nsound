// Monta una postura: pasos, brazos, arma y bolso sobre el dibujo original.
import { CW, CH, canvas, INK, poly, oval, line, grad } from './lienzo.js';
import { KINDS } from './uniformes.js';
import { gunSide, SKIN, bandana, eyes, gear, bagBack, bagFront, bagSide } from './equipo.js';

const HEAD = { 12: [132, 27], 13: [132, 27], 14: [132, 25], 15: [132, 25], 5: [160, 39], 6: [139, 28], 7: [131, 28], 8: [126, 26], 9: [126, 29], 10: [127, 30], 11: [127, 29] };
const HIP = {}; // centro de la cintura en cada fotograma de lado
function hipOf(sheet, f) {
  const key = f;
  if (HIP[key] === undefined) {
    const c = canvas(CW, 8), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(sheet, (f % 4) * CW, Math.floor(f / 4) * CH + 288, CW, 8, 0, 0, CW, 8);
    const d = g.getImageData(0, 0, CW, 8).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s += (i / 4) % CW; n++; }
    HIP[key] = n ? s / n : 132;
  }
  return HIP[key];
}
const WAIST = 260;
/** phase: 0 quieto, 1..8 paso. view: front, back o side (a la izquierda). */
export function compose(sheet, { kind, view, phase, armed, mask, bag, gun, crouch, low }) {
  const cv = canvas(CW, CH), g = cv.getContext('2d');
  const cell = (f, x, y, w, h, dx, dy, dw = w, dh = h) => { if (w > 0 && h > 0) g.drawImage(sheet, (f % 4) * CW + x, Math.floor(f / 4) * CH + y, w, h, dx, dy, dw, dh); };
  const t = phase ? ((phase - 1) / 8) * Math.PI * 2 : 0, s = phase ? Math.sin(t) : 0;
  const def = KINDS[kind], skin = SKIN[kind] || SKIN.hero;
  let head;
  if (low) { const full = compose(sheet, { kind, view, phase, armed, mask, bag, gun }), top = 262, foot = CH - 13; g.drawImage(full, 0, top - 2, CW, foot - top + 2, -CW * 0.06, foot - 96, CW * 1.12, 96); g.drawImage(full, 0, 0, CW, top, 0, foot - 92 - top, CW, top); return cv; }
  if (crouch) { cell(3, 0, 0, CW, CH, 0, 0); return cv; }
  if (view === 'side') {
    const f = phase ? 6 + Math.floor(((phase - 1) / 8) * 6) : 7, bob = phase ? -Math.abs(Math.cos(t)) * 2 : 0;
    if (armed) {
      const dx = Math.round(hipOf(sheet, 5) - hipOf(sheet, f));
      if (phase) cell(f, 0, 286, CW, CH - 286, dx, 286); else cell(5, 0, 286, CW, CH - 286, 0, 286);
      if (bag) bagSide(g, bag, 168);
      g.save(); g.translate(0, bob); cell(5, 0, 0, CW, 288, 0, 0);
      head = HEAD[5];
      g.clearRect(0, 122, 47, 42);
      g.translate(40, 142); g.scale(0.92, 0.92); gunSide(g, gun); oval(g, skin, 4, 3, 9, 8, 0.2); line(g, INK, 1, [[-2, 0], [8, 0]]); line(g, INK, 1, [[-2, 4], [8, 4]]);
      g.restore(); g.save(); g.translate(0, bob);
    } else {
      if (bag) bagSide(g, bag, hipOf(sheet, f));
      g.save(); cell(f, 0, 0, CW, CH, 0, 0); head = HEAD[f];
    }
  } else {
    const a = view === 'front' ? 12 : 14, b = a + 1; // a: pie izquierdo apoyado; b: el derecho
    const bob = phase ? -Math.abs(Math.cos(t)) * 5 : 0;
    for (const [x, plant, lift, v] of [[0, a, b, s], [132, b, a, -s]]) {
      const f = v > 0.35 ? lift : plant, k = v > 0 ? 1 - v * 0.055 : 1 - Math.abs(v) * 0.012, h = CH - WAIST;
      const dy = WAIST - 4 + bob, dh = (h + 4) * k - bob * (v > 0 ? 0 : 1);
      if (armed) { g.save(); g.beginPath(); g.rect(x ? 132 : 85, dy, x ? 47 : 47, 36); g.rect(x, dy + 36, 132, CH); g.clip(); }
      cell(f, x, WAIST - 4, 132, h + 4, x, dy, 132, dh);
      if (armed) g.restore();
    }
    g.save(); g.translate(s * 1.5, bob);
    head = HEAD[a];
    if (!armed) {
      cell(a, 0, 0, CW, WAIST, 0, 0);
      // manos por debajo de la cintura, con balanceo
      for (const [x, v] of [[0, s], [177, -s]]) { cell(a, x, WAIST, 87, 32, x, WAIST, 87, 32 + v * 4); }
      if (bag && view === 'back') bagBack(g, bag);
      if (bag && view === 'front') bagFront(g, bag);
    } else {
      // mangas dobladas: el brazo se acorta hacia delante
      const sleeves = (h0, h1) => { g.save(); g.beginPath(); g.roundRect(48, 90, 37, 14 + h1, 13); g.roundRect(179, 90, 37, 14 + h1, 13); g.clip(); for (const x of [48, 179]) cell(a, x, 104, 37, h0, x, 104, 37, h1); g.restore(); };
      if (view === 'back') {
        // el arma y las manos asoman junto a la cabeza, por delante del cuerpo
        const long = gun !== 'pistola';
        g.save(); g.translate(177, 102); g.rotate(-0.05);
        poly(g, grad(g, -7, 0, 9, 0, '#14151c', '#565c70', '#1d1f29'), [[-6, long ? -52 : -26], [6, long ? -52 : -26], [9, 10], [-9, 10]]);
        poly(g, '#0b0c11', [[-3, long ? -70 : -40], [3, long ? -70 : -40], [4, long ? -50 : -24], [-4, long ? -50 : -24]]); if (long) poly(g, '#101118', [[-5, -26], [5, -26], [6, -12], [-6, -12]]);
        oval(g, skin, 1, 6, 10, 9); g.restore();
        sleeves(142, 92); cell(a, 85, 0, 94, WAIST, 85, 0); cell(a, 48, 0, 37, 105, 48, 0); cell(a, 179, 0, 37, 105, 179, 0);
        if (bag) bagBack(g, bag);
      } else { sleeves(92, 78); cell(a, 85, 0, 94, WAIST, 85, 0); cell(a, 48, 0, 37, 105, 48, 0); cell(a, 179, 0, 37, 105, 179, 0); if (bag) bagFront(g, bag); }
    }
  }
  // cabeza y uniforme
  if (def?.eyes) eyes(g, view, head, def.eyes, def.skin);
  if (def?.gear) gear(g, def.gear, view, head);
  if (mask) bandana(g, view, head);
  if (armed && view === 'front') {
    // los dos brazos se juntan en el centro con el arma hacia quien mira
    const a = 12, fore = (x0, px, py, rot) => { g.save(); g.translate(px, py); g.rotate(rot); cell(a, x0, 180, 37, 68, -18, -10, 34, 62); g.restore(); };
    fore(48, 72, 176, -1.28); fore(179, 192, 176, 1.28);
    const gx = 132, gy = 186, long = gun !== 'pistola';
    poly(g, '#17181f', [[gx - 9, gy], [gx + 9, gy], [gx + 8, gy + 26], [gx - 8, gy + 26]]);
    poly(g, grad(g, gx - 13, 0, gx + 13, 0, '#565c70', '#262935', '#14151c'), [[gx - 12, gy - 20], [gx + 12, gy - 20], [gx + 12, gy + 4], [gx - 12, gy + 4]]);
    oval(g, '#3a3e4c', gx, gy - 8, long ? 9 : 7.5, long ? 9 : 7.5); oval(g, '#050507', gx, gy - 8, 4.6, 4.6); if (long) poly(g, '#101118', [[gx - 8, gy - 30], [gx + 8, gy - 30], [gx + 8, gy - 20], [gx - 8, gy - 20]]);
    oval(g, skin, gx - 13, gy + 10, 10, 9, 0.3); oval(g, skin, gx + 13, gy + 10, 10, 9, -0.3); line(g, INK, 1, [[gx - 19, gy + 9], [gx - 8, gy + 11]]); line(g, INK, 1, [[gx + 19, gy + 9], [gx + 8, gy + 11]]);
  }
  g.restore();
  return cv;
}
