// Medidas de la ciudad en metros: x al este, z al sur.
// Ciudad de «El Golpe» en metros: x al este, z al sur. Solo datos y geometría (se prueba con node).
// Cada local se describe mirando a su fachada: lx a la derecha y d hacia dentro.
export const W = 200;
export const H = 150;
/** Límites del mundo que se puede pisar. El casco antiguo (W × H) queda en el centro. */
export const X0 = -560, Z0 = -430, X1 = 760, Z1 = 570;
/** Rejilla de caminos: casillas de medio metro. */
export const CELL = 0.5, GW = (X1 - X0) / CELL, GH = (Z1 - Z0) / CELL;
export const ROADS = { h: [40, 96], v: [56, 128] }; // casco antiguo: borde norte u oeste de cada calle, de 10 m de ancho
/**
 * Los barrios, cada uno con su propia trama de calles: v y h son los bordes norte/oeste de cada calle y `plan` lo que hay en cada manzana.
 * Entre unos y otros quedan el río, franjas de bosque y avenidas. El casco antiguo ya está construido.
 */
export const DISTRICTS = [
  { id: 'centro', name: 'Centro', note: 'Casco antiguo', v: [-18, 56, 128, 202], h: [-16, 40, 96, 154], plan: 'casco casco casco|casco casco casco|casco casco casco' },
  { id: 'centronorte', name: 'Centro Norte', note: 'Comercio y servicios', v: [-50, 40, 128, 216], h: [-246, -150, -70], plan: 'barrio comercial barrio|comercial comercial comercial' },
  { id: 'comuna', name: 'La Comuna', note: 'Noroeste · zona peligrosa', danger: true, v: [-420, -330, -240, -140], h: [-344, -246, -150], plan: 'comuna comuna feria|comuna comuna estadio' },
  { id: 'oeste', name: 'Oeste', note: 'Barrio obrero y fábricas', v: [-400, -310, -222, -140], h: [-60, 40, 126], plan: 'barrio plaza barrio|industria industria barrio' },
  { id: 'puerto', name: 'El Puerto', note: 'Suroeste · zona peligrosa', danger: true, v: [-400, -300, -196], h: [250, 340], plan: 'puerto puerto' },
  { id: 'centrosur', name: 'Centro Sur', note: 'Parques, lago y museo', v: [-36, 56, 140, 226], h: [206, 292], plan: 'parque lago campus' },
  { id: 'costa', name: 'La Costa', note: 'Sur · hoteles y playa', v: [-36, 56, 140, 226, 318, 410], h: [340, 424], plan: 'hoteles hoteles hoteles hoteles hoteles' },
  { id: 'financiero', name: 'Centro Financiero', note: 'Rascacielos', v: [262, 352, 442], h: [-104, -16, 66, 154], plan: 'centro centro|centro centro|centro centro' },
  { id: 'palmas', name: 'Las Palmas', note: 'Este · mansiones y golf', v: [520, 612], h: [-256, -156, -56, 54, 154, 254, 354], plan: 'ricos|ricos|ricos|golf|ricos|ricos' },
  { id: 'palmas2', name: 'Las Palmas', note: 'Este · mansiones y golf', v: [612, 704], h: [-156, -56, 54, 154, 254], plan: 'golf|ricos|ricos|parque' },
];
export const CELLS = DISTRICTS.flatMap((d, n) => d.plan.split('|').flatMap((row, r) => row.split(' ').map((kind, c) => ({ kind, d: d.id, c: c + n, r: r + n * 2, col: c, row: r, x0: d.v[c] + 10, x1: d.v[c + 1], z0: d.h[r] + 10, z1: d.h[r + 1] }))));
/** Avenidas que unen los barrios: [eje, borde, desde, hasta]. */
const LINKS = [
  ['v', 56, -16, 434], ['v', 128, -320, 164], ['v', 40, -246, -6], ['v', -50, -320, -60], ['v', 352, -320, 164], ['v', 140, 154, 434], ['v', 226, 206, 434], ['v', -36, 206, 434], ['v', -222, -150, 136], ['v', -310, -60, 260],
  ['h', -320, -50, 362], ['h', -246, -420, 226], ['h', -150, X0, 362], ['h', -16, -18, 530], ['h', 40, X0, 212], ['h', 154, -18, X1], ['h', 340, X0, 530], ['h', -56, 520, X1], ['h', 354, 520, 622],
];
/** Junta los tramos de una misma línea que se tocan. */
const lines = (axis) => {
  const all = [...DISTRICTS.flatMap((d) => (axis === 'v' ? d.v.map((p) => [p, d.h[0], d.h.at(-1) + 10]) : d.h.map((p) => [p, d.v[0], d.v.at(-1) + 10]))), ...LINKS.filter((l) => l[0] === axis).map((l) => l.slice(1))].sort((a, b) => a[0] - b[0] || a[1] - b[1]), out = [];
  for (const [p, a, b] of all) { const q = out.at(-1); if (q && q.p === p && a <= q.b + 1) q.b = Math.max(q.b, b); else out.push({ p, a, b }); } return out;
};
/** Todas las calles por tramos: p es el borde norte u oeste; a y b, de dónde a dónde va. */
export const STREETS = { v: lines('v'), h: lines('h') };
/** Cruces: qué brazos tiene cada uno (n, s, o, e). */
export const CROSSES = STREETS.v.flatMap((v) => STREETS.h.filter((h) => h.p + 10 > v.a && h.p < v.b && v.p + 10 > h.a && v.p < h.b).map((h) => ({ v: v.p, h: h.p, n: v.a < h.p - 4, s: v.b > h.p + 14, o: h.a < v.p - 4, e: h.b > v.p + 14 })));
export const cellAt = (x, z) => CELLS.find((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
export const districtAt = (x, z, pad = 14) => DISTRICTS.find((d) => x > d.v[0] - pad && x < d.v.at(-1) + 10 + pad && z > d.h[0] - pad && z < d.h.at(-1) + 10 + pad);
/** ¿Cae dentro de la calzada? */
export const onRoad = (x, z, pad = 0) => STREETS.h.some((q) => z > q.p - pad && z < q.p + 10 + pad && x > q.a - pad && x < q.b + pad) || STREETS.v.some((q) => x > q.p - pad && x < q.p + 10 + pad && z > q.a - pad && z < q.b + pad);
/** El río baja de la sierra al mar, entre el oeste y el centro. */
export const RIVER = { half: 14, x: (z) => -92 + 10 * Math.sin(z / 88) + 5 * Math.sin(z / 37 + 1) };
export const BRIDGES = STREETS.h.filter((q) => q.a < -130 && q.b > -50).map((q) => q.p);
/** La orilla no es recta: muelle de carga al oeste, desembocadura, playa larga y marina al este. */
const ease = (t) => t * t * (3 - 2 * t), ramp = (x, a, b, p, q) => p + (q - p) * ease(Math.max(0, Math.min(1, (x - a) / (b - a))));
export const shore = (x) => (x < -60 ? ramp(x, -192, -120, 400, 452) : x < 100 ? ramp(x, -60, -20, 452, 490) + 3 * Math.sin(x / 31) * ease(Math.max(0, Math.min(1, (x + 20) / 40))) : ramp(x, 400, 446, 490 + 3 * Math.sin(x / 31), 384));
export const S = 1.25; // los fondos se construyen un 25 % más grandes para jugar con holgura
export const TALL = 3.9; // altura de la planta baja
