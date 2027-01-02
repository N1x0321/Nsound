// La ciudad nueva: qué hay en cada manzana. Casas, torres, naves, árboles, farolas y suelos, todo como datos.
import { CELLS, DISTRICTS, onRoad, RIVER, shore, STREETS, X0, X1, Z0, Z1 } from './ciudad.js';
import { at, BUILDINGS, rectOf, VILLAS } from './edificios.js';
import { AIRPORT, HILLS, PLACES } from './lugares.js';
import { ARMOR, PARKED_MIX } from './coches.js';

let seed = 4177;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (a) => a[Math.floor(rnd() * a.length)];
const touch = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.z < b.z + b.d && a.z + a.d > b.z;
const WALK = 3.5; // acera
/** Lo que ya está ocupado: locales con puerta y lugares singulares. */
const busy = [...BUILDINGS.map((b) => rectOf(b, -b.hw - 0.6, b.hw + 0.6, -0.4, b.d + 0.6)), ...PLACES.filter((p) => p.area).map((p) => p.area)];

/** Edificios que se ven pero no se visitan: { f, cx, cz, hw, d, kind, sign }. */
export const LOTS = [];
/** Suelos que no son acera: [tipo, x, z, ancho, fondo]. */
export const PATCHES = [];
/** Objetos sueltos de la ciudad nueva: [qué, x, z, giro]. */
export const THINGS = [];
export const LAMPS_NEW = [];

