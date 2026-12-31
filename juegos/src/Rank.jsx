import { rank } from './brand.js';
import Stars from './Stars.jsx';

/** Cabecera del resultado: las estrellas y el rango conseguido. */
export default function Rank({ ratio, level }) {
  const { icon, name } = rank(ratio);
  return (
    <div className="rank">
      <Stars ratio={ratio} level={level} big />
      <b>{icon} {name}</b>
    </div>
  );
}
