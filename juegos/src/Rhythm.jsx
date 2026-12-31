import { useEffect, useMemo, useRef, useState } from 'react';
import { buildNotes, expire, start, tap } from './rhythm.js';
import { saveScore } from './storage.js';

const AHEAD = 2; // segundos que tarda una nota en bajar
const LINE = 0.86; // altura de la línea de toque dentro del tablero

export default function Rhythm({ id, name, player, lines, playing, finished, onRestart, onExit }) {
  const notes = useMemo(() => buildNotes(lines), [lines]);
  const [state, setState] = useState(start);
  const [now, setNow] = useState(0);
  const [best, setBest] = useState(0);
  const clock = useRef({ time: 0, stamp: 0 });

  // YouTube actualiza el segundo a saltos: entre uno y otro se calcula con el reloj del móvil
  const read = () => {
    const time = player.current.time();
    const stamp = performance.now();
    if (time !== clock.current.time) clock.current = { time, stamp };
    return clock.current.time + Math.min(0.3, (stamp - clock.current.stamp) / 1000);
  };

  useEffect(() => {
    if (!playing) return undefined;
    clock.current = { time: -1, stamp: 0 };
    let frame;
    const loop = () => {
      const at = read();
      setNow(at);
      setState((s) => expire(notes, s, at));
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [playing, notes]);

  const over = finished || (notes.length > 0 && now > notes[notes.length - 1].time + 2);

  // La canción se calla al fallar y vuelve al acertar; al parar o terminar, siempre suena
  useEffect(() => {
    player.current.mute(state.muted && playing && !over);
  }, [state.muted, playing, over]);

  useEffect(() => {
    if (over) setBest(saveScore('ritmo:' + id, name, state.score));
  }, [over, id, name, state.score]);

  const press = (lane) => (e) => {
    e.preventDefault();
    if (!playing) return;
    const at = read();
    setState((s) => tap(notes, expire(notes, s, at), lane, at));
  };

  if (over) {
    return (
      <section className="result">
        <h2>{state.score} puntos</h2>
        <p>{state.hits} de {notes.length} notas · racha máxima {state.best} · récord {best}</p>
        <button className="primary" onClick={onRestart}>Otra vez</button>
        <button onClick={onExit}>Otra canción</button>
        <a className="button" href="https://n1x0321.github.io/Nsound/">Escuchar en Nsound ↗</a>
      </section>
    );
  }

  return (
    <>
      <div className="stats">
        <b className="score" aria-label="Puntos">{state.score}</b>
        <span role="status">{state.muted ? '🔇 ' : ''}{state.last}</span>
        <span>Racha {state.streak}</span>
      </div>
      <div className={state.muted ? 'board muted' : 'board'}>
        <div className="hitline" style={{ top: `${LINE * 100}%` }} />
        {notes.map((n, i) => (n.time - now > AHEAD || n.time - now < -0.4 || state.results[i] ? null : (
          <i key={i} className={`note lane${n.lane}`} style={{ left: `${n.lane * 25}%`, top: `${(LINE - ((n.time - now) / AHEAD) * LINE) * 100}%` }} />
        )))}
        {[0, 1, 2, 3].map((lane) => (
          <button key={lane} className={`pad lane${lane}`} style={{ left: `${lane * 25}%` }} onPointerDown={press(lane)} aria-label={`Carril ${lane + 1}`} />
        ))}
        {!playing && <button className="primary begin" onClick={() => player.current.play()}>{now > 0 ? 'Seguir' : 'Empezar'}</button>}
      </div>
    </>
  );
}
