import { arte } from './Track.jsx';

/** El botón BOOST de la maqueta: el aro se rellena con los aciertos y, lleno, se puede tocar. */
export default function Bolt({ fill, active, onUse }) {
  const ready = fill >= 1 && !active;
  return (
    <button className={`core mini${active ? ' active' : ready ? ' ready' : ''}`} disabled={!ready} onClick={onUse} onPointerDown={ready ? (e) => { e.preventDefault(); onUse(); } : undefined}
      style={{ '--fill': `${Math.round((active ? 1 : Math.min(1, fill)) * 100)}%` }} aria-label={ready ? 'Activar el boost' : 'Boost cargando'}>
      <img src={arte('boost')} alt="" draggable="false" />
    </button>
  );
}
