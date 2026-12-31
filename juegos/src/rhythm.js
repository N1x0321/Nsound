// Modo «Al ritmo», sin pantalla. Las notas salen de los tiempos de la letra (una por sílaba, aproximada).
import { BOOST_SECONDS, CHARGE } from './boost.js';
import { LEVELS } from './levels.js';
import { fail } from './penalty.js';

const SYLLABLE = 0.3; // lo que dura cantada, como mucho: evita estirar notas en los silencios

const LONG = [0.55, 1.8]; // lo que puede durar una nota larga

/** Cada nota: { time, lane, hold? }. Larga (hold, en segundos) si la frase acaba y queda silencio; doble si hay dos a la vez. */
export function buildNotes(lines, level = 'medio') {
  const { lanes, gap, chords, inner } = LEVELS[level].ritmo;
  const notes = [];
  let lane = 0;
  let last = -Infinity;
  let phrase = 0;
  lines.forEach((line, i) => {
    const syllables = (line.text.match(/[aeiouyáéíóúü]+/giu) || []).length;
    if (!syllables) return;
    const room = i + 1 < lines.length ? lines[i + 1].time - line.time : 4;
    const span = Math.min(room, syllables * SYLLABLE);
    const count = Math.max(1, Math.min(syllables, Math.floor(span / gap)));
    let first = true;
    let end = null;
    for (let k = 0; k < count; k++) {
      const time = line.time + (span * k) / count;
      if (time - last < gap - 0.001) continue;
      // Recorrido fijo por canción: repetirla sirve para aprendérsela
      lane = (lane + 1 + ((syllables + k * k + i) % (lanes - 1))) % lanes;
      end = { time, lane };
      notes.push(end);
      if (chords && ((first && phrase % chords === 0) || (inner && !first && k % inner === 0))) notes.push({ time, lane: (lane + 2) % lanes });
      first = false;
      last = time;
    }
    if (!end) return;
    phrase++;
    const hold = Math.min(LONG[1], line.time + room - gap - end.time);
    if (hold >= LONG[0]) end.hold = hold;
  });
  return notes;
}

export const start = () => ({ results: {}, score: 0, streak: 0, best: 0, hits: 0, muted: false, last: '', charge: 0, boostUntil: 0, holds: {}, fails: 0, lost: 0 });

/** Por cuánto se multiplican los puntos: sube cada 10 seguidas, hasta ×4, y el rayo lo dobla. */
export const multiplier = (streak, boosted) => Math.min(4, 1 + Math.floor(streak / 10)) * (boosted ? 2 : 1);

// Con el rayo activo el fallo corta la racha, pero la canción sigue sonando y no cuenta para restar
function miss(s, results, at) {
  if (at < s.boostUntil) return { ...s, results, streak: 0, muted: false, last: 'Fallo' };
  const next = fail(s, 'ritmo');
  return { ...next, results, streak: 0, muted: true, last: next.lost ? `−${next.lost}` : 'Fallo' };
}

export function boost(s, at) {
  if (s.charge < CHARGE.ritmo) return s;
  return { ...s, charge: 0, boostUntil: at + BOOST_SECONDS, muted: false, last: '⚡ ×2' };
}

/** Toque en un carril: acierta la nota más cercana de ese carril o, si no hay ninguna a tiempo, es fallo. */
export function tap(notes, s, lane, at, level = 'medio') {
  const { window: margin, perfect: exact } = LEVELS[level].ritmo;
  let found = -1;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.lane !== lane || s.results[i] !== undefined || Math.abs(n.time - at) > margin) continue;
    if (found < 0 || Math.abs(n.time - at) < Math.abs(notes[found].time - at)) found = i;
  }
  if (found < 0) return miss(s, s.results, at);
  const perfect = Math.abs(notes[found].time - at) <= exact;
  const streak = s.streak + 1;
  const boosted = at < s.boostUntil;
  const times = multiplier(streak, boosted);
  const { time, hold } = notes[found];
  return {
    ...s,
    charge: boosted ? 0 : Math.min(CHARGE.ritmo, s.charge + 1),
    results: { ...s.results, [found]: true },
    score: s.score + (perfect ? 100 : 60) * times,
    holds: hold ? { ...s.holds, [lane]: { i: found, from: Math.max(at, time), until: time + hold, times, paid: 0 } } : s.holds,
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
  return results ? miss(s, results, at) : s;
}

const HOLD_POINTS = 100; // por segundo mantenido

/** Notas largas: suman mientras se mantienen y se cierran solas al acabar. */
export function keep(s, at) {
  const lanes = Object.keys(s.holds);
  if (!lanes.length) return s;
  const holds = {};
  let score = s.score;
  for (const lane of lanes) {
    const h = s.holds[lane];
    const due = Math.floor(Math.max(0, Math.min(at, h.until) - h.from) * HOLD_POINTS) * h.times;
    score += due - h.paid;
    if (at < h.until) holds[lane] = { ...h, paid: due };
  }
  return { ...s, score, holds };
}

/** Soltar antes de tiempo no es fallo: solo se deja de sumar. */
export function release(s, lane, at) {
  if (!s.holds[lane]) return s;
  const { [lane]: _, ...holds } = keep(s, at).holds;
  return { ...keep(s, at), holds };
}
