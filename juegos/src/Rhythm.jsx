import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { boost, buildNotes, expire, start, tap } from './rhythm.js';
import { CHARGE } from './boost.js';
import Track, { arte } from './Track.jsx';
import { saveScore } from './storage.js';
import useKeys from './useKeys.js';
import Rank from './Rank.jsx';
import { LEVELS, recordKey } from './levels.js';
import { beat, fit, laneX, project } from './track.js';
import useClock from './useClock.js';

const KEYS = ['d', 'f', 'j', 'k'];
const COLORS = ['#ff2d4b', '#1f9bff', '#2fe06a', '#ffb91f'];
const REST = { kick: 0, since: 9, side: 1, energy: 0.25 };
const percent = (n) => `${(n * 100).toFixed(2)}%`;

export default function Rhythm({ id, theme, level, name, player, lines, playing, finished, onStreak, onRestart, onExit }) {
  const { lanes, ahead } = LEVELS[level].ritmo;
  const notes = useMemo(() => buildNotes(lines, level), [lines, level]);
  const [state, setState] = useState(start);
  const [now, setNow] = useState(0);
  const [best, setBest] = useState(0);
  const board = useRef(null);
  const [box, setBox] = useState({ hit: 0.88, vanish: 0.1 });
  const taps = useRef([-9, -9, -9, -9]); // último acierto de cada carril, para el destello
  const read = useClock(player);

  useEffect(() => {
    if (!playing) return undefined;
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

  const over = finished || (notes.length > 0 && now > notes[notes.length - 1].time + 2);
  const boosted = now < state.boostUntil;

  // La canción se calla al fallar y vuelve al acertar; al parar o terminar, siempre suena
  useEffect(() => {
    player.current.mute(state.muted && playing && !over);
  }, [state.muted, playing, over]);

  useEffect(() => {
    if (over) setBest(saveScore(recordKey('ritmo', level, id), name, state.score, notes.length ? state.hits / notes.length : 0));
  }, [over, id, name, state.score]);

  useEffect(() => onStreak(state.streak), [state.streak]);

  // Lo que ve el dibujo de la pista en cada momento
  const view = useRef({ song: 0, pulse: REST });
  const live = useCallback(() => {
    const t = performance.now();
    return { ...view.current, flash: taps.current.map((at) => Math.exp(-(t - at) / 130)) };
  }, []);
  useEffect(() => {
    if (!board.current) return undefined;
    const observer = new ResizeObserver(([{ contentRect: r }]) => r.width && setBox(fit(r.width, r.height, theme)));
    observer.observe(board.current);
    return () => observer.disconnect();
  }, [theme]);

  const hit = (lane) => {
    if (!playing || over) return;
    const at = read();
    setState((s) => {
      const next = tap(notes, expire(notes, s, at, level), lane, at, level);
      if (next.hits > s.hits) taps.current[lane] = performance.now();
      return { ...next, lane };
    });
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
        <Rank ratio={notes.length ? state.hits / notes.length : 0} level={level} />
        <h2>{state.score} puntos</h2>
        <p>{state.hits} de {notes.length} notas · racha máxima {state.best} · récord {best}</p>
        <button className="primary" onClick={onRestart}>Otra vez</button>
        <button onClick={onExit}>Otra canción</button>
        <a className="button" href="https://n1x0321.github.io/Nsound/">Escuchar en Nsound ↗</a>
      </section>
    );
  }

  const charge = Math.min(1, state.charge / CHARGE.ritmo);
  const ready = charge >= 1 && !boosted;
  const bolt = {
    disabled: !ready,
    onClick: useBolt,
    onPointerDown: ready ? useBolt : undefined,
    'aria-label': ready ? 'Activar el boost' : 'Boost cargando',
  };
  const visible = [];
  notes.forEach((n, i) => {
    const d = (n.time - now) / ahead;
    if (d <= 1 && n.time - now >= -0.4 && !state.results[i]) visible.push({ i, lane: n.lane, d });
  });
  view.current = { song: now, pulse: playing ? beat(notes, now) : REST, boost: boosted, muted: state.muted, playing, trails: visible.map(({ lane, d }) => [lane, d]) };

  return (
    <>
      <div className="stats">
        <span className="points">Puntos: <b className="score" aria-label="Puntos">{state.score}</b></span>
        <button className={`boostbar${ready ? ' ready' : ''}${boosted ? ' active' : ''}`} style={{ '--fill': `${Math.round((boosted ? 1 : charge) * 100)}%` }} {...bolt}>
          <svg viewBox="0 0 24 32" aria-hidden="true"><path d="M15 0 3 18h7l-2 14 13-20h-7z" /></svg>
          <span><i /><small>{boosted ? 'BOOST ×2 ACTIVO' : ready ? 'BOOST ×2 LISTO' : 'BOOST ×2'}</small></span>
        </button>
        <span className="racha">{state.muted ? '🔇 ' : ''}Racha {state.streak}</span>
      </div>
      <div ref={board} className={boosted ? 'board boosted' : 'board'} style={{ '--hit': percent(box.hit), '--below': ((1.24 - box.hit) * 100).toFixed(2) }}>
        <Track theme={theme} lanes={lanes} pace={ahead} colors={COLORS} live={live} />
        {Array.from({ length: lanes }, (_, lane) => (
          <button key={lane} className="pad" style={{ left: percent(laneX(lane, lanes)), width: lanes === 3 ? '33%' : '19%' }} onPointerDown={press(lane)} aria-label={`Carril ${lane + 1}, tecla ${KEYS[lane]}`}>
            <img src={arte('boton-' + lane)} alt="" draggable="false" />
            <kbd>{KEYS[lane].toUpperCase()}</kbd>
          </button>
        ))}
        {visible.map(({ i, lane, d }) => {
          const at = project(laneX(lane, lanes), d, box.hit, box.vanish);
          return (
            <span key={i} className={theme.id === 'ryan-castro' && i % 3 === 1 ? 'note ball' : 'note'} style={{ left: percent(at.x), top: percent(at.y), transform: `translate(-50%, -50%) scale(${at.scale.toFixed(3)})`, opacity: Math.min(1, (1 - d) * 8) }}>
              <img className="disc" src={arte('disco-' + lane)} alt="" />
              {i % 3 === 1 && <img className="extra" src={arte('extra-' + theme.extras[Math.floor(i / 3) % theme.extras.length])} alt="" />}
            </span>
          );
        })}
        {state.last && <b key={`${state.hits}:${state.last}`} className={state.last === 'Fallo' ? 'judge bad' : 'judge'} role="status">{state.last === 'Bien' ? '¡Bien!' : state.last}</b>}
        {state.hits > 0 && !state.muted && <span key={state.hits} className="burst" style={{ '--l': COLORS[state.lane ?? 0], left: percent(laneX(state.lane ?? 0, lanes)) }} />}
        {lanes === 4 && (
          <button className={`core${ready ? ' ready' : ''}${boosted ? ' active' : ''}`} style={{ '--fill': `${Math.round((boosted ? 1 : charge) * 100)}%` }} {...bolt}>
            <img src={arte('boost')} alt="" draggable="false" />
          </button>
        )}
        {!playing && <button className="primary begin" onClick={() => player.current.play()}>{now > 0 ? 'Seguir' : 'Empezar'}</button>}
      </div>
    </>
  );
}
