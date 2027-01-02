// Lo que hay en las aceras: qué es cada cosa, dónde está y cuánto ocupa. Todo sale de reglas para no tapar puertas ni pasos.
import { CROSSES, H, ROADS, W } from './ciudad.js';
import { CLASSIC, BLOCKS } from './edificios.js';
import { CIVILIANS, COP_SPAWNS, GUARDS } from './gente.js';
import { LAMPS, PLANTS, VANS } from './muebles.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Tamaño en planta [largo de acera, fondo, alto]. Alto 0: no estorba. */
export const SIZE = { papelera: [0.55, 0.5, 1], hidrante: [0.4, 0.4, 0.8], banco: [1.8, 0.6, 0.9], buzon: [0.5, 0.5, 1.3], parquimetro: [0.3, 0.3, 0], bicis: [2, 0.7, 1], moto: [1.9, 0.75, 1.1], scooter: [1.7, 0.7, 1.1], arbol: [0.5, 0.5, 2.6], quiosco: [2.6, 1.3, 2.6], parada: [4, 1.3, 2.5], carrito: [1.9, 1, 1.2], cabina: [0.9, 0.9, 2.4], armario: [1, 0.5, 1.3], mesa: [1.6, 0.9, 0.8], flores: [2.4, 0.7, 0.9], fruta: [2.4, 0.8, 1], libros: [2, 0.6, 1], expendedora: [1, 0.8, 1.9], cajero: [0.9, 0.6, 1.9], helado: [0.7, 0.7, 1.9], arcade: [0.9, 0.9, 1.8], obra: [5, 3, 0] };
const LOOSE = new Set(['cono', 'caja', 'bolsa', 'cubo', 'silla', 'cartel']);
const strips = [...ROADS.h.flatMap((r) => [{ along: 'x', c: r - 0.75, face: 1 }, { along: 'x', c: r + 10.75, face: -1 }]), ...ROADS.v.flatMap((r) => [{ along: 'z', c: r - 0.75, face: 1 }, { along: 'z', c: r + 10.75, face: -1 }])];
const MIX = ['arbol', 'papelera', 'banco', 'moto', 'parquimetro', 'arbol', 'hidrante', 'bicis', 'papelera', 'scooter', 'arbol', 'buzon', 'banco', 'parquimetro', 'armario', 'moto', 'arbol', 'cabina'];
const BY_SIGN = [[/TINTO/, ['mesa', 'mesa', 'mesa']], [/FLORES/, ['flores', 'flores', 'flores']], [/AREPAS|EMPANADAS/, ['mesa', 'expendedora', 'mesa']], [/LIBRER/, ['libros', 'libros']], [/HELADER/, ['helado', 'mesa', 'mesa']], [/ARCADE/, ['arcade', 'arcade', 'expendedora']], [/BICIS/, ['bicis', 'bicis']], [/PANADER/, ['mesa', 'fruta']], [/RAMEN/, ['mesa', 'expendedora']], [/FARMACIA/, ['cajero', 'expendedora']], [/DISCOS/, ['libros', 'libros']], [/./, ['expendedora', 'armario']]];

