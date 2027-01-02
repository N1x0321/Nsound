// Reglas del juego, sin pantalla: se prueban con Node.

export const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const FILLER = new Set(('que los las una unos unas del por con para como pero más mas sin sobre este esta eso esa ese ' +
  'the and you your that this with for from are was but not all yeah ooh uoh').split(' '));
import { LEVELS } from './levels.js';

export const LEAD = LEVELS.medio.letra.lead; // segundos mínimos para pensar antes de que empiece la línea

const AHEAD = 3; // segundos de más, como mucho, entre que sale la pregunta y se canta la frase: ni en la intro ni en un solo
/** Cuándo sale la pregunta: con la frase anterior, pero sin esperar todo un silencio largo. */
export const opening = (previous, time, lead) => Math.max(0, Math.min(Math.max(previous, time - lead - AHEAD), time - lead));

export const usable = (w) => w.length >= 3 && !FILLER.has(w.toLowerCase());

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Preguntas de una canción. Cada una: la línea con hueco, sus opciones y su ventana de tiempo. No se solapan. */
export function buildQuestions(lines, random = Math.random, level = 'medio') {
  const { options, lead } = LEVELS[level].letra;
  const vocabulary = new Map();
  for (const l of lines) for (const w of l.text.match(WORD) || []) if (usable(w)) vocabulary.set(w.toLowerCase(), w.toLowerCase());

  const questions = [];
  let freeFrom = 0;
  for (let i = 0; i < lines.length; i++) {
    const { time, text } = lines[i];
    const previous = level === 'dificil' ? time : i > 0 ? lines[i - 1].time : 0;
    const open = opening(previous, time, lead);
    const close = i + 1 < lines.length ? lines[i + 1].time : time + 5;
    if (open < freeFrom || close - time < 1) continue;

    const words = [...text.matchAll(WORD)].filter((m) => usable(m[0]));
    if (!words.length || (text.match(WORD) || []).length < 3) continue;
    const hit = words[Math.floor(random() * words.length)];
    const answer = hit[0].toLowerCase();

    // Falsas: de la misma canción y de largo parecido, para que no canten
    const wrong = shuffle([...vocabulary.keys()].filter((w) => w !== answer), random)
      .sort((a, b) => (Math.abs(a.length - answer.length) > 2) - (Math.abs(b.length - answer.length) > 2))
      .slice(0, options - 1);
    if (wrong.length < options - 1) continue;

    questions.push({
      time,
      open,
      close,
      before: text.slice(0, hit.index),
      after: text.slice(hit.index + hit[0].length),
      answer,
      options: shuffle([answer, ...wrong], random),
    });
    freeFrom = close;
  }
  return questions;
}

/** Puntos de un acierto: más cuanto antes, extra si es antes de oírla, y la racha multiplica (hasta ×4). Al escribir, cada letra fallada resta. */
export function points(question, answeredAt, streak, misses = 0) {
  const early = answeredAt < question.time;
  const left = Math.max(0, Math.min(1, (question.close - answeredAt) / (question.close - question.open)));
  const base = Math.max(50, 100 + Math.round(100 * left) + (early ? 100 : 0) - 25 * misses);
  const multiplier = Math.min(4, 1 + Math.floor(streak / 3));
  return { total: base * multiplier, early, multiplier };
}
