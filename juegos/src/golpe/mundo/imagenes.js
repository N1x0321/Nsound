// Carga de imágenes y piezas con su distancia real (cada carpeta de arte trae su piezas.json).
const IMG = import.meta.glob('../arte/{fachadas,interiores,mansion,calle,cielo}/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' });
const PARTS = import.meta.glob('../arte/*/piezas.json', { eager: true, import: 'default' });
export const PIEZAS = Object.assign({}, ...Object.values(PARTS));
export const images = new Map();
const loadImg = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
export async function loadImages(onEach) {
  await Promise.all(Object.entries(IMG).map(async ([path, url]) => { images.set(path.split('/').pop().replace(/\.\w+$/, ''), await loadImg(url)); onEach?.(); }));
}
export const imageCount = Object.keys(IMG).length;
