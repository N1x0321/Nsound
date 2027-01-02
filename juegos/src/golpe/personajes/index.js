// Entrada de los personajes: carga las hojas y entrega cada dibujo ya montado.
import { CW, CH, canvas, loadImg } from './lienzo.js';
import { compose } from './postura.js';
import { KINDS, recolor } from './uniformes.js';
import { bags } from './equipo.js';

const urls = import.meta.glob('../arte/{personaje,perros,bolsos}/*.webp', { eager: true, query: '?url', import: 'default' });
export const SPRITE = { w: 1.137, h: 1.963, base: 13 / CH };

const sheets = new Map();
async function sheetOf(kind, outfit) {
  const key = kind === 'hero' ? outfit : kind;
  if (sheets.has(key)) return sheets.get(key);
  const def = KINDS[kind];
  const img = await loadImg(urls[`../arte/personaje/${def ? def.sheet : outfit}.webp`]);
  const out = def ? recolor(img, def) : img;
  sheets.set(key, out);
  return out;
}
let dogs;
export async function loadArt(outfit) {
  [dogs, bags.mochila, bags.bolso] = await Promise.all(['perros/perros', 'bolsos/mochila', 'bolsos/bolso'].map((n) => loadImg(urls[`../arte/${n}.webp`])));
  await Promise.all([sheetOf('hero', outfit), ...Object.keys(KINDS).map((k) => sheetOf(k))]);
}
export const loadOutfit = (o) => sheetOf('hero', o);

const cache = new Map();
/** Lienzo listo; se reutiliza. down: tumbado. */
export function person(o) {
  const hero = o.kind === 'hero', sheet = sheets.get(hero ? o.outfit : o.kind) || sheets.values().next().value;
  const key = [o.kind, hero ? o.outfit : '', o.view, o.phase, +!!o.armed, +!!o.mask, o.bag || '', o.armed ? o.gun : '', +!!o.down, +!!o.crouch, +!!o.low].join();
  let cv = cache.get(key);
  if (!cv) {
    const full = compose(sheet, o.down ? { ...o, view: 'front', phase: 0, armed: false } : { gun: 'pistola', ...o });
    const k = hero ? 1 : 0.75;
    cv = canvas(Math.round((o.down ? CH : CW) * k), Math.round((o.down ? CW : CH) * k));
    const g = cv.getContext('2d'); g.scale(k, k);
    if (o.down) { g.translate(CH / 2, CW / 2); g.rotate(Math.PI / 2); g.drawImage(full, -CW / 2, -CH / 2); } else g.drawImage(full, 0, 0);
    cache.set(key, cv);
  }
  return cv;
}
/** Perros: 0 sentado, 3 de pie, 4-9 caminando, 11 jadeando, 14-15 de frente, 16-17 de espaldas. */
export function dog(kind, frame) {
  const key = `perro${kind}${frame}`;
  if (!cache.has(key)) {
    const f = frame + (kind === 'beagle' ? 18 : 0), cv = canvas(240, 192);
    cv.getContext('2d').drawImage(dogs, (f % 6) * 240, Math.floor(f / 6) * 192, 240, 192, 0, 0, 240, 192);
    cache.set(key, cv);
  }
  return cache.get(key);
}
