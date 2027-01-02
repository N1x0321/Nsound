// Los locales. Cada uno se describe mirando a su fachada: x a la derecha y d hacia dentro.
/** f: hacia dónde mira la fachada (s, n, e, o). (cx, cz): centro de la fachada. */
const turn = { s: (b, x, d) => [b.cx + x, b.cz - d], n: (b, x, d) => [b.cx - x, b.cz + d], e: (b, x, d) => [b.cx - d, b.cz - x], o: (b, x, d) => [b.cx + d, b.cz + x] };
export const at = (b, x, d) => { const [wx, wz] = turn[b.f](b, x, d); return { x: wx, z: wz }; };
export function rectOf(b, x0, x1, d0, d1) {
  const p = at(b, x0, d0), q = at(b, x1, d1);
  return { x: Math.min(p.x, q.x), z: Math.min(p.z, q.z), w: Math.abs(p.x - q.x), d: Math.abs(p.z - q.z) };
}

// hw: medio ancho; d: fondo; open: medio ancho de la entrada; part: tabique con su puerta [centro, medio hueco]
const shop = (o) => ({ hw: 10.55, in: 9.2, d: 17.6, open: 6.2, part: 8.2, door: [0, 0.94], ...o });
export const BUILDINGS = [
  shop({ id: 'medallo', name: 'Medallo Exotics', f: 's', cx: 21.8, cz: 36.5, neon: 0xff3b4e, skin: 'medallo', stack: ['base', 'medio', 'club', 'rotulo'], feature: 'medallo-local', wall: 'ladrillo' }),
  shop({ id: 'banco', name: 'Banco del Neón', f: 's', cx: 43, cz: 36.5, neon: 0x3fd8ff, skin: 'medallo', hue: 195, sign: ['BANCO DEL NEÓN', 'CÁMARA ACORAZADA · 24H'], stack: ['base', 'club'], wall: 'marmol', door: [0, 1.5], part: 9 }),
  shop({ id: 'sneaker', name: 'Sneaker Vault', f: 's', cx: 151.6, cz: 36.5, neon: 0xff8a2a, skin: 'tokyo', hue: 55, sign: ['SNEAKER VAULT', 'EDICIONES ÚNICAS'], stack: ['base', 'medio'], feature: 'tenis', wall: 'concreto', door: [6.6, 0.94] }),
  shop({ id: 'estudio', name: 'Estudio Nsound', f: 's', cx: 173.4, cz: 36.5, neon: 0x4a8cff, skin: 'medallo', hue: 225, sign: ['ESTUDIO NSOUND', 'GRABACIÓN · MEZCLA · MASTER'], stack: ['base', 'medio', 'club'], feature: 'cuarto-pared', wall: 'madera', door: [7.6, 0.94] }),
  shop({ id: 'fusion', name: 'Fusion Garage', f: 'n', cx: 24, cz: 53.5, neon: 0xff4fa0, skin: 'tokyo', stack: ['base', 'medio', 'club', 'rotulo'], feature: 'tokyo-local', wall: 'ladrillo' }),
  shop({ id: 'hq', name: 'Nsound HQ', f: 'n', cx: 82, cz: 53.5, neon: 0x7c8cff, skin: 'tokyo', hue: -75, sign: ['NSOUND HQ', 'PRIVATE HQ'], stack: ['base', 'medio'], feature: 'hq-pared', wall: 'concreto', part: 15.2, door: null }),
  shop({ id: 'after', name: 'After · Nsound', f: 'n', cx: 106, cz: 53.5, neon: 0xff4fd8, skin: 'tokyo', sign: ['AFTER · NSOUND', '会員制 · 夜'], stack: ['base', 'club'], feature: 'tokyo-club-fondo', wall: 'concreto', door: [8, 0.94], part: 11.6 }),
  shop({ id: 'casino', name: 'Casino Provenza', f: 'n', cx: 160, cz: 53.5, neon: 0xffc83d, skin: 'medallo', hue: 45, sign: ['CASINO PROVENZA', 'ROOFTOP VIP · MEDALLO'], stack: ['base', 'club'], feature: 'medallo-club-fondo', wall: 'marmol', door: [8, 0.94], part: 11.6 }),
  shop({ id: 'joyeria', name: 'La Esmeralda', f: 's', cx: 30, cz: 92.5, neon: 0x35e59a, skin: 'medallo', hue: 150, sign: ['LA ESMERALDA', 'JOYERÍA · MEDELLÍN'], stack: ['base', 'medio'], feature: 'logo-esmeralda', wall: 'marmol', door: [6.6, 0.94] }),
  shop({ id: 'bodega', name: 'Bodega del Puerto', f: 'n', cx: 97, cz: 110, hw: 19, in: 18.6, d: 27, open: 4, part: null, door: null, neon: 0xff6a3d, sign: ['BODEGA DEL PUERTO', 'CARGA · DESCARGA'], wall: 'chapa', tall: 6 }),
  shop({ id: 'torre', name: 'Penthouse 77', f: 'n', cx: 162, cz: 110, neon: 0xb86bff, skin: 'tokyo', hue: -50, sign: ['PENTHOUSE 77', 'CALLE DEL NEÓN #7-77'], stack: ['base', 'club'], feature: 'ventanal', wall: 'madera', door: [-7.8, 0.94] }),
  shop({ id: 'mansion', name: 'La Mansión', f: 's', cx: 82.55, cz: 15.75, hw: 11.3, in: 11, d: 12.6, open: null, part: 7, door: [6.5, 0.94], neon: 0xffc46b, wall: 'madera' }),
];
export const byId = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

/** Edificios de relleno recortados de los fondos: piezas sin interior. El ancla es su esquina junto al local vecino. */
export const FILL = [
  ['medallo-izq', 's', 11, 36.5], ['tokyo-der', 's', 184.2, 36.5],
  ['tokyo-izq', 'n', 34.8, 53.5], ['tokyo-der', 'n', 13.2, 53.5],
  ['medallo-izq', 'n', 170.8, 53.5], ['medallo-der', 'n', 149.2, 53.5],
  ['medallo-izq', 's', 19.2, 92.5], ['medallo-der', 's', 40.8, 92.5],
  ['tokyo-izq', 's', 82, 92.5], ['tokyo-der', 's', 84.5, 92.5], ['medallo-izq', 's', 112, 92.5], ['medallo-der', 's', 113, 92.5],
  ['tokyo-izq', 's', 156, 92.5], ['medallo-der', 's', 157, 92.5], ['tokyo-izq', 's', 183, 92.5], ['tokyo-der', 's', 184, 92.5],
  ['tokyo-der', 'n', 151, 110], ['medallo-izq', 'n', 173, 110], ['tokyo-izq', 'n', 185.5, 110],
].map(([piece, f, x, z]) => ({ piece, f, cx: x, cz: z, side: piece.endsWith('izq') ? -1 : 1, w: 11.6, d: 15 }));
