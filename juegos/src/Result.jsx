import { useCallback, useEffect, useRef, useState } from 'react';
import Track, { arte } from './Track.jsx';
import Stars from './Stars.jsx';
import { rank, stars } from './brand.js';
import { loadRecent, saveScore } from './storage.js';

const BEAT = 0.56; // el escenario sigue latiendo aunque la canción haya acabado
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cuenta los puntos desde cero. */
function useCount(score) {
  const [shown, setShown] = useState(() => (still() ? score : 0));
  useEffect(() => {
    if (still()) return undefined;
    const from = performance.now();
    let frame;
    const step = (now) => {
      const part = Math.min(1, Math.max(0, (now - from - 300) / 900));
      setShown(Math.round(score * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [score]);
  return shown;
}

/** Final de la canción, con el escenario del artista. Aquí se guarda el récord. facts: [[nombre, valor], …] */
export default function Result({ theme, level, record, name, score, ratio, facts, onRestart, onExit }) {
  const [before] = useState(() => loadRecent().find((r) => r.id === record)?.best ?? 0);
  useEffect(() => {
    saveScore(record, name, score, ratio);
  }, [record, name, score, ratio]);

  const won = stars(ratio);
  const { icon, name: title } = rank(ratio);
  const shown = useCount(score);
  const start = useRef(performance.now());
  const party = useRef(won === 3);
  const live = useCallback(() => {
    const t = (performance.now() - start.current) / 1000;
    const since = t % BEAT;
    return { song: 0, playing: true, boost: party.current, pulse: { since, kick: 0.8 * Math.exp(-since / 0.16), side: Math.floor(t / BEAT) % 2 ? 1 : -1, energy: 0.7 } };
  }, []);

  return (
    <section className="result">
      <div className="backdrop"><Track theme={theme} lanes={0} live={live} /></div>
      <div className="rain" aria-hidden="true">
        {Array.from({ length: [0, 5, 9, 16][won] }, (_, i) => (
          <img key={i} src={arte('extra-' + theme.extras[i % theme.extras.length])} alt="" style={{ left: `${(i * 37 + 6) % 94}%`, width: 20 + ((i * 7) % 16), animationDelay: `${((i * 0.43) % 2.6).toFixed(2)}s`, animationDuration: `${(2.8 + ((i * 5) % 7) / 4).toFixed(2)}s` }} />
        ))}
      </div>
      <div className="podium">
      <Stars ratio={ratio} level={level} big />
      <b className="rankname">{icon} {title}</b>
      <p className="total" aria-label={`${score} puntos`}><b>{shown.toLocaleString('es')}</b> puntos{score > before && <em>¡Nuevo récord!</em>}</p>
      </div>
      <div className="sheet">
      <dl>
        {[...facts, ['Récord', Math.max(before, score).toLocaleString('es')]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="actions">
        <button className="again" onClick={onRestart}><span>Otra vez</span></button>
        <button className="other" onClick={onExit}>Otra canción</button>
      </div>
      <a className="listen" href="https://n1x0321.github.io/Nsound/">Escuchar en Nsound ↗</a>
      </div>
    </section>
  );
}
