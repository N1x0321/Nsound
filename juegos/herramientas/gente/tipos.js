// Quién vive en la ciudad. Cada uno sale de una hoja del chico con otra ropa, otra piel, otro pelo y otros ojos.
import { eyes, gear } from '../../src/golpe/personajes/equipo.js';
import { HAIR } from './pelo.js';

const BLACK = [38, 32, 32], BROWN = [74, 44, 28], RED = [168, 62, 32], BLOND = [214, 170, 92], WHITE = [216, 214, 210];
/** sheet: de qué conjunto sale. do: peinado. iris: color de ojos; sin él, lleva gafas de sol. gun: con qué dispara. */
export const KINDS = {
  guard: { sheet: 'elegante', light: true, hem: 246, hair: BLACK, cloth: { c: [44, 46, 60], a: 0.1, k: 1.25, keep: (h, s, l, y, x, c) => y < 126 && l > 0.7 && c < 16 && Math.abs(x - 134) < 30 }, gear: 'guard', hand: '#f3c6a3', gun: 'pistola' },
  cop: { sheet: 'cuero', hair: [44, 32, 26], skin: [232, 176, 138], cloth: { c: [46, 92, 196], a: 0.18, k: 1.75, keep: (h, s, l, y, x, c) => l > 0.55 && c < 30 }, shoes: [34, 34, 42], gear: 'cop', hand: '#e8b08a', gun: 'pistola' },
  swat: { sheet: 'vaquera', camo: true, cloth: { c: [74, 84, 78], a: 0.2, k: 1.3 }, shoes: [30, 30, 34], pants: [66, 74, 70], gear: 'swat', hand: '#23262a', gun: 'rifle' },
  civ0: { sheet: 'rayas', hair: BROWN, iris: '#5a3820', do: 'barba', tint: BROWN },
  civ1: { sheet: 'verano', light: true, hair: BLACK, skin: [176, 118, 82], cloth: { c: [240, 96, 84], a: 0.1, k: 0.95, keep: (h, s) => h > 90 && h < 180 && s > 0.2 }, iris: '#2c1a12', do: 'rizo', tint: [58, 42, 38] },
  civ2: { sheet: 'rayo', dark: true, hem: 246, hair: RED, cloth: { c: [150, 110, 220], a: 0.35, k: 2.2, keep: (h, s, l) => l > 0.75 }, pants: [88, 96, 130], iris: '#2f6a4a', do: 'largo', tint: [190, 76, 40], size: [0.93, 0.95] },
  civ3: { sheet: 'cuero', hair: BLACK, skin: [150, 98, 70], cloth: { c: [214, 150, 48], a: 0.2, k: 1.9, keep: (h, s, l, y, x, c) => l > 0.55 && c < 30 }, shoes: [235, 235, 240] },
  civ4: { sheet: 'elegante', light: true, hem: 246, hair: BLOND, cloth: { c: [150, 38, 62], a: 0.05, k: 1.15, keep: (h, s, l, y, x, c) => y < 126 && l > 0.7 && c < 16 && Math.abs(x - 134) < 30 }, pants: [70, 72, 92], iris: '#35506e', do: 'coleta', tint: [226, 184, 108], size: [0.93, 0.96] },
  civ5: { sheet: 'paja', hem: 236, also: (h, s, l) => h > 185 && h < 235 && s > 0.25 && l > 0.4, cloth: { c: [226, 120, 160], a: 0.1, k: 1.05, keep: (h, s, l) => l > 0.92 || (h > 8 && h < 48) } },
  civ6: { sheet: 'base', hair: BROWN, skin: [206, 150, 112], do: 'gorra', tint: [186, 40, 48] },
  civ7: { sheet: 'abrigo', light: true, hair: BLACK, cloth: { c: [196, 142, 92], a: 0.05, k: 1.05, keep: (h, s) => h > 240 && h < 325 && s > 0.1 }, hem: 384, do: 'largo', tint: [64, 46, 42], size: [0.94, 0.97] },
  civ8: { sheet: 'bomber', hair: BROWN, skin: [224, 170, 132] },
  civ9: { sheet: 'rayas', light: true, hair: BLACK, skin: [138, 90, 66], cloth: { c: [70, 150, 150], a: 0.15, k: 1.2, keep: (h, s, l) => l > 0.88 }, pants: [58, 60, 74], do: 'gorro', tint: [212, 160, 52], iris: '#20140e' },
  civ10: { sheet: 'verano', light: true, hair: WHITE, cloth: { c: [126, 190, 132], a: 0.1, k: 0.95, keep: (h, s) => h > 90 && h < 180 && s > 0.2 }, iris: '#4a6a8a', do: 'barba', tint: [206, 204, 200] },
  civ11: { sheet: 'sudadera', hair: BLACK, skin: [232, 184, 150], dark: true, cloth: { c: [60, 168, 190], a: 0.3, k: 2, keep: (h, s, l) => l > 0.8 }, hem: 246, do: 'coleta', tint: [54, 44, 48], iris: '#3a2a20', size: [0.92, 0.94] },
};
/** Lo que se pinta encima del dibujo, en orden: ojos, peinado y uniforme. */
export function over(def) {
  return (g, view, at, still) => {
    if (def.iris && view !== 'atras' && !(still && view !== 'front' && view !== 'back')) eyes(g, view, at, def.iris, def.skin);
    if (def.do) HAIR[def.do](g, view, at, def.tint);
    if (def.gear) gear(g, def.gear, view === 'tres' ? 'front' : view, at);
  };
}
