// Personalidad de Nsound: la corona y el rayo del logo y las salas del HQ.

/** Rango según la parte acertada (de 0 a 1). */
export function rank(ratio) {
  if (ratio >= 0.85) return { icon: '👑', name: 'Rey del Búnker VIP' };
  if (ratio >= 0.6) return { icon: '⚡', name: 'Nivel Showroom' };
  if (ratio >= 0.3) return { icon: '🎧', name: 'Sonido de estudio' };
  return { icon: '🎚️', name: 'Calentando altavoces' };
}

/** Estrellas de una partida: cuántas dice cómo fue; con todo acertado, además la corona. Mismos cortes que el rango. */
export const stars = (ratio) => (ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0);
