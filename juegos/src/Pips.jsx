import { EVERY } from './penalty.js';

/** Avisos: se van encendiendo con los fallos y al tercero se restan puntos. */
export default function Pips({ fails = 0 }) {
  const lit = fails % EVERY;
  return (
    <span className={`pips${fails && !lit ? ' hit' : ''}`} key={fails && !lit ? fails : 'x'} role="img" aria-label={`${lit} de ${EVERY} fallos antes de restar puntos`}>
      {Array.from({ length: EVERY }, (_, i) => <i key={i} className={i < lit ? 'lit' : ''}>✕</i>)}
    </span>
  );
}