const SIGNS = ['FARMACIA 24H', 'PANADERÍA LA ESPIGA', 'CAFÉ DEL PARQUE', 'PIZZERÍA ROMA', 'ラーメン · RAMEN', 'LIBRERÍA EL FARO', 'FERRETERÍA LA 33', 'ZAPATOS MILÁN', 'ÓPTICA CENTRAL', 'DROGUERÍA SAN JUAN', 'JUGOS TROPICAL', 'SUSHI KAI', 'TATTOO NEGRO', 'DISCOS LA AGUJA', 'FLORISTERÍA IRIS', 'PASTELERÍA DULCE', 'MÓVILES YA', 'BICIS EL PEDAL', 'VINILOS Y CAFÉ', 'EMPANADAS LA ABUELA', 'AREPAS EL PAISA', 'BAR LA ESQUINA', 'KARAOKE ルナ', 'CEVICHERÍA PACÍFICO', 'HAMBURGUESAS 24H', 'LAVANDERÍA EXPRÉS', 'PELUQUERÍA ROSA', 'VETERINARIA PATAS', 'GUITARRAS Y MÁS', 'CINE ESTRELLA', 'TEATRO MODERNO', 'HELADOS NIEVE', 'MERCADO DE PECES', 'SASTRERÍA FINA', 'RELOJERÍA TIC', 'ROPA AMERICANA', 'JUGUETES LUNA', 'TECNO PUNTO', 'BANCO POPULAR', 'SEGUROS ANDES', 'NOTARÍA 7', 'AGENCIA DE VIAJES', 'GALERÍA NORTE', 'SPA MANANTIAL', 'YOGA Y TÉ', 'COWORK 77', 'RADIO NSOUND', 'DISCOTECA 88'];
export const SIGN_LIST = SIGNS.map((text, i) => [text, [0x3ddc84, 0xffa94d, 0xffb060, 0xff5a3c, 0xff4fd8, 0xffd9a0, 0x6fe3ff, 0xffc83d, 0x4aa8ff, 0xa06bff, 0xff7ab8, 0x7fd8ff][i % 12]]);
/** Modelos por barrio: [clave, ancho, fondo, alto aproximado]. Se dibujan una vez y se repiten. */
export const MODELS = {
  ladrillo4: [14, 16, 17.5], ladrillo6: [14, 16, 23.9], ladrillo5e: [10, 16, 20.7], colonial3: [14, 16, 14.6], colonial4: [14, 16, 17.9], colonial3e: [10, 16, 14.6], brutal5: [14, 16, 20.7], brutal7: [14, 16, 27.1], brutal5e: [10, 16, 20.7], cristal6: [14, 16, 23.9], cristal9: [14, 16, 33.5], cristal7e: [10, 16, 27.1],
  torre16: [24, 22, 60], torre22: [24, 22, 82], torre28: [24, 22, 104], torre19: [24, 22, 71],
  casa1: [7.2, 7.6, 2.9], casa2: [7.2, 7.6, 5.85], casa3: [7.2, 7.6, 8.8], casa2b: [7.2, 7.6, 5.85], casa3b: [7.2, 7.6, 8.8],
  nave1: [26, 20, 10], nave2: [20, 20, 8.5], hotel9: [24, 16, 34], hotel12: [24, 16, 44], hotel7: [24, 16, 27.5],
};
const MIX = { barrio: [['ladrillo4', 'colonial3', 'brutal5', 'ladrillo6', 'colonial4'], ['ladrillo5e', 'colonial3e', 'brutal5e']], comercial: [['cristal6', 'brutal7', 'ladrillo6', 'cristal9', 'colonial4'], ['cristal7e', 'ladrillo5e', 'brutal5e']], hoteles: [['cristal6', 'colonial4', 'brutal5'], ['colonial3e', 'cristal7e']] };
let signAt = 0, last = '';
function lot(f, cx, cz, model, o = {}) {
  const [w, d, h] = MODELS[model], b = { f, cx, cz, hw: w / 2, d, h, model, ...o }, r = rectOf(b, -w / 2, w / 2, 0, d); if (busy.some((q) => touch(q, r))) return false;
  busy.push(r); LOTS.push({ ...b, r, sign: /^(casa|nave)/.test(model) ? -1 : signAt++ % SIGN_LIST.length }); return true;
}
/** Llena un lado de la manzana sin dejar huecos: mezcla frentes de 14 y 10 m alrededor de lo ya construido. */
function side(f, a, z, line, kinds, pass = 0) {
  const along = f === 's' || f === 'n' ? 'x' : 'z', blocks = busy.filter((q) => (along === 'x' ? q.z < line + (f === 'n' ? 16 : 0) && q.z + q.d > line - (f === 'n' ? 0 : 16) : q.x < line + (f === 'o' ? 16 : 0) && q.x + q.w > line - (f === 'o' ? 0 : 16))).map((q) => (along === 'x' ? [q.x, q.x + q.w] : [q.z, q.z + q.d])).filter(([p, q]) => q > a && p < z).sort((p, q) => p[0] - q[0]);
  const free = []; let from = a; for (const [p, q] of blocks) { if (p - from > 9) free.push([from, p]); from = Math.max(from, q); } if (z - from > 9) free.push([from, z]);
  for (const [p, q] of free) {
    let len = q - p; const gate = pass && len > 40 ? pass : 0; len -= gate; let best = [0, 0, 99]; for (let m = 0; m * 14 <= len; m++) { const n = Math.floor((len - m * 14) / 10), rest = len - m * 14 - n * 10; if (rest < best[2] - 0.5 || (rest < best[2] + 0.5 && m > best[0])) best = [m, n, rest]; }
    const list = [...Array(best[0]).fill(14), ...Array(best[1]).fill(10)].sort(() => rnd() - 0.5), gap = best[2] / (list.length + 1); let s = p + gap;
    list.forEach((w, i) => { if (gate && i === Math.floor(list.length / 2)) s += gate; const pool = kinds[w === 14 ? 0 : 1]; let model = pick(pool); if (model === last) model = pool[(pool.indexOf(model) + 1) % pool.length]; last = model; const c = s + w / 2; along === 'x' ? lot(f, c, line, model) : lot(f, line, c, model); s += w + gap; });
  }
}
/** Manzana cerrada con patio: cuatro frentes y algo dentro (jardín, cancha o aparcamiento). */
function ring(q, kinds) {
  const x0 = q.x0 + WALK, x1 = q.x1 - WALK, z0 = q.z0 + WALK, z1 = q.z1 - WALK; side('n', x0, x1, z0, kinds); side('s', x0, x1, z1, kinds);
  if (z1 - z0 < 60) { PATCHES.push(['callejon', x0, z0 + 16, x1 - x0, z1 - z0 - 32]); for (let x = x0 + 4; x < x1 - 3; x += 9) THINGS.push([pick(['basura', 'cajas', 'basura', 'palet']), x + rnd() * 3, (z0 + z1) / 2 + (rnd() - 0.5) * 3, pick([0, Math.PI])]); return; }
  side('o', z0 + 17, z1 - 17, x0, kinds, 5); side('e', z0 + 17, z1 - 17, x1, kinds, 5);
  const a = x0 + 16.6, b = x1 - 16.6, c = z0 + 16.6, d = z1 - 16.6, w = b - a, h = d - c, what = ['jardin', 'cancha', 'parking', 'jardin'][(q.c + q.r * 2) % 4]; PATCHES.push([what, a, c, w, h, q.c + q.r]);
  const cx = (a + b) / 2, cz = (c + d) / 2;
  if (what === 'jardin') { for (let i = 0; i < 16; i++) THINGS.push(['arbol', a + 3 + rnd() * (w - 6), c + 3 + rnd() * (h - 6), 0]); for (const [x, z, r] of [[-7, 0, Math.PI / 2], [7, 0, -Math.PI / 2], [0, -7, 0], [0, 7, Math.PI]]) THINGS.push(['banco', cx + x, cz + z, r]); THINGS.push(['fuente', cx, cz, 0], ['juegos', cx - 11, cz + 10, 0], ['juegos', cx + 11, cz - 10, 1.57]); }
  if (what === 'cancha') { THINGS.push(['aro', cx - 12, cz, Math.PI / 2], ['aro', cx + 12, cz, -Math.PI / 2], ['grada', cx, cz - 10.5, 0], ['grada', cx, cz + 10.5, Math.PI]); for (const x of [-15, 15]) for (const z of [-9, 9]) LAMPS_NEW.push([cx + x, cz + z, x < 0 ? 1.57 : -1.57]); for (let x = a + 3; x < b - 2; x += 7) THINGS.push(['arbol', x, c + 2.4, 0], ['arbol', x, d - 2.4, 0]); }
  if (what === 'parking') { for (let x = a + 4; x < b - 3; x += 9) THINGS.push(['arbol', x, c + 1.6, 0], ['seto', x, d - 1.4, 0], ['basura', x + 4, d - 1.4, Math.PI]); for (const z of [-9, 9]) LAMPS_NEW.push([cx, cz + z, 0]); THINGS.push(['palet', a + 3, cz, 0], ['cajas', b - 3, cz, 0]); }
}
const FILL = {
  barrio: (q) => ring(q, MIX.barrio), comercial: (q) => ring(q, MIX.comercial),
  hoteles(q) { const x0 = q.x0 + WALK, x1 = q.x1 - WALK, z0 = q.z0 + WALK, z1 = q.z1 - WALK; let x = x0; const free = busy.filter((r) => r.x < x1 && r.x + r.w > x0 && r.z < z1 && r.z + r.d > z1 - 16).map((r) => [r.x, r.x + r.w]).sort((a, b) => a[0] - b[0]); const spans = []; for (const [a, b] of free) { spans.push([x, a]); x = b; } spans.push([x, x1]);
    for (const [a, b] of spans) { const n = Math.floor((b - a) / 24.4), rest = b - a - n * 24, gap = rest > 12 ? 0.9 : rest / (n + 1); for (let i = 0; i < n; i++) lot('s', a + gap * (i + 1) + 24 * i + 12, z1, ['hotel9', 'hotel12', 'hotel7'][(q.c + i) % 3]); }
    side('s', x0, x1, z1, MIX.hoteles); side('n', x0, x1, z0, MIX.hoteles); side('o', z0 + 17, z1 - 17, x0, MIX.hoteles, 5); side('e', z0 + 17, z1 - 17, x1, MIX.hoteles, 5);
    const a = x0 + 16.6, b = x1 - 16.6, c = z0 + 16.6, d = z1 - 16.6, cx = (a + b) / 2, cz = (c + d) / 2; PATCHES.push(['piscina', a, c, b - a, d - c, q.c]); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) THINGS.push(['tumbona', cx - 11 + i * 3.1, cz + s * 9.4, s > 0 ? Math.PI : 0]); for (const sx of [-1, 1]) for (const z of [-13, -5, 5, 13]) THINGS.push(['palmera', cx + sx * (Math.min(b - a, 46) / 2 - 2.4), cz + z, 0]); THINGS.push(['barra', cx, cz + 15, Math.PI]); },
  centro(q) { const w = q.x1 - q.x0, tall = q.z1 - q.z0 > 60, n = Math.floor((w - 7) / 24.2), x = (i) => q.x0 + WALK + ((i + 0.5) * (w - 7)) / n, set = ['torre16', 'torre22', 'torre28', 'torre19']; for (let i = 0; i < n; i++) { lot('s', x(i), q.z1 - WALK, set[(i + q.c + q.r) % 4]); if (tall) lot('n', x(i), q.z0 + WALK, set[(i + q.c + q.r + 2) % 4]); }
    side('s', q.x0 + WALK, q.x1 - WALK, q.z1 - WALK, MIX.comercial); side('n', q.x0 + WALK, q.x1 - WALK, q.z0 + WALK, MIX.comercial);
    const c = tall ? q.z0 + 28.5 : q.z0 + 20, d = tall ? q.z1 - 28.5 : q.z0 + 21; if (tall) { PATCHES.push(['plaza', q.x0 + WALK, c, w - 7, d - c]); for (let i = 0; i < 7; i++) THINGS.push(['arbol', q.x0 + 8 + i * ((w - 16) / 6), c + 4, 0], ['arbol', q.x0 + 8 + i * ((w - 16) / 6), d - 4, 0]); THINGS.push(['fuente', (q.x0 + q.x1) / 2, (c + d) / 2, 0]); for (const s of [-1, 1]) for (const z of [-3, 3]) THINGS.push(['banco', (q.x0 + q.x1) / 2 + s * 14, (c + d) / 2 + z, z > 0 ? Math.PI : 0], ['puesto', (q.x0 + q.x1) / 2 + s * 26, (c + d) / 2 + z * 1.6, z > 0 ? Math.PI : 0]); } },
  comuna(q) { const rows = Math.floor((q.z1 - q.z0 - 7 + 2.6) / 18.4), gap = (q.z1 - q.z0 - 7 - rows * 15.8) / Math.max(1, rows - 1), n = 9, step = (q.x1 - q.x0 - 7) / n, kinds = ['casa2', 'casa3', 'casa1', 'casa2b', 'casa3b', 'casa2'];
    for (let r = 0; r < rows; r++) { const z = q.z0 + WALK + r * (15.8 + gap); for (let i = 0; i < n; i++) { const x = q.x0 + WALK + (i + 0.5) * step; lot('n', x, z, kinds[Math.floor(rnd() * 6)], { tone: Math.floor(rnd() * 8) }); lot('s', x, z + 15.8, kinds[Math.floor(rnd() * 6)], { tone: Math.floor(rnd() * 8) }); } if (r) for (let i = 0; i < 6; i++) THINGS.push([pick(['maceta', 'moto', 'silla', 'maceta', 'cajas']), q.x0 + 8 + i * 12 + rnd() * 4, z - gap / 2 + (rnd() > 0.5 ? 1 : -1) * Math.max(0.2, gap / 2 - 0.75), rnd() > 0.5 ? 0 : Math.PI]); } },
  industria(q) { const tall = q.z1 - q.z0 > 60, n = 3, step = (q.x1 - q.x0 - 7) / n; for (let i = 0; i < n; i++) { const x = q.x0 + WALK + (i + 0.5) * step; lot('n', x, q.z0 + WALK, (i + q.r) % 2 ? 'nave2' : 'nave1'); if (tall || i % 2) lot('s', x, q.z1 - WALK, (i + q.c) % 2 ? 'nave1' : 'nave2'); }
    const c = q.z0 + 24, d = q.z1 - (tall ? 24 : 5); PATCHES.push(['patio', q.x0 + WALK, c, q.x1 - q.x0 - 7, d - c]); for (let i = 0; i < (tall ? 8 : 4); i++) THINGS.push([pick(['contenedor', 'contenedor', 'palet', 'tanque']), q.x0 + 11 + (i % 4) * 19, (c + d) / 2 + (tall ? (i > 3 ? 8 : -8) : 2), 0]); },
  parque(q) { const w = q.x1 - q.x0, h = q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; PATCHES.push(['parque', q.x0 + 2, q.z0 + 2, w - 4, h - 4]); for (let i = 0; i < 46; i++) { const x = q.x0 + 5 + rnd() * (w - 10), z = q.z0 + 5 + rnd() * (h - 10); if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4 || Math.hypot(x - cx, z - cz) < 13) continue; THINGS.push([rnd() > 0.25 ? 'arbol' : 'palmera', x, z, 0]); } THINGS.push(['fuente', cx, cz, 0], ['juegos', cx + 16, cz + 16, 0], ['juegos', cx - 16, cz - 16, 0], ['quiosco', cx + 9, cz - 6, 0]); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.78; THINGS.push(['banco', cx + Math.cos(a) * 9, cz + Math.sin(a) * 9, -a - Math.PI / 2]); LAMPS_NEW.push([cx + Math.cos(a) * 11, cz + Math.sin(a) * 11, a]); } },
};
// casco antiguo: las manzanas que daban al vacío se cierran con viviendas
const INFILL = [['n', -4.5, 54.5, -2.5], ['n', 139.5, 198.5, -2.5], ['s', 68, 126, 150.5], ['s', 139.5, 198.5, 150.5]];
for (const [, x0, , z] of INFILL) busy.push({ x: x0 - 0.1, z: z > 0 ? 131 : 16, w: 0.05, d: 1 });
for (const [f, a, b, z] of INFILL) side(f, a, b, z, MIX.barrio);
for (const q of CELLS) FILL[q.kind]?.(q);

