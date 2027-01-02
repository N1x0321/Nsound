import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { boost, buildNotes, expire, keep, multiplier, release, start, tap } from './rhythm.js';
import { CHARGE } from './boost.js';
import Track, { arte } from './Track.jsx';
import useKeys from './useKeys.js';
import Result from './Result.jsx';
import Pips from './Pips.jsx';
import Intro from './Intro.jsx';
import { COST, EVERY } from './penalty.js';
import { LEVELS, recordKey } from './levels.js';
import { FAR, LANE_COLORS, beat, fit, laneX, project } from './track.js';
import useClock from './useClock.js';

const KEYBOARD = { 3: ['d', 'f', 'j'], 4: ['d', 'f', 'j', 'k'], 5: ['d', 'f', 'j', 'k', 'l'] };
const REST = { kick: 0, since: 9, side: 1, energy: 0.25 };
const percent = (n) => `${(n * 100).toFixed(2)}%`;

export default function Rhythm({ id, theme, level, name, player, lines, playing, finished, cabin, onStreak, onRestart, onExit }) {
  const { lanes, ahead } = LEVELS[level].ritmo;
  const KEYS = KEYBOARD[lanes];
  const notes = useMemo(() => buildNotes(lines, level), [lines, level]);
  const [state, setState] = useState(start);
  const [now, setNow] = useState(0);
  const board = useRef(null);
  const [box, setBox] = useState({ hit: 0.88, vanish: 0.1 });
  const taps = useRef([-9, -9, -9, -9, -9]); // último acierto de cada carril, para el destello
  const read = useClock(player);

  useEffect(() => {
    if (!playing) return undefined;
    let frame;
    const loop = () => {
      const at = read();
      setNow(at);
      setState((s) => keep(expire(notes, s, at, level), at));
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [playing, notes]);

  const over = finished || (notes.length > 0 && now > notes[notes.length - 1].time + (notes[notes.length - 1].hold ?? 0) + 2);
  const boosted = now < state.boostUntil;

  // La canción se calla al fallar y vuelve al acertar; al parar o terminar, siempre suena
  useEffect(() => {
    player.current.mute(state.muted && playing && !over);
  }, [state.muted, playing, over]);

  const times = multiplier(state.streak, boosted);
  useEffect(() => onStreak(times), [times]);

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

  const letGo = (lane) => setState((s) => release(s, lane, read()));
  const press = (lane) => (e) => {
    e.preventDefault();
    hit(lane);
    // con ratón, soltar fuera del botón también cuenta como soltar
    if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId);
  };
  const begin = () => {
    if (!playing && !over) player.current.play();
  };
  const useBolt = () => {
    if (playing) setState((s) => boost(s, read()));
  };
  useKeys({ b: useBolt, ...Object.fromEntries(KEYS.map((key, lane) => [key, () => hit(lane)])), ' ': begin, enter: begin },
    Object.fromEntries(KEYS.map((key, lane) => [key, () => letGo(lane)])));

  if (over) {
    return (
      <>
      {cabin?.({})}
      <Result theme={theme} level={level} record={recordKey('ritmo', level, id)} name={name} score={state.score} ratio={notes.length ? state.hits / notes.length : 0}
        facts={[['Notas', `${state.hits}/${notes.length}`], ['Racha máx.', state.best]]} onRestart={onRestart} onExit={onExit} />
      </>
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
    if (d <= 1 && n.time - now >= -0.4 && !state.results[i]) visible.push({ i, lane: n.lane, d, long: state.results[i] === undefined ? (n.hold ?? 0) / ahead : 0 });
  });
  view.current = { song: now, pulse: playing ? beat(notes, now) : REST, boost: boosted, muted: state.muted, playing, trails: [...Object.entries(state.holds).map(([lane, h]) => [Number(lane), 0, Math.max(0, h.until - now) / ahead, 1]), ...visible.map(({ lane, d, long }) => [lane, d, long, 0])] };

  return (
    <>
      {cabin ? cabin({ total: notes.length, hits: state.hits, score: state.score, streak: state.streak, times, fails: state.fails, muted: state.muted, charge, boosted, onBoost: useBolt }) : (
      <div className="stats">
        <span className="points">Puntos: <b className="score" aria-label="Puntos">{state.score}</b></span>
        <button className={`boostbar${ready ? ' ready' : ''}${boosted ? ' active' : ''}`} style={{ '--fill': `${Math.round((boosted ? 1 : charge) * 100)}%` }} {...bolt}>
          <svg viewBox="0 0 24 32" aria-hidden="true"><path d="M15 0 3 18h7l-2 14 13-20h-7z" /></svg>
          <span><i /><small>{boosted ? 'BOOST ×2 ACTIVO' : ready ? 'BOOST ×2 LISTO' : 'BOOST ×2'}</small></span>
        </button>
        <span className="racha">{state.muted ? '🔇 ' : ''}Racha {state.streak}<Pips fails={state.fails} /></span>
      </div>
      )}
      <div ref={board} className={boosted ? 'board boosted' : 'board'} onContextMenu={(e) => e.preventDefault()} style={{ '--hit': percent(box.hit), '--far': percent(box.vanish + FAR * (box.hit - box.vanish)), '--below': ((1.24 - box.hit) * 100).toFixed(2) }}>
        <Track theme={theme} lanes={lanes} pace={ahead} live={live} />
        {Array.from({ length: lanes }, (_, lane) => (
          <button key={lane} className={state.holds[lane] ? 'pad held' : 'pad'} style={{ '--l': LANE_COLORS[lane], left: percent(laneX(lane, lanes)), width: { 3: '33%', 4: '19%', 5: '20%' }[lanes] }}
            onPointerDown={press(lane)} onPointerUp={() => letGo(lane)} onPointerCancel={() => letGo(lane)} aria-label={`Carril ${lane + 1}, tecla ${KEYS[lane]}`}>
            <img src={arte('boton-' + lane)} alt="" draggable="false" />
            <kbd>{KEYS[lane].toUpperCase()}</kbd>
          </button>
        ))}
        {visible.map(({ i, lane, d }) => { // las dobles, unidas por una barra
          const other = notes[i + 1];
          if (other?.time !== notes[i].time || state.results[i + 1] !== undefined) return null;
          const [p, q] = [lane, other.lane].map((l) => project(laneX(l, lanes), d, box.hit, box.vanish)).sort((m, n) => m.x - n.x);
          return <i key={'u' + i} className="link" style={{ left: percent(p.x), width: percent(q.x - p.x), top: percent(p.y), height: 7 * p.scale, opacity: Math.min(1, (1 - d) * 8) }} />;
        })}
        {visible.map(({ i, lane, d }) => {
          const at = project(laneX(lane, lanes), d, box.hit, box.vanish);
          return (
            <span key={i} className={theme.id === 'ryan-castro' && i % 3 === 1 ? 'note ball' : 'note'} style={{ left: percent(at.x), top: percent(at.y), transform: `translate(-50%, -50%) scale(${at.scale.toFixed(3)})`, opacity: Math.min(1, (1 - d) * 8) }}>
              <img className="disc" src={arte('disco-' + lane)} alt="" />
              {i % 3 === 1 && <img className="extra" src={arte('extra-' + theme.extras[Math.floor(i / 3) % theme.extras.length])} alt="" />}
            </span>
          );
        })}
        {state.last && <b key={`${state.hits}:${state.fails}:${state.last}`} className={state.last === 'Fallo' ? 'judge bad' : state.last.startsWith('−') ? 'judge bad minus' : 'judge'} role="status">{state.last === 'Bien' ? '¡Bien!' : state.last}</b>}
        {state.hits > 0 && !state.muted && <span key={state.hits} className="burst" style={{ '--l': LANE_COLORS[state.lane ?? 0], left: percent(laneX(state.lane ?? 0, lanes)) }} />}
        {lanes === 4 && (
          <button className={`core${ready ? ' ready' : ''}${boosted ? ' active' : ''}`} style={{ '--fill': `${Math.round((boosted ? 1 : charge) * 100)}%` }} {...bolt}>
            <img src={arte('boost')} alt="" draggable="false" />
          </button>
        )}
        {playing && !over && notes.length > 0 && notes[0].time - now > ahead && <Intro left={notes[0].time - now} />}
        {!playing && <button className="primary begin" onClick={() => player.current.play()}>{now > 0 ? 'Seguir' : 'Empezar'}</button>}
        {!playing && !now && <p className="rule">Cada {EVERY} fallos, −{COST.ritmo} puntos</p>}
      </div>
    </>
  );
}
