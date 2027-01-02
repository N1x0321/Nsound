// Entrada de los personajes: el chico se monta al vuelo (ropa, arma, bolso); la gente y los perros vienen ya vestidos en hojas.
import GENTE from '../arte/gente/gente.json';
import { BAG_OF } from '../datos/conjuntos.js';
import { CW, CH, FOOT, PXM, canvas, loadImg } from './lienzo.js';
import { loadSheet } from './hojas.js';
import { compose } from './postura.js';
import { relief } from './relieve.js';
import { bags, gear } from './equipo.js';

const art = import.meta.glob('../arte/{gente,perros,bolsos}/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (n) => art[`../arte/${n}.webp`];
/** Detalle del dibujo del chico y de las hojas de la gente; lo fija el aparato. */
export const detail = { hero: 2, half: false, crowd: 1, kinds: 12 };

// ---- el chico
const sheets = new Map(), UNIFORM = { hand: '#f3c6a3', over: (g, view, at) => gear(g, 'guard', view === 'tres' || view === 'atras' ? 'front' : view, at) };
export async function loadOutfit(name) { if (!sheets.has(name)) { const s = await loadSheet(name, detail.half); if (name !== 'uniforme') for (const k of [...sheets.keys()]) if (k !== 'uniforme') sheets.delete(k); sheets.set(name, s); } return sheets.get(name); }
/** ¿Está lista la hoja de un conjunto? Si no, la pide. */
const asked = new Set();
export function dressed(name) { if (sheets.has(name)) return true; if (!asked.has(name)) { asked.add(name); loadOutfit(name).finally(() => asked.delete(name)); } return false; }
/** Nombre único de un dibujo del chico. */
export const keyOf = (o) => [o.outfit, o.still || o.view, o.still ? '' : o.phase, +!!o.armed, o.armed ? `${o.gun}-${o.finish}` : '', o.mask ? o.maskStyle || 'rayo' : '', o.bag || '', +!!o.low].join();
/** Su mochila o su bolsa ya dibujada, si el conjunto la trae y no lleva un arma en la mano. */
const ownBag = (o) => !!o.bag && !o.armed && !o.low && o.bag === BAG_OF[o.outfit];
export function person(o, k = detail.hero) {
  const sheet = sheets.get(o.outfit) || sheets.values().next().value, own = ownBag(o), still = o.still && (own && sheet.has(`${o.still}M`) ? `${o.still}M` : o.still);
  return compose(sheet, { gun: 'pistola', ...o, still, own, look: o.outfit === 'uniforme' ? UNIFORM : null }, k);
}
export const reliefOf = (cv) => relief(cv, 66, 114, 7);
/** Medidas de un dibujo del chico: [ancho, alto, apoyo x, apoyo y] en metros. */
export const HERO_BOX = [CW / PXM, CH / PXM, CW / 2 / PXM, FOOT / PXM];

// ---- la gente y los perros
export const atlas = {};
export const CIVS = Object.keys(GENTE).filter((k) => k.startsWith('civ'));
async function loadAtlas(name, dir = 'gente') {
  const d = GENTE[name], [map, rel] = await Promise.all([loadImg(url(`${dir}/${name}`)), loadImg(url(`${dir}/${name}-z`))]), m = d.k * PXM, [sx, sy] = d.size || [1, 1];
  const at = {}; for (const [n, [x, y, w, h, px, py]] of Object.entries(d.poses)) at[n] = { uv: [x / d.W, 1 - (y + h) / d.H, w / d.W, h / d.H], box: [(w / m) * sx, (h / m) * sy, (px / m) * sx, (py / m) * sy] };
  atlas[name] = { name, image: map, rel, at };
}
/** La hoja al tamaño que aguanta el aparato; se encoge al subirla para no ocupar dos veces. */
export function fitted({ image }) { if (detail.crowd >= 1) return image; const c = canvas(Math.round(image.width * detail.crowd), Math.round(image.height * detail.crowd)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height); return c; }
/** Cuánta gente distinta hay a la vez: en los móviles, menos hojas. */
export const faces = () => CIVS.slice(0, detail.kinds);
export async function loadArt(outfit) {
  [bags.mochila, bags.bolso] = await Promise.all(['bolsos/mochila', 'bolsos/bolso'].map((n) => loadImg(url(n))));
  await Promise.all([loadOutfit(outfit), loadAtlas('perros', 'perros'), ...['guard', 'cop', 'swat', ...faces()].map((k) => loadAtlas(k))]);
}
