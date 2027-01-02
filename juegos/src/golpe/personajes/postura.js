// Monta una postura: pasos, brazos, arma y bolso sobre el dibujo original.
import { CW, CH, canvas, INK, poly, oval, line, grad } from './lienzo.js';
import { SHORT, gunSide, bandana, bagBack, bagFront, bagSide } from './equipo.js';

/** Centro del pelo y su altura en cada postura: de ahí cuelgan gorras, pañuelos y gafas. */
export const HEAD = { f0: [132, 27], f1: [132, 27], e0: [132, 25], e1: [132, 25], senala: [160, 39], w0: [139, 28], w1: [131, 28], w2: [126, 26], w3: [126, 29], w4: [127, 30], w5: [127, 29] };
/** Centro de la cintura en un paso de lado. */
function hipOf(sheet, n) {
  sheet.hips ||= {};
  if (sheet.hips[n] === undefined) {
    const c = canvas(CW, 8), g = c.getContext('2d', { willReadFrequently: true }); sheet.cell(g, n, 0, 288, CW, 8, 0, 0);
    const d = g.getImageData(0, 0, CW, 8).data; let s = 0, k = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s += (i / 4) % CW; k++; }
    sheet.hips[n] = k ? s / k : 132;
  }
  return sheet.hips[n];
}
const WAIST = 260;
/** Posturas enteras: desde qué lado se ven y dónde tienen la cabeza. */
export const STILL = { lata: ['front', [132, 25]], movil: ['front', [132, 25]], esp: ['back', [132, 34]], bebe: ['tres', [143, 25]], mando: ['tres', [118, 124]], relax: ['tres', [202, 128]], baile: ['side', [151, 52]], cuclillas: ['side', [124, 173]], tresM: ['atras', [126, 30]] };
/** phase: 0 quieto, 1..8 paso. view: front, back o side (a la izquierda). still: una postura entera (beber, sentarse…). own: lleva su mochila o su bolsa dibujada. look: manos y lo que se pinta encima (pelo, gorra, uniforme). k: resolución. */
export function compose(sheet, { view, phase, armed, mask, bag, gun, low, still, own, look, finish, maskStyle }, k = 1) {
  const cv = canvas(Math.round(CW * k), Math.round(CH * k)), g = cv.getContext('2d'); g.scale(k, k);
  const M = own ? 'M' : ''; if (own) bag = '';
  const cell = (n, ...q) => sheet.cell(g, n, ...q);
  const t = phase ? ((phase - 1) / 8) * Math.PI * 2 : 0, s = phase ? Math.sin(t) : 0;
  const skin = look?.hand || '#f3c6a3', over = look?.over;
  let head;
  if (still) { cell(still); const [side, at] = STILL[still] || STILL[still.slice(0, -1)]; over?.(g, side, at, still); if (mask && side !== 'tres' && side !== 'atras') bandana(g, side, at, maskStyle); return cv; }
  // agachado: piernas dobladas y el cuerpo un poco encogido
  if (low) { const full = compose(sheet, { view, phase, armed, mask, bag, gun, look, finish, maskStyle }, k), top = 262, foot = CH - 13, legs = 112, body = 244; g.drawImage(full, 0, (top - 2) * k, CW * k, (foot - top + 2) * k, -CW * 0.05, foot - legs - 4, CW * 1.1, legs + 4); g.drawImage(full, 0, 0, CW * k, top * k, 0, foot - legs - body, CW, body); return cv; }
  if (view === 'side') {
    const f = `w${phase ? Math.floor(((phase - 1) / 8) * 6) : 4}`, bob = phase ? -Math.abs(Math.cos(t)) * 2 : 0;
    if (armed) {
      const dx = Math.round(hipOf(sheet, 'senala') - hipOf(sheet, f));
      if (phase) cell(f, 0, 286, CW, CH - 286, dx, 286); else cell('senala', 0, 286, CW, CH - 286, 0, 286);
      if (bag) bagSide(g, bag, 168);
      g.save(); g.translate(0, bob); cell('senala', 0, 0, CW, 288, 0, 0);
      head = HEAD.senala;
      g.clearRect(0, 122, 47, 42);
      g.translate(40, 142); g.scale(0.92, 0.92); gunSide(g, gun, finish); oval(g, skin, 4, 3, 9, 8, 0.2); line(g, INK, 1, [[-2, 0], [8, 0]]); line(g, INK, 1, [[-2, 4], [8, 4]]);
      g.restore(); g.save(); g.translate(0, bob);
    } else {
      if (bag) bagSide(g, bag, hipOf(sheet, f));
      g.save(); cell(f + M); head = HEAD[f];
    }
  } else {
    const q = view === 'front' ? 'f' : 'e', a = `${q}0${M}`, b = `${q}1${M}`; // a: pie izquierdo apoyado; b: el derecho
    const bob = phase ? -Math.abs(Math.cos(t)) * 5 : 0;
    for (const [x, plant, lift, v] of [[0, a, b, s], [132, b, a, -s]]) {
      const f = v > 0.35 ? lift : plant, k = v > 0 ? 1 - v * 0.055 : 1 - Math.abs(v) * 0.012, h = CH - WAIST;
      const dy = WAIST - 4 + bob, dh = (h + 4) * k - bob * (v > 0 ? 0 : 1);
      if (armed) { g.save(); g.beginPath(); g.rect(x ? 132 : 85, dy, x ? 47 : 47, 36); g.rect(x, dy + 36, 132, CH); g.clip(); }
      cell(f, x, WAIST - 4, 132, h + 4, x, dy, 132, dh);
      if (armed) g.restore();
    }
    g.save(); g.translate(s * 1.5, bob);
    head = HEAD[`${q}0`];
    if (!armed) {
      cell(a, 0, 0, CW, WAIST, 0, 0);
      // manos por debajo de la cintura, con balanceo
      if (!own) for (const [x, v] of [[0, s], [177, -s]]) { cell(a, x, WAIST, 87, 32, x, WAIST, 87, 32 + v * 4); }
      if (bag && view === 'back') bagBack(g, bag);
      if (bag && view === 'front') bagFront(g, bag);
    } else {
      // mangas dobladas: el brazo se acorta hacia delante
      const sleeves = (h0, h1) => { g.save(); g.beginPath(); g.roundRect(48, 90, 37, 14 + h1, 13); g.roundRect(179, 90, 37, 14 + h1, 13); g.clip(); for (const x of [48, 179]) cell(a, x, 104, 37, h0, x, 104, 37, h1); g.restore(); };
      if (view === 'back') {
        // el arma y las manos asoman junto a la cabeza, por delante del cuerpo
        const long = !SHORT.has(gun);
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
  over?.(g, view, head);
  if (mask) bandana(g, view, head, maskStyle);
  if (armed && view === 'front') {
    // los dos brazos se juntan en el centro con el arma hacia quien mira
    const a = 'f0', fore = (x0, px, py, rot) => { g.save(); g.translate(px, py); g.rotate(rot); cell(a, x0, 180, 37, 68, -18, -10, 34, 62); g.restore(); };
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
