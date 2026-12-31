import { stars } from './brand.js';
import { LEVELS } from './levels.js';

/** Tres estrellas: cuántas encendidas dice cómo fue y su forma, la dificultad (bronce, plata, oro con rayo). */
export default function Stars({ ratio, level, big = false }) {
  const won = stars(ratio);
  const full = ratio >= 1;
  return (
    <span className={`stars${big ? ' big' : ''}${full ? ' full' : ''}`} role="img" aria-label={`${won} de 3 estrellas en ${LEVELS[level].label}${full ? ', todo acertado' : ''}`}>
      {[0, 1, 2].map((i) => <img key={i} src={`./estrellas/${i < won ? 'estrella' : 'hueco'}-${level}.svg`} alt="" style={{ '--i': i }} />)}
      {full && <img className="crown" src="./estrellas/corona.svg" alt="" />}
    </span>
  );
}
