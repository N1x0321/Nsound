import logo from './logo.png';
import { rank } from './brand.js';

/** Cabecera del resultado: el logo y el rango conseguido. */
export default function Rank({ ratio }) {
  const { icon, name } = rank(ratio);
  return (
    <div className="rank">
      <img src={logo} alt="" width="96" height="96" />
      <b>{icon} {name}</b>
    </div>
  );
}
