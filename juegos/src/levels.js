/** Qué cambia en cada nivel. En «Al ritmo» cada uno suma un carril. chords: nota doble al empezar cada tantas frases; inner: y cada tantas notas. */
export const LEVELS = {
  facil: {
    label: 'Fácil',
    letra: { options: 2, lead: 6, help: '2 palabras y más tiempo' },
    escribir: { lead: 6, extra: 3, pace: 0.8, min: 3, max: 8, lives: 5, spare: 6, given: (i) => i % 2 === 0, help: 'Letras de pista y menos teclas' },
    ritmo: { lanes: 3, gap: 0.65, window: 0.3, perfect: 0.13, ahead: 2.4, chords: 0, help: '3 carriles · pocas notas y alguna larga' },
  },
  medio: {
    label: 'Medio',
    letra: { options: 4, lead: 4, help: '4 palabras' },
    escribir: { lead: 4, extra: 2, pace: 0.6, min: 4, max: 10, lives: 4, given: (i) => i === 0, help: 'Te damos la primera letra' },
    ritmo: { lanes: 4, gap: 0.32, window: 0.22, perfect: 0.09, ahead: 2, chords: 2, help: '4 carriles · notas largas y dobles' },
  },
  dificil: {
    label: 'Difícil',
    letra: { options: 6, lead: 2, help: '6 palabras y menos tiempo' },
    escribir: { lead: 2, extra: 1, pace: 0.42, min: 5, max: 12, lives: 3, given: () => false, help: 'Palabras largas y sin pistas' },
    ritmo: { lanes: 5, gap: 0.2, window: 0.15, perfect: 0.06, ahead: 1.4, chords: 1, inner: 6, help: '5 carriles · más rápido y muchas dobles' },
  },
};

/** Los tres modos: name, en la cabecera; tab, en el botón del menú. */
export const MODES = {
  letra: { name: 'Atrapa la letra', tab: '🎤 Atrapa' },
  ritmo: { name: 'Al ritmo', tab: '🎸 Ritmo' },
  escribir: { name: 'Escribe la letra', tab: '⌨️ Escribe' },
};

/** Clave del récord: cada modo y nivel tiene el suyo. Las de «medio» son las de antes. */
export function recordKey(mode, level, id) {
  return (mode === 'letra' ? '' : mode + ':') + (level === 'medio' ? '' : level + ':') + id;
}
