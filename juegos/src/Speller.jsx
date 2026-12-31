import { useEffect, useRef, useState } from 'react';
import { ROWS, matches, reveal } from './write.js';

const NONE = { answer: '', given: [] };

/** Casillas de la palabra y teclado propio. onDone(acertada, fallos) se llama una vez por palabra. */
export default function Speller({ question = NONE, lives, boosted, answered, active, onDone }) {
  const letters = [...question.answer];
  const state = useRef({ known: question.given, typed: [], misses: 0, over: false });
  const [, redraw] = useState(0);
  const [flash, setFlash] = useState(null); // última tecla: { key, ok, n }
  const s = state.current;
  const missing = letters.map((_, i) => i).filter((i) => !s.known.includes(i) && !s.typed.includes(i));

  useEffect(() => {
    if (!boosted || s.over) return;
    s.known = [...s.known, ...reveal(missing)];
    redraw((n) => n + 1);
  }, [boosted]);

  const press = (key) => {
    if (!active || s.over || !letters.length) return;
    const at = letters.findIndex((_, i) => !s.known.includes(i) && !s.typed.includes(i));
    if (at < 0) return;
    const ok = matches(letters[at], key);
    if (ok) s.typed = [...s.typed, at];
    else {
      s.misses++;
      navigator.vibrate?.(40);
    }
    setFlash((f) => ({ key, ok, n: (f?.n ?? 0) + 1 }));
    const done = s.known.length + s.typed.length >= letters.length;
    if (done || s.misses >= lives) {
      s.over = true;
      onDone(done, s.misses);
    }
  };

  // Teclado físico, en el ordenador
  const live = useRef(press);
  live.current = press;
  useEffect(() => {
    const down = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || !/\p{L}/u.test(e.key)) return;
      e.preventDefault();
      live.current(e.key.toLowerCase());
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  const failed = answered && !answered.ok;
  return (
    <div className="speller">
      <div key={flash && !flash.ok ? flash.n : 0} className={`letters${failed ? ' bad' : answered ? ' ok' : ''}${flash && !flash.ok ? ' shake' : ''}`} style={{ '--n': Math.max(6, letters.length) }}
        role="img" aria-label={letters.length ? `Palabra de ${letters.length} letras: ${letters.map((l, i) => (missing.includes(i) && !answered ? 'hueco' : l)).join(' ')}` : 'Esperando la siguiente palabra'}>
        {letters.map((l, i) => {
          const shown = answered || !missing.includes(i);
          return <span key={i} className={`${s.known.includes(i) ? 'hint ' : ''}${!shown && i === missing[0] ? 'next' : ''}`}>{shown ? l : ''}</span>;
        })}
      </div>
      <p className="lives" aria-label={`Quedan ${lives - s.misses} fallos`}>{Array.from({ length: lives }, (_, i) => <i key={i} className={i < lives - s.misses ? '' : 'gone'}>♥</i>)}</p>
      <div className="keys">
        {ROWS.map((row) => (
          <div key={row}>
            {[...row].map((key) => {
              const off = !active || Boolean(answered) || (question.keys && !question.keys.some((k) => matches(k, key)));
              return (
                <button key={key} type="button" disabled={off} className={flash?.key === key ? (flash.ok ? 'good' : 'wrong') : ''}
                  onPointerDown={(e) => { e.preventDefault(); press(key); }} onClick={(e) => e.detail === 0 && press(key)}>{key}</button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
