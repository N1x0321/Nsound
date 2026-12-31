import { useEffect, useMemo, useRef, useState } from 'react';
import { boost, buildNotes, expire, start, tap } from './rhythm.js';
import { CHARGE } from './boost.js';
import Bolt from './Bolt.jsx';
import Emblems from './Emblems.jsx';
import { artistsIn } from './artists.js';
import { saveScore } from './storage.js';
import useKeys from './useKeys.js';
import Rank from './Rank.jsx';
import { LEVELS, recordKey } from './levels.js';

const KEYS = ['d', 'f', 'j', 'k'];
const LINE = 0.86; // altura de la línea de toque dentro del tablero

export default function Rhythm({ id, art, level, name, player, lines, playing, finished, onRestart, onExit }) {
  const { lanes, ahead } = LEVELS[level].ritmo;
  const width = 100 / lanes;
  const notes = useMemo(() => buildNotes(lines, level), [lines, level]);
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
      setState((s) => expire(notes, s, at, level));
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [playing, notes]);

  const artists = art ? artistsIn(name) : [];
  const sneakers = artists.some((a) => a.sneakers);
  const flowers = artists.some((a) => a.doodles?.includes('girasol'));
  const over = finished || (notes.length > 0 && now > notes[notes.length - 1].time + 2);

  // La canción se calla al fallar y vuelve al acertar; al parar o terminar, siempre suena
  useEffect(() => {
    player.current.mute(state.muted && playing && !over);
  }, [state.muted, playing, over]);

  useEffect(() => {
    if (over) setBest(saveScore(recordKey('ritmo', level, id), name, state.score));
  }, [over, id, name, state.score]);

  const hit = (lane) => {
    if (!playing || over) return;
    const at = read();
    setState((s) => tap(notes, expire(notes, s, at, level), lane, at, level));
  };
  // Vibración corta al fallar (en los móviles que la tienen)
  useEffect(() => {
    if (state.muted && playing) navigator.vibrate?.(60);
  }, [state.muted]);

  const press = (lane) => (e) => {
    e.preventDefault();
    hit(lane);
  };
  const begin = () => {
    if (!playing && !over) player.current.play();
  };
  const useBolt = () => {
    if (playing) setState((s) => boost(s, read()));
  };
  useKeys({ b: useBolt, ...Object.fromEntries(KEYS.slice(0, lanes).map((key, lane) => [key, () => hit(lane)])), ' ': begin, enter: begin });

  if (over) {
    return (
      <section className="result">
        <Rank ratio={notes.length ? state.hits / notes.length : 0} />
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
        <Bolt fill={state.charge / CHARGE.ritmo} active={now < state.boostUntil} onUse={useBolt} />
        <span role="status">{state.muted ? '🔇 ' : ''}{state.last}</span>
        <span className={state.streak >= 10 ? 'hot' : ''}>{state.streak >= 10 ? '⚡ ' : ''}Racha {state.streak}</span>
      </div>
      <div className={`board${state.muted ? ' muted' : ''}${now < state.boostUntil ? ' boosted' : ''}${sneakers ? ' sneakers' : ''}${flowers ? ' flowers' : ''}`} style={{ '--lane': `${width}%` }}>
        <Emblems artists={artists} />
        <div className="hitline" style={{ top: `${LINE * 100}%` }} />
        {notes.map((n, i) => (n.time - now > ahead || n.time - now < -0.4 || state.results[i] ? null : (
          <i key={i} className={`note lane${n.lane}`} style={{ left: `${n.lane * width}%`, top: `${(LINE - ((n.time - now) / ahead) * LINE) * 100}%` }} />
        )))}
        {[0, 1, 2, 3].slice(0, lanes).map((lane) => (
          <button key={lane} className={`pad lane${lane}`} style={{ left: `${lane * width}%` }} onPointerDown={press(lane)} aria-label={`Carril ${lane + 1}, tecla ${KEYS[lane]}`}>
            <span className="target"><kbd>{KEYS[lane].toUpperCase()}</kbd></span>
          </button>
        ))}
        {!playing && <button className="primary begin" onClick={() => player.current.play()}>{now > 0 ? 'Seguir' : 'Empezar'}</button>}
      </div>
    </>
  );
}
