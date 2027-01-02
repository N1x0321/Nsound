import '../estilos/cuadro.css';

/** Cuadro del coche: velocidad, marcha, estado y radio. */
export default function Cuadro({ car }) {
  return (
    <div className="dash panel" style={{ '--v': Math.min(1, car.kmh / 200), '--hp': `${car.hp}%` }}>
      <div className="dial"><b>{car.kmh}</b><small>km/h</small><span>{car.gear}</span></div>
      <div className="dash-name">{car.name}</div>
      <div className="bar"><i /></div>
      <div className="dash-radio">{car.radio ? `📻 ${car.radio}` : 'R · radio'}</div>
    </div>
  );
}
