import { arte } from './Track.jsx';

export const PIECES = ['modo', 'nivel', 'dado', 'chip', 'buscar', 'fila'];

/** Colores y marcos de un artista como variables de CSS. */
export function skin({ id, color, color2, page, menu }) {
  return {
    '--c': color, '--c2': color2, '--page': page,
    ...Object.fromEntries(PIECES.map((p) => ['--' + p, `url(${arte(`${menu.art ?? id}-${p}`)})`])),
    ...Object.fromEntries(['modo', 'nivel', 'dado', 'chip'].map((p) => [`--${p}-in`, menu[p]])),
    // el marco del modo se dibujó para media fila y ahora hay tres: lo que sobresale por los lados, en proporción
    '--tercio-in': menu.modo.split(' ').map((v, i) => (i % 2 ? `${(parseFloat(v) * 1.5).toFixed(1)}%` : v)).join(' '),
  };
}
