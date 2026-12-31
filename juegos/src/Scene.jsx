import { lazy, memo, Suspense, useState } from 'react';
import Doodle from './Doodles.jsx';
import Sneaker from './Sneaker.jsx';

// El 3D solo se descarga en las canciones que lo usan
const Shoe3D = lazy(() => import('./Shoe3D.jsx'));
const RAINBOW = ['#ffd23f', '#ff9a2b', '#ff4d9d', '#c86bff', '#4fb4ff', '#5fe08a', '#ffd23f'];
export const VANISH = 14; // punto de fuga, en % de la altura de la pista
const RINGS = [[30, 30], [42, 44], [55, 60], [70, 80]];
// onda de adorno de los laterales: siempre la misma
const WAVE = Array.from({ length: 21 }, (_, i) => `${i * 1.5},${(i % 2 ? 1 : -1) * (2 + ((i * 7) % 9))}`).join(' ');

function Title({ theme }) {
  return (
    <div className="title" style={{ '--len': theme.name.length + (theme.wings ? 3 : 0) }}>
      {theme.wings && <Doodle name="ala" />}
      <span>
        {theme.rainbow ? [...theme.name].map((ch, i) => <i key={i} style={{ color: RAINBOW[i % RAINBOW.length] }}>{ch}</i>) : theme.name}
      </span>
      {theme.wings && <Doodle name="ala" />}
    </div>
  );
}

/** Lo que hay detrás de la pista: túnel de neón, nombre, dibujos flotando y zapatillas en sus peanas. */
function Scene({ theme, hits = 0, boost = false, compact = false }) {
  const [logo, setLogo] = useState(true); // public/artistas/<id>.png, si alguien lo pone
  const logoImg = logo && theme.id !== 'nsound' && <img className="logo" src={`./artistas/${theme.id}.png`} alt="" onError={() => setLogo(false)} />;
  return (
    <div className={`scene${compact ? ' compact' : ''}`} aria-hidden="true">
      <svg className="tunnel" viewBox="0 0 100 100" preserveAspectRatio="none">
        <g className="rings">
          {RINGS.map(([rx, ry], i) => <path key={i} d={`M${50 - rx} ${VANISH + ry}C${50 - rx} ${VANISH - ry * 0.55} ${50 + rx} ${VANISH - ry * 0.55} ${50 + rx} ${VANISH + ry}`} stroke={i % 2 ? 'var(--c2)' : 'var(--c)'} />)}
        </g>
        <g className="circuit">
          <path d="M0 20h6l4 4h7M0 28h9l3 3M0 74h4l5-5M100 20h-6l-4 4h-7M100 28h-9l-3 3M100 74h-4l-5-5" />
        </g>
        {[6, 76].map((x) => <polyline key={x} className="wave" points={WAVE.replace(/(\S+),(\S+)/g, (_, px, py) => `${+px * 0.6 + x - 4},${+py * 0.45 + 33}`)} />)}
      </svg>
      <div className="equalizer">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--h': (((i * 13) % 10) + 3) / 13 }} />)}</div>
      <Title theme={theme} />
      {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`motif m${i}`}><Doodle name={theme.motifs[i % theme.motifs.length]} /></span>)}
      {!compact && theme.gauges && ['left', 'right'].map((side) => <span key={side} className={`gauge ${side}`}><i /></span>)}
      {!compact && theme.id !== 'nsound' && [['left', 'near'], ['right', 'near'], ['left', 'far'], ['right', 'far']].map(([side, depth]) => (
        <span key={side + depth} className={`stand ${side} ${depth}`}>
          {!theme.shoe ? <Sneaker theme={theme} flip={side === 'right'} />
            : depth === 'far' ? <img className={side === 'right' ? 'flip' : ''} src={`./artistas/${theme.shoe}.png`} alt="" />
              : <Suspense fallback={null}><Shoe3D model={theme.shoe} color={theme.color} hits={hits} boost={boost} flip={side === 'right'} /></Suspense>}
        </span>
      ))}
      {logoImg}
    </div>
  );
}

export default memo(Scene);