export const STREET = [];
/** Cosas que un coche puede mandar volando. */
export const LOOSE_THINGS = [];
const taken = [];
const free = (x, z, r) => x > 1.5 && z > 1.5 && x < W - 1.5 && z < H - 1.5 && !taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r);
const put = (kind, x, z, ry, side = false) => { const [l, d, h] = SIZE[kind], w = side ? d : l, q = side ? l : d; taken.push([x, z, l / 2 + 0.35]); STREET.push({ kind, x: x - w / 2, z: z - q / 2, w, d: q, h, cx: x, cz: z, ry }); };
for (const [x, z] of LAMPS) taken.push([x, z, 0.5]);
for (const [, x, z] of PLANTS) taken.push([x, z, 0.9]);
for (const v of VANS) taken.push([v.x, v.z, 1.6]);
for (const b of CLASSIC) if (b.open) taken.push([b.cx, b.cz + (b.f === 's' ? 2 : -2), b.id === 'bodega' ? 5 : 3.1]);
for (const [x, z] of [...CIVILIANS, ...COP_SPAWNS, ...GUARDS.filter((g) => !g.lv).flatMap((g) => g.pts)]) taken.push([x, z, 0.9]);
// esquinas libres para cruzar y para los semáforos
for (const x of ROADS.v) for (const z of ROADS.h) for (const a of [-2, 12]) for (const b of [-2, 12]) taken.push([x + a, z + b, 3.4]);
export const STOPS_OLD = [[76, 38.9, 'Banco del Neón'], [146, 107.2, 'Casino'], [13, 95, 'Casco antiguo']];
put('parada', 76, 38.9, 0); put('parada', 146, 107.2, Math.PI); put('parada', 13, 95, 0); put('quiosco', 50, 37.6, 0); put('quiosco', 188, 52.6, Math.PI); put('quiosco', 86, 93.4, 0); put('carrito', 145, 51.6, Math.PI); put('carrito', 176.5, 94.6, 0); put('carrito', 34, 111.4, Math.PI); put('carrito', 70.6, 60, -Math.PI / 2, true);
// pegado a la fachada de cada bloque, lo suyo
for (const b of BLOCKS) { const list = BY_SIGN.find(([re]) => re.test(b.sign))[1], s = b.f === 's' ? 1 : -1; list.forEach((kind, i) => { const x = b.cx + (i - (list.length - 1) / 2) * 3.4, z = b.cz + s * (SIZE[kind][1] / 2 + 0.25); if (free(x, z, 0.8)) put(kind, x, z, s > 0 ? 0 : Math.PI); }); }
// junto al bordillo, una mezcla que no se repite igual
strips.forEach((s, n) => { const len = s.along === 'x' ? W : H; for (let p = 4 + (n % 3), i = n * 5; p < len - 3; p += 3.4 + rnd() * 2.4) { const kind = MIX[i % MIX.length], x = s.along === 'x' ? p : s.c, z = s.along === 'x' ? s.c : p; if ((s.along === 'x' ? ROADS.v : ROADS.h).some((r) => p > r - 4.6 && p < r + 14.6) || !free(x, z, SIZE[kind][0] / 2)) continue; put(kind, x, z, s.along === 'x' ? (s.face > 0 ? 0 : Math.PI) : s.face > 0 ? Math.PI / 2 : -Math.PI / 2, s.along === 'z'); i++; } });
const loose = (kind, x, z, ry = rnd() * 6) => LOOSE.has(kind) && LOOSE_THINGS.push({ kind, x, z, ry });
// zona de obras, basura de restaurantes y cajas sueltas
for (const [x, z] of [[108.4, 97], [110.4, 98.2], [113, 98.2], [115, 97]]) loose('cono', x, z, 0);
for (const [x, z] of [[58.4, 84], [58.4, 87], [57, 89.4]]) loose('cono', x, z, 0);
for (const b of BLOCKS) { const s = b.f === 's' ? 1 : -1, x = b.cx + b.hw - 0.8, z = b.cz + s * 0.8; for (const [kind, a, c] of [['cubo', 0, 0], ['bolsa', -0.8, 0.15], ['bolsa', -1.3, -0.1], ['caja', -1.9, 0.1]]) if (free(x + a, z + s * c, 0.2)) loose(kind, x + a, z + s * c, kind === 'cubo' ? (s > 0 ? 0 : Math.PI) : undefined); if (free(b.cx - b.hw + 1.6, b.cz + s * 1.6, 0.3)) loose('cartel', b.cx - b.hw + 1.6, b.cz + s * 1.6, s > 0 ? 0 : Math.PI); }
for (const o of STREET) if (o.kind === 'mesa') for (const a of [-0.75, 0.75]) loose('silla', o.cx + a * Math.cos(o.ry), o.cz - a * Math.sin(o.ry) + (Math.cos(o.ry) > 0 ? 0.25 : -0.25), o.ry + (a > 0 ? -1.4 : 1.4));
/** Semáforos: poste, hacia dónde mira y a qué eje manda. */
export const SIGNALS = ROADS.v.flatMap((v, i) => ROADS.h.flatMap((h, j) => [
  { x: v - 3.9, z: h + 10.85, along: 'x', dir: 1, arm: [0, -1] }, { x: v + 13.9, z: h - 0.85, along: 'x', dir: -1, arm: [0, 1] },
  { x: v - 0.85, z: h - 3.9, along: 'z', dir: 1, arm: [1, 0] }, { x: v + 10.85, z: h + 13.9, along: 'z', dir: -1, arm: [-1, 0] },
].map((s) => ({ ...s, v, h, cross: i * 2 + j }))));
const S4 = ({ v, h, n, s, o, e }) => (n + s + o + e < 3 ? [] : [
  ...(o ? [{ x: v - 3.9, z: h + 10.85, along: 'x', dir: 1, arm: [0, -1] }] : []), ...(e ? [{ x: v + 13.9, z: h - 0.85, along: 'x', dir: -1, arm: [0, 1] }] : []),
  ...(n ? [{ x: v - 0.85, z: h - 3.9, along: 'z', dir: 1, arm: [1, 0] }] : []), ...(s ? [{ x: v + 10.85, z: h + 13.9, along: 'z', dir: -1, arm: [-1, 0] }] : []),
]);
/** Los cruces de la ciudad nueva. */
export const SIGNALS_NEW = CROSSES.flatMap((c, i) => (ROADS.v.includes(c.v) && ROADS.h.includes(c.h) ? [] : S4(c).map((s) => ({ ...s, v: c.v, h: c.h, cross: (i * 3) % 4 }))));
export const STREET_SOLIDS = STREET.filter((o) => o.h);
