// Modo «Al ritmo», sin pantalla. Las notas salen de los tiempos de la letra (una por sílaba, aproximada).
export const WINDOW = 0.22; // segundos de margen para tocar una nota
export const PERFECT = 0.09;
const MIN_GAP = 0.32; // separación mínima entre notas, para que se pueda jugar con los pulgares
const SYLLABLE = 0.3; // lo que dura cantada, como mucho: evita estirar notas en los silencios

export function buildNotes(lines) {
  const notes = [];
  let lane = 0;
  let last = -Infinity;
  lines.forEach((line, i) => {
    const syllables = (line.text.match(/[aeiouyáéíóúü]+/giu) || []).length;
    if (!syllables) return;
    const room = i + 1 < lines.length ? lines[i + 1].time - line.time : 4;
    const span = Math.min(room, syllables * SYLLABLE);
    const count = Math.max(1, Math.min(syllables, Math.floor(span / MIN_GAP)));
    for (let k = 0; k < count; k++) {
      const time = line.time + (span * k) / count;
      if (time - last < MIN_GAP - 0.001) continue;
      // Recorrido fijo por canción: repetirla sirve para aprendérsela
      lane = (lane + 1 + ((syllables + k * k + i) % 3)) % 4;
      notes.push({ time, lane });
      last = time;
    }
  });
  return notes;
}

export const start = () => ({ results: {}, score: 0, streak: 0, best: 0, hits: 0, muted: false, last: '' });

const miss = (s, results) => ({ ...s, results, streak: 0, muted: true, last: 'Fallo' });

/** Toque en un carril: acierta la nota más cercana de ese carril o, si no hay ninguna a tiempo, es fallo. */
export function tap(notes, s, lane, at) {
  let found = -1;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.lane !== lane || s.results[i] !== undefined || Math.abs(n.time - at) > WINDOW) continue;
    if (found < 0 || Math.abs(n.time - at) < Math.abs(notes[found].time - at)) found = i;
  }
  if (found < 0) return miss(s, s.results);
  const perfect = Math.abs(notes[found].time - at) <= PERFECT;
  const streak = s.streak + 1;
  const multiplier = Math.min(4, 1 + Math.floor(streak / 10));
  return {
    results: { ...s.results, [found]: true },
    score: s.score + (perfect ? 100 : 60) * multiplier,
    streak,
    best: Math.max(s.best, streak),
    hits: s.hits + 1,
    muted: false,
    last: perfect ? '¡Perfecto!' : 'Bien',
  };
}

/** Marca como falladas las notas que ya han pasado sin tocarse. */
export function expire(notes, s, at) {
  let results = null;
  for (let i = 0; i < notes.length && notes[i].time < at - WINDOW; i++) {
    if (s.results[i] !== undefined) continue;
    results ??= { ...s.results };
    results[i] = false;
  }
  return results ? miss(s, results) : s;
}
