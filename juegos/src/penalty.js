// Cada tres fallos se restan puntos. El precio va con lo que se gana en cada modo.
export const EVERY = 3;
export const COST = { ritmo: 500, letra: 150, escribir: 150 };

/** Apunta un fallo en la partida. lost: lo que ha costado este (0 si aún no tocaba o no había puntos). */
export function fail(state, mode) {
  const fails = (state.fails ?? 0) + 1;
  const lost = fails % EVERY ? 0 : Math.min(COST[mode], state.score);
  return { ...state, fails, lost, score: state.score - lost };
}