// aceras de la ciudad nueva: farola, árbol y mobiliario junto al bordillo, sin tapar puertas ni esquinas
const STREETSIDE = ['papelera', 'banco', 'arbol', 'moto', 'parquimetro', 'arbol', 'hidrante', 'bicis', 'papelera', 'arbol', 'buzon', 'expendedora', 'arbol', 'scooter', 'armario', 'quiosco'], doors = BUILDINGS.filter((b) => b.far).map((b) => at(b, 0, -2));
export const old = (x, z) => x > -7 && x < 201 && z > -5 && z < 153;
/** Paradas de autobús: una por barrio, en la acera y mirando a la calle. */
export const STOPS = [];
for (const q of CELLS) {
  if (q.kind === 'casco') continue; let n = q.c * 7 + q.r * 3; const palms = q.kind === 'ricos' || q.kind === 'hoteles';
  for (const [x0, z0, x1, z1, ry] of [[q.x0, q.z0 + 0.75, q.x1, q.z0 + 0.75, Math.PI], [q.x0, q.z1 - 0.75, q.x1, q.z1 - 0.75, 0], [q.x0 + 0.75, q.z0, q.x0 + 0.75, q.z1, -Math.PI / 2], [q.x1 - 0.75, q.z0, q.x1 - 0.75, q.z1, Math.PI / 2]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len; let lamp = 6;
    for (let s = 6; s < len - 5; s += 4.4) { const x = x0 + ux * s, z = z0 + uz * s; if (s >= lamp) { LAMPS_NEW.push([x, z, ry]); lamp = s + 24; continue; } if (doors.some((d) => Math.hypot(d.x - x, d.z - z) < 4.5)) continue; if (VILLAS.some((v) => Math.abs(v.cx - x) < 4 && Math.abs(v.cz - z) < 26)) continue; if (!STOPS.some((o) => o.d === q.d) && ry === 0 && s > 14 && s < len - 14) { STOPS.push({ d: q.d, name: q.d === 'palmas2' ? 'Mirador de Las Palmas' : DISTRICTS.find((o) => o.id === q.d).name, x, z: z + 1.3 }); THINGS.push(['parada', x, z - 0.35, 0]); s += 3.4; continue; } let kind = STREETSIDE[n++ % STREETSIDE.length]; if (palms) kind = n % 3 ? (n % 3 === 1 ? 'palmera' : 'seto') : 'banco'; if (q.kind === 'industria' || q.kind === 'puerto') kind = ['bolardo', 'contenedorbasura', 'bolardo', 'palet'][n % 4]; if (q.kind === 'comuna') kind = ['maceta', 'moto', 'arbol', 'papelera', 'silla'][n % 5]; THINGS.push([kind, x, z, kind === 'quiosco' ? ry + Math.PI : ry]); }
  }
}
// malecón y playa
const reserved = PLACES.filter((p) => p.area).map((p) => p.area), clear = (x, z, r = 2) => !reserved.some((a) => x > a.x - r && x < a.x + a.w + r && z > a.z - r && z < a.z + a.d + r), PROM = 434;
for (let x = -44; x < 424; x += 11) { if (clear(x, PROM + 12, 1)) THINGS.push(['palmera', x, PROM + 2.2, 0]); THINGS.push([x % 3 ? 'banco' : 'papelera', x + 5, PROM + 8.6, 0]); LAMPS_NEW.push([x + 3, PROM + 1.2, Math.PI]); }
for (let x = -24; x < 398; x += 6.2) for (const z of [455, 463, 472]) { const a = x + (z % 2) * 3; if (!clear(a, z, 3) || z > shore(a) - 9 || rnd() < 0.2) continue; THINGS.push(['sombrilla', a, z, rnd() * 6], ['tumbona', a - 1, z + 0.5, 0], ['tumbona', a + 1, z + 0.5, 0]); }
for (let x = 10; x < 390; x += 74) if (clear(x, 478, 5)) THINGS.push(['socorrista', x, 477, 0]);
for (let x = -4; x < 390; x += 96) if (clear(x, 449, 6)) THINGS.push(['chiringuito', x, 449, 0]);
for (let x = -24; x < 420; x += 15) if (clear(x, 447)) THINGS.push(['palmera', x + rnd() * 5, 447 + rnd() * 3, 0]);
for (let x = 446; x < 620; x += 12) { THINGS.push(['palmera', x, 368, 0], ['banco', x + 5, 373, 0]); LAMPS_NEW.push([x + 3, 366.6, Math.PI]); }

// avenidas entre barrios: farolas y árboles a los dos lados
const inTown = (x, z, pad) => DISTRICTS.some((d) => x > d.v[0] - pad && x < d.v.at(-1) + 10 + pad && z > d.h[0] - pad && z < d.h.at(-1) + 10 + pad), bridge = (x, z) => Math.abs(x - RIVER.x(z)) < RIVER.half + 9;
for (const [axis, list] of Object.entries(STREETS)) for (const q of list) for (const s of [-1, 1]) { const line = s < 0 ? q.p - 2.2 : q.p + 12.2, ry = axis === 'h' ? (s < 0 ? 0 : Math.PI) : s < 0 ? Math.PI / 2 : -Math.PI / 2; let n = s > 0 ? 1 : 0; for (let a = q.a + 6; a < q.b - 4; a += 13, n++) { const x = axis === 'h' ? a : line, z = axis === 'h' ? line : a; if (inTown(x, z, 6) || onRoad(x, z, 1.4)) continue; if (n % 2) { const c = s < 0 ? q.p - 0.9 : q.p + 10.9; LAMPS_NEW.push(axis === 'h' ? [x, c, ry] : [c, z, ry]); } else if (!(axis === 'h' && bridge(x, z))) THINGS.push([n % 4 ? 'arbol' : 'seto', x, z, ry]); } }
/** El campo entre barrios: bosque, claros con flores, rocas y senderos. Nada de descampados vacíos. */
const hill = (x, z) => HILLS.some(([a, b, rx, rz]) => ((x - a) / rx) ** 2 + ((z - b) / rz) ** 2 < 1), wild = (x, z) => Math.sin(x / 47) * Math.cos(z / 39) + Math.sin((x + z) / 71);
export const FIELD = [];
for (let x = X0 + 5; x < X1 - 4; x += 8.5) for (let z = Z0 + 5; z < Z1 - 6; z += 8.5) {
  const a = x + (rnd() - 0.5) * 6, b = z + (rnd() - 0.5) * 6, k = rnd(), w = wild(a, b);
  if (inTown(a, b, 7) || onRoad(a, b, 4.6) || b > shore(a) - 6 || Math.abs(a - RIVER.x(b)) < RIVER.half + 3 || !clear(a, b, 3) || (a > AIRPORT.x0 - 3 && a < AIRPORT.x1 + 3 && b < -322) || (b > 430 && a > -60) || hill(a, b)) continue;
  const near = Math.abs(a - RIVER.x(b)) < RIVER.half + 9; if (near) { FIELD.push([k < 0.35 ? 'palmera' : k < 0.7 ? 'arbusto' : 'roca', a, b, k * 6]); continue; }
  FIELD.push([w > 0.25 ? (k < 0.5 ? 'pino' : k < 0.86 ? 'arbol' : 'arbusto') : w > -0.6 ? (k < 0.34 ? 'arbol' : k < 0.5 ? 'pino' : k < 0.72 ? 'arbusto' : k < 0.84 ? 'flores2' : k < 0.9 ? 'roca' : 'hierba') : k < 0.3 ? 'flores2' : k < 0.5 ? 'arbusto' : k < 0.6 ? 'roca' : k < 0.72 ? 'arbol' : 'hierba', a, b, k * 6]);
}
THINGS.push(...FIELD);

/** Coches aparcados junto al bordillo: uno o dos por manzana, sin tapar entradas. */
export const PARKED = [{ model: ARMOR, x: 411, z: -14.2, along: 'x' }, { model: 'taxi', x: 84, z: 425.1, along: 'x' }, { model: 'taxi', x: 78, z: -318.9, along: 'x' }, { model: 'taxi', x: 112, z: -318.9, along: 'x' }, { model: 'taxi', x: 292, z: 155.1, along: 'x' }];
{ let n = 0; for (const q of CELLS) { if (['casco', 'ricos', 'golf', 'puerto', 'lago'].includes(q.kind)) continue; for (const [z, k] of [[q.z1 + 1.1, 0], [q.z0 - 1.1, 1]]) { if ((q.col + q.row + k) % 2) continue; const [model, color] = PARKED_MIX[n++ % PARKED_MIX.length], x = q.x0 + 13 + rnd() * (q.x1 - q.x0 - 26); if (doors.some((d) => Math.abs(d.x - x) < 7 && Math.abs(d.z - z) < 9) || PARKED.some((p) => Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 4) || !onRoad(x, z)) continue; PARKED.push({ model, color, x, z, along: 'x', flip: k > 0 }); } } }
/** Paseos de la ciudad nueva: la acera de cada manzana. */
export const WALKS_NEW = CELLS.filter((q) => q.kind !== 'casco').map((q) => [[q.x0 + 2.2, q.z0 + 2.2], [q.x1 - 2.2, q.z0 + 2.2], [q.x1 - 2.2, q.z1 - 2.2], [q.x0 + 2.2, q.z1 - 2.2]]).concat([[[-30, 440], [200, 440]], [[200, 440], [410, 440]], [[-20, 468], [84, 468]], [[112, 468], [380, 468]], [[450, 370], [620, 370]]]);
/** Tamaño de lo que estorba: [ancho, fondo, alto]. Lo que no sale aquí se atraviesa. */
export const THING_SIZE = { arbol: [0.5, 0.5, 2.6], palmera: [0.5, 0.5, 2.6], banco: [1.8, 0.6, 0.9], papelera: [0.5, 0.5, 1], moto: [1.9, 0.75, 1.1], scooter: [1.7, 0.7, 1.1], hidrante: [0.4, 0.4, 0.8], bicis: [2, 0.7, 1], buzon: [0.5, 0.5, 1.3], expendedora: [1, 0.8, 1.9], parada: [4, 1.3, 2.5], armario: [1, 0.5, 1.3], quiosco: [2.6, 1.3, 2.6], basura: [1.9, 1.1, 1.4], contenedorbasura: [1.9, 1.1, 1.4], cajas: [1.3, 1, 1.5], palet: [1.3, 1.3, 1.1], fuente: [5, 5, 1], juegos: [4.6, 3, 2.4], grada: [12, 1.8, 1.1], aro: [0.5, 0.5, 3], seto: [3, 0.9, 1.1], barra: [5, 1.6, 1.2], puesto: [2.4, 1.6, 2.4], maceta: [0.7, 0.7, 1], contenedor: [6.1, 2.5, 2.6], tanque: [4, 4, 6], bolardo: [0.3, 0.3, 0.9], tumbona: [0.7, 1.9, 0.4], pino: [0.5, 0.5, 2.6], roca: [1.5, 1.3, 1], sombrilla: [0.14, 0.14, 2.2], socorrista: [2, 2, 3], chiringuito: [6, 3, 2.8] };
const quarter = (ry) => Math.abs(Math.sin(ry)) > 0.7;
const own = THINGS.filter(([k, x, z]) => !(THING_SIZE[k] && (onRoad(x, z, 0.1) || old(x, z) || busy.some((q) => x > q.x - 0.3 && x < q.x + q.w + 0.3 && z > q.z - 0.3 && z < q.z + q.d + 0.3)))); THINGS.length = 0; THINGS.push(...own);
/** Todo lo que para el paso en la ciudad nueva. */
export const CITY_SOLIDS = [
  ...LOTS.map((l) => ({ ...l.r, h: 12, fill: true })),
  ...THINGS.filter(([k]) => THING_SIZE[k]).map(([k, x, z, ry]) => { const [w, d, h] = THING_SIZE[k], q = quarter(ry); return { x: x - (q ? d : w) / 2, z: z - (q ? w : d) / 2, w: q ? d : w, d: q ? w : d, h }; }),
  ...PLACES.flatMap((p) => p.solids || []),
  // el mar y la valla del aeropuerto
  ...PLACES.find((p) => p.id === 'mar').solids,
].filter((s, i, a) => a.indexOf(s) === i);
/** Salidas: las avenidas que llegan al borde del mapa. */
export const EXITS = STREETS.h.flatMap((q) => [...(q.a <= X0 ? [{ x: X0, z: q.p + 5, ry: Math.PI / 2, name: 'AUTOPISTA SUR' }] : []), ...(q.b >= X1 ? [{ x: X1, z: q.p + 5, ry: -Math.PI / 2, name: 'RUTA DE LA SIERRA' }] : [])]);
export const POSTS_NEW = LAMPS_NEW.filter(([x, z]) => !old(x, z)).map(([x, z]) => [x, z, 0.14]);
