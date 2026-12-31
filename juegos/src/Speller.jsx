import { useEffect, useRef, useState } from 'react';
import { ROWS, matches, reveal } from './write.js';

const NONE = { answer: '', given: [] };
const LETTER = /^\p{L}$/u;

/**
 * Casillas de la palabra. Se escribe con el teclado propio (el del ordenador o el del móvil) o con el del juego.
 * own: teclado propio; touch: hay que abrir el del móvil. onDone(acertada, fallos) se llama una vez por palabra.
 */
export default function Speller({ index, question = NONE, lives, boosted, answered, active, started, own, touch, input, onDone, onSwitch }) {
  const letters = [...question.answer];
  const state = useRef(null);
  if (state.current?.index !== index) state.current = { index, known: question.given, typed: [], misses: 0, over: false };
  const s = state.current;
  const [, redraw] = useState(0);
  const [flash, setFlash] = useState(null); // última tecla: { index, key, ok, n }
  const [focused, setFocused] = useState(false);
  const missing = letters.map((_, i) => i).filter((i) => !s.known.includes(i) && !s.typed.includes(i));

  useEffect(() => {
    if (!boosted || s.over) return;
    s.known = [...s.known, ...reveal(missing)];
    redraw((n) => n + 1);
  }, [boosted, index]);

  const press = (key) => {
    if (!active || s.over || !letters.length) return;
    if (question.keys && !question.keys.some((k) => matches(k, key))) return; // Fácil: las letras que no tocan no cuentan
    const at = letters.findIndex((_, i) => !s.known.includes(i) && !s.typed.includes(i));
    if (at < 0) return;
    const ok = matches(letters[at], key);
    if (ok) s.typed = [...s.typed, at];
    else {
      s.misses++;
      navigator.vibrate?.(40);
    }
    setFlash((f) => ({ index, key, ok, n: (f?.n ?? 0) + 1 }));
    const done = s.known.length + s.typed.length >= letters.length;
    if (done || s.misses >= lives) {
      s.over = true;
      onDone(done, s.misses);
    }
  };

  const live = useRef(press);
  live.current = press;
  useEffect(() => {
    const down = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !LETTER.test(e.key)) return;
      e.preventDefault();
      live.current(e.key.toLowerCase());
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  // En Android la tecla no se sabe al pulsarla: se mira qué letra ha llegado. Las palabras sugeridas, enteras, no valen
  const before = useRef('');
  const onInput = (e) => {
    const { value } = e.target;
    const added = value.startsWith(before.current) ? [...value.slice(before.current.length)] : [];
    before.current = value;
    if (added.length === 1 && LETTER.test(added[0])) live.current(added[0].toLowerCase());
  };
  useEffect(() => {
    if (input.current) input.current.value = '';
    before.current = '';
  }, [index]);

  const last = flash?.index === index ? flash : null;
  const failed = answered && !answered.ok;
  const phone = own && touch;
  return (
    <div className={own ? 'speller own' : 'speller'}>
      <div className="word">
        <div key={last && !last.ok ? last.n : 0} className={`letters${failed ? ' bad' : answered ? ' ok' : ''}${last && !last.ok ? ' shake' : ''}`} style={{ '--n': Math.max(6, letters.length) }}
          role="img" aria-label={letters.length ? `Palabra de ${letters.length} letras: ${letters.map((l, i) => (missing.includes(i) && !answered ? 'hueco' : l)).join(' ')}` : 'Esperando la siguiente palabra'}>
          {letters.map((l, i) => {
            const shown = answered || !missing.includes(i);
            return <span key={i} className={`${s.known.includes(i) ? 'hint ' : ''}${!shown && i === missing[0] ? 'next' : ''}`}>{shown ? l : ''}</span>;
          })}
        </div>
        {phone && (
          <input ref={input} className="ink" type="text" aria-label="Escribe la palabra" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
            onInput={onInput} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
        )}
      </div>
      <p className="lives" aria-label={`Quedan ${lives - s.misses} fallos`}>{Array.from({ length: lives }, (_, i) => <i key={i} className={i < lives - s.misses ? '' : 'gone'}>♥</i>)}</p>
      {own && started && !(phone && focused) && <p className="tip">{phone ? 'Toca las casillas para abrir tu teclado' : 'Escribe con tu teclado'}</p>}
      {!own && started && (
        <div className="keys">
          {ROWS.map((row) => (
            <div key={row}>
              {[...row].map((key) => {
                const off = !active || Boolean(answered) || (question.keys && !question.keys.some((k) => matches(k, key)));
                return (
                  <button key={key} type="button" disabled={off} className={last?.key === key ? (last.ok ? 'good' : 'wrong') : ''}
                    onPointerDown={(e) => { e.preventDefault(); press(key); }} onClick={(e) => e.detail === 0 && press(key)}>{key}</button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {onSwitch && (own || !started) && <button type="button" className="switchkeys" onClick={onSwitch}>{own ? '⌨️ Usar el teclado del juego' : '⌨️ Usar mi teclado'}</button>}
    </div>
  );
}
