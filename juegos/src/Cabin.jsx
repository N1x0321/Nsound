import { arte } from './Track.jsx';
import Bolt from './Bolt.jsx';
import Pips from './Pips.jsx';
import { STAR_CUTS } from './brand.js';
import { COST, EVERY } from './penalty.js';
import { LEVELS, MODES } from './levels.js';

const ORDER = ['primera', 'segunda', 'tercera'];

/** Lo que falta para la siguiente estrella, en aciertos. */
function goal(hits, total) {
  const next = STAR_CUTS.findIndex((cut) => hits / total < cut);
  if (next < 0) return '¡Tres estrellas! A por la corona';
  const left = Math.ceil(STAR_CUTS[next] * total) - hits;
  return `${left === 1 ? 'Falta 1 acierto' : `Faltan ${left} aciertos`} para la ${ORDER[next]} estrella`;
}

/**
 * Los marcadores a los lados del vídeo, en pantallas anchas. Sin total (cargando o al acabar) solo sale el cartel.
 * step: aciertos seguidos que hacen subir el combo.
 */
export default function Cabin({ theme, track, mode, level, best, touch, onExit, total = 0, hits = 0, score = 0, lost = 0, streak = 0, step = 10, times = 1, fails = 0, muted = false, charge = 0, boosted = false, onBoost }) {
  const share = total ? hits / total : 0;
  const top = times >= (boosted ? 8 : 4);
  return (
    <>
      <aside className="cab left">
        <div className="who">
          <button className="round" onClick={onExit} aria-label="Volver">‹</button>
          <p className="track"><b>{track.title || 'Cargando…'}</b><span>{track.artist}</span></p>
        </div>
        <img className={`sign s-${theme.id}`} src={arte(theme.id === 'nsound' ? 'nsound-banner' : 'tarjeta-' + theme.id)} alt="" />
        {total > 0 && (
          <div className="box">
            <small>Puntos</small>
            <b className="score" aria-label="Puntos">{score.toLocaleString('es')}</b>
            {lost > 0 && <em key={fails} className="lost" role="status">−{lost}</em>}
            <div className="goal" style={{ '--share': `${share * 100}%` }}>
              <i />
              {STAR_CUTS.map((cut) => <img key={cut} className={share >= cut ? 'won' : ''} src={`./estrellas/${share >= cut ? 'estrella' : 'hueco'}-${level}.svg`} alt="" style={{ left: `${cut * 100}%` }} />)}
            </div>
            <p>{goal(hits, total)}</p>
            {best > 0 && <p className={score > best ? 'best beaten' : 'best'}>{score > best ? '¡Vas de récord!' : `Tu récord: ${best.toLocaleString('es')}`}</p>}
          </div>
        )}
      </aside>
      {total > 0 && (
        <aside className="cab right">
          <span className="pill">{MODES[mode].name} · {LEVELS[level].label}</span>
          <div className={`combo x${Math.min(4, times)}${top ? ' top' : ''}`} style={{ '--ring': `${top ? 100 : ((streak % step) / step) * 100}%` }}>
            <small>Combo</small>
            <b key={times}>×{times}</b>
            <span>Racha {streak}</span>
          </div>
          <div className={`box power${charge >= 1 || boosted ? ' on' : ''}`}>
            <Bolt fill={charge} active={boosted} onUse={onBoost} />
            <p><b>Boost ×2</b>{boosted ? '¡Activo!' : charge >= 1 ? touch ? '¡Listo! Tócalo' : <span>Pulsa <kbd>{mode === 'escribir' ? '1' : 'B'}</kbd> o tócalo</span> : 'Se carga acertando'}</p>
          </div>
          <div className="box warn">
            <Pips fails={fails} />
            <p>{muted ? '🔇 Acierta y vuelve la música' : `Cada ${EVERY} fallos, −${COST[mode]}`}</p>
          </div>
        </aside>
      )}
    </>
  );
}
