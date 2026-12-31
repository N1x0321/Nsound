import { useEffect, useMemo, useRef, useState } from 'react';
import { boost, buildNotes, expire, start, tap } from './rhythm.js';
import { CHARGE } from './boost.js';
import Scene, { VANISH } from './Scene.jsx';
import Doodle from './Doodles.jsx';
import { saveScore } from './storage.js';
import useKeys from './useKeys.js';
import Rank from './Rank.jsx';
import logo from './logo.png';
import { LEVELS, recordKey } from './levels.js';
import { beat, laneX, project } from './track.js';

const KEYS = ['d', 'f', 'j', 'k'];
const COLORS = ['#ff4d62', '#3b9dff', '#4ff08a', '#ffd23f'];
const LINE = 0.84; // altura de la línea de toque dentro de la pista

export default function Rhythm({ id, theme, level, name, player, lines, playing, finished, onStreak, onRestart, onExit }) {
  const { lanes, ahead } = LEVELS[level].ritmo;
  const notes = useMemo(() => buildNotes(lines, level), [lines, level]);
  const [state, setState] = useState(start);
  const [now, setNow] = useState(0);
  const [best, setBest] = useState(0);
  const [lastLane, setLastLane] = useState(0);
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

  const over = finished || (notes.length > 0 && now > notes[notes.length - 1].time + 2);
  const boosted = now < state.boostUntil;

  // La canción se calla al fallar y vuelve al acertar; al parar o terminar, siempre suena
  useEffect(() => {
    player.current.mute(state.muted && playing && !over);
  }, [state.muted, playing, over]);

  useEffect(() => {
    if (over) setBest(saveScore(recordKey('ritmo', level, id), name, state.score));
  }, [over, id, name, state.score]);

  useEffect(() => onStreak(state.streak), [state.streak]);

  const hit = (lane) => {
    if (!playing || over) return;
    const at = read();
    setLastLane(lane);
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

  const charge = Math.min(1, state.charge / CHARGE.ritmo);
  const ready = charge >= 1 && !boosted;
  const bolt = {
    disabled: !ready,
    onClick: useBolt,
    onPointerDown: ready ? useBolt : undefined,
    'aria-label': ready ? 'Activar el boost' : 'Boost cargando',
  };
  const pulse = playing ? beat(notes, now) : { kick: 0, energy: 0 };
  const visible = [];
  notes.forEach((n, i) => {
    const d = (n.time - now) / ahead;
    if (d <= 1 && n.time - now >= -0.4 && !state.results[i]) visible.push({ i, lane: n.lane, d });
  });
  const hitY = LINE * 100;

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
      <div className={`board${state.muted ? ' muted' : ''}${boosted ? ' boosted' : ''}${theme.fire ? ' fire' : ''}`}
        style={{ '--beat': pulse.kick.toFixed(3), '--energy': pulse.energy.toFixed(3) }}>
        <Scene theme={theme} hits={state.hits} boost={boosted} />
        <svg className="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: lanes }, (_, lane) => {
            const x = laneX(lane, lanes);
            const half = lanes === 3 ? 15 : 9.2;
            const [a, b, c, e] = [project(x - half, 1, hitY, VANISH), project(x + half, 1, hitY, VANISH), project(x + half, -0.16, hitY, VANISH), project(x - half, -0.16, hitY, VANISH)];
            return <polygon key={lane} className="strip" style={{ '--l': COLORS[lane] }} points={`${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${e.x},${e.y}`} />;
          })}
          {Array.from({ length: 6 }, (_, i) => {
            // rayas que corren hacia el jugador
            const d = (((i / 6 - now * 0.45) % 1) + 1) % 1;
            const left = project(1, d, hitY, VANISH);
            return <line key={i} className="bars" x1={left.x} x2={100 - left.x} y1={left.y} y2={left.y} />;
          })}
          <line className="hitline" x1="0" x2="100" y1={hitY} y2={hitY} />
          {visible.map(({ i, lane, d }) => {
            const x = laneX(lane, lanes);
            const tail = Math.min(1, d + 0.2);
            const [a, b, c, e] = [project(x - 3, d, hitY, VANISH), project(x + 3, d, hitY, VANISH), project(x + 0.6, tail, hitY, VANISH), project(x - 0.6, tail, hitY, VANISH)];
            return <polygon key={i} className="trail" style={{ '--l': COLORS[lane] }} points={`${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${e.x},${e.y}`} />;
          })}
        </svg>
        {visible.map(({ i, lane, d }) => {
          const at = project(laneX(lane, lanes), d, hitY, VANISH);
          return (
            <span key={i} className="note" style={{ '--l': COLORS[lane], left: `${at.x}%`, top: `${at.y}%`, transform: `translate(-50%, -50%) scale(${at.scale.toFixed(3)})` }}>
              <Doodle name={theme.notes[i % theme.notes.length]} />
            </span>
          );
        })}
        {state.last && <b key={`${state.hits}:${state.last}`} className={state.last === 'Fallo' ? 'judge bad' : 'judge'} role="status">{state.last === 'Bien' ? '¡Bien!' : state.last}</b>}
        {state.hits > 0 && !state.muted && <span key={state.hits} className="burst" style={{ '--l': COLORS[lastLane], left: `${laneX(lastLane, lanes)}%`, top: `${hitY}%` }} />}
        {Array.from({ length: lanes }, (_, lane) => (
          <button key={lane} className="pad" style={{ '--l': COLORS[lane], left: `${laneX(lane, lanes)}%`, width: `${lanes === 3 ? 32 : lane === 1 || lane === 2 ? 19.5 : 20}%` }} onPointerDown={press(lane)} aria-label={`Carril ${lane + 1}, tecla ${KEYS[lane]}`}>
            <span className="target"><kbd>{KEYS[lane].toUpperCase()}</kbd></span>
          </button>
        ))}
        {lanes === 4 && (
          <button className={`core${ready ? ' ready' : ''}${boosted ? ' active' : ''}`} style={{ '--fill': `${Math.round((boosted ? 1 : charge) * 100)}%`, top: `${hitY}%` }} {...bolt}>
            <img src={logo} alt="" />
            <small>BOOST</small>
            <em>×2</em>
          </button>
        )}
        {!playing && <button className="primary begin" onClick={() => player.current.play()}>{now > 0 ? 'Seguir' : 'Empezar'}</button>}
      </div>
    </>
  );
}
