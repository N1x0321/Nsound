// Modo «Escribe la letra», sin pantalla: qué palabra falta, qué letras se dan y cuánto tiempo hay.
import { LEVELS } from './levels.js';
import { WORD, usable, opening } from './game.js';
import { fold } from './search.js';

export const ROWS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
const PLAIN = /^[a-z]+$/;

/** ¿Vale la tecla para esa letra? Las tildes y la ñ no hacen falta: «mañana» se puede escribir «manana». */
export const matches = (letter, key) => fold(letter) === fold(key);

/** Palabras por escribir. given: posiciones ya puestas; keys: teclas encendidas (null, todas). No se solapan. */
export function buildSpelling(lines, random = Math.random, level = 'medio') {
  const { lead, extra, pace, min, max, given, spare } = LEVELS[level].escribir;
  const questions = [];
  let freeFrom = 0;
  for (let i = 0; i < lines.length; i++) {
    const { time, text } = lines[i];
    const previous = level === 'dificil' ? time : i > 0 ? lines[i - 1].time : 0;
    const open = Math.max(freeFrom, opening(previous, time, lead));
    const next = i + 1 < lines.length ? lines[i + 1].time : time + 5;
    const close = next + extra; // un poco más que la frase: hay que oírla y escribirla
    if (open > time || next - time < 1 || (text.match(WORD) || []).length < 3) continue;

    const words = [...text.matchAll(WORD)].filter(({ 0: w }) => usable(w) && w.length >= min && w.length <= max && PLAIN.test(fold(w)));
    const fits = words.map((m) => ({ m, hints: [...m[0]].map((_, k) => k).filter(given) }))
      .filter(({ m, hints }) => m[0].length - hints.length >= 2 && (m[0].length - hints.length) * pace + 1.5 <= close - Math.max(open, time - 1));
    if (!fits.length) continue;
    const { m, hints } = fits[Math.floor(random() * fits.length)];
    const answer = m[0].toLowerCase().normalize('NFC');
    let keys = null;
    if (spare) { // Fácil: solo quedan encendidas las letras de la palabra y unas cuantas más
      const own = new Set([...fold(answer)]);
      const others = [...'abcdefghijklmnopqrstuvwxyz'].filter((c) => !own.has(c));
      while (others.length > spare) others.splice(Math.floor(random() * others.length), 1);
      keys = [...own, ...others];
    }
    questions.push({ time, open, close, before: text.slice(0, m.index), after: text.slice(m.index + m[0].length), answer, given: hints, keys });
    freeFrom = close;
  }
  return questions;
}

/** Letras que descubre el boost: una de cada dos de las que faltan, y siempre queda alguna por escribir. */
export const reveal = (missing) => missing.filter((_, i) => i % 2 === 1);
