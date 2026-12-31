/** Qué cambia en cada nivel. En «Al ritmo» cada uno suma un carril. chords: nota doble al empezar cada tantas frases; inner: y cada tantas notas. */
export const LEVELS = {
  facil: {
    label: 'Fácil',
    letra: { options: 2, lead: 6, help: '2 palabras y más tiempo' },
    ritmo: { lanes: 3, gap: 0.65, window: 0.3, perfect: 0.13, ahead: 2.4, chords: 0, help: '3 carriles · pocas notas y alguna larga' },
  },
  medio: {
    label: 'Medio',
    letra: { options: 4, lead: 4, help: '4 palabras' },
    ritmo: { lanes: 4, gap: 0.32, window: 0.22, perfect: 0.09, ahead: 2, chords: 2, help: '4 carriles · notas largas y dobles' },
  },
  dificil: {
    label: 'Difícil',
    letra: { options: 6, lead: 2, help: '6 palabras y menos tiempo' },
    ritmo: { lanes: 5, gap: 0.2, window: 0.15, perfect: 0.06, ahead: 1.4, chords: 1, inner: 6, help: '5 carriles · más rápido y muchas dobles' },
  },
};

/** Clave del récord: cada modo y nivel tiene el suyo. Las de «medio» son las de antes. */
export function recordKey(mode, level, id) {
  return (mode === 'ritmo' ? 'ritmo:' : '') + (level === 'medio' ? '' : level + ':') + id;
}
