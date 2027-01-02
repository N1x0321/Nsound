// La Mansión: plantas altas, garaje, bar de la piscina, faroles y arboleda.
import { TALL } from '../datos/ciudad.js';
import { byId } from '../datos/edificios.js';
import { TILE } from './texturas.js';

/** Devuelve las piezas de las plantas altas, que se ocultan al estar dentro. */
export function buildMansion(k) {
  const inner = [];
  const { scene, light, halo, lam, plain, glow, mtx, box, cyl, piece } = k;
  { const b = byId.mansion, x0 = 82.55, put3 = (n) => { const m = piece(n); m.position.set(x0, 0, b.cz); scene.add(m); return m; };
    inner.push(put3('casa-frente'), put3('casa-fondo')); put3('casa-garaje'); const bar = piece('bar'); bar.position.set(113.8, 0, 15.75 + 1.2); scene.add(bar);
    box(22.8, 0.5, 13, plain(0xe6e0d4, 0.8), mtx(82.4, 4.25, 9.4)); box(22.6, 0.06, 0.2, glow(0xffe2b0, 1.5), mtx(82.4, 3.98, 16)); box(8, TALL, 0.1, lam('piedra'), mtx(89.9, TALL / 2, 15.82), TILE.piedra);
    for (const s of [-1, 1]) box(0.14, 2.9, 0.3, glow(0xffdc9a, 1.5), mtx(84.35 + s * 1.5, 1.45, 15.9)); light(84.3, 3, 17.6, 0xffc98a, 40); light(76, 3, 18, 0xffb066, 30); light(97, 3, 19, 0xfff0dd, 34); light(114, 2.6, 21, 0xff4a5a, 40); light(114, 1.4, 28.5, 0x3fe0ff, 40);
    for (const [x, z] of [[82, 20], [86.6, 20], [82, 26], [86.6, 26]]) { cyl(0.05, 0.05, 2.6, plain(0x14141c), mtx(x, 1.3, z), 8); box(0.34, 0.5, 0.34, glow(0xffc04a, 1.5), mtx(x, 2.5, z)); light(x, 2.4, z, 0xffb040, 14); halo(x, 2.5, z, 0xffa030, 2.4); }
    for (const [n, x, z, r] of [['bosque1', 62, 2, 0.5], ['bosque1', 78, -4, 0], ['bosque2', 102, -5, 0], ['bosque1', 126, 0, -0.5]]) { const m = piece(n); m.position.set(x, 0, z); m.rotation.y = r; scene.add(m); } }
  return inner;
}
