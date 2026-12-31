// Modo «Al ritmo», sin pantalla. Las notas salen de los tiempos de la letra (una por sílaba, aproximada).
import { LEVELS } from './levels.js';

const SYLLABLE = 0.3; // lo que dura cantada, como mucho: evita estirar notas en los silencios

export function buildNotes(lines, level = 'medio') {
  const { lanes, gap } = LEVELS[level].ritmo;
  const notes = [];
  let lane = 0;
  let last = -Infinity;
  lines.forEach((line, i) => {
    const syllables = (line.text.match(/[aeiouyáéíóúü]+/giu) || []).length;
    if (!syllables) return;
    const room = i + 1 < lines.length ? lines[i + 1].time - line.time : 4;
    const span = Math.min(room, syllables * SYLLABLE);
    const count = Math.max(1, Math.min(syllables, Math.floor(span / gap)));
    for (let k = 0; k < count; k++) {
      const time = line.time + (span * k) / count;
      if (time - last < gap - 0.001) continue;
      // Recorrido fijo por canción: repetirla sirve para aprendérsela
      lane = (lane + 1 + ((syllables + k * k + i) % (lanes - 1))) % lanes;
      notes.push({ time, lane });
      last = time;
    }
  });
  return notes;
}

export const start = () => ({ results: {}, score: 0, streak: 0, best: 0, hits: 0, muted: false, last: '' });

const miss = (s, results) => ({ ...s, results, streak: 0, muted: true, last: 'Fallo' });

/** Toque en un carril: acierta la nota más cercana de ese carril o, si no hay ninguna a tiempo, es fallo. */
export function tap(notes, s, lane, at, level = 'medio') {
  const { window: margin, perfect: exact } = LEVELS[level].ritmo;
  let found = -1;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.lane !== lane || s.results[i] !== undefined || Math.abs(n.time - at) > margin) continue;
    if (found < 0 || Math.abs(n.time - at) < Math.abs(notes[found].time - at)) found = i;
  }
  if (found < 0) return miss(s, s.results);
  const perfect = Math.abs(notes[found].time - at) <= exact;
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
export function expire(notes, s, at, level = 'medio') {
  const margin = LEVELS[level].ritmo.window;
  let results = null;
  for (let i = 0; i < notes.length && notes[i].time < at - margin; i++) {
    if (s.results[i] !== undefined) continue;
    results ??= { ...s.results };
    results[i] = false;
  }
  return results ? miss(s, results) : s;
}
