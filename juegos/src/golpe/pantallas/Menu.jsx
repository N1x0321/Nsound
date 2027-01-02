import fondo from '../../../../site/img/fondos/hq-garaje.webp';
import logo from '../arte/marca/logo.webp';
import { CONTRACTS } from '../datos/contratos.js';
import { unlocked } from '../motor/contrato.js';
import { change } from '../motor/guardado.js';
import { stored } from '../motor/memoria.js';
import { useSave } from './useSave.js';
import Vistazo from './Vistazo.jsx';
import Contratos from './Contratos.jsx';
import Armario from './Armario.jsx';
import Tienda from './Tienda.jsx';
import Ayuda from './Ayuda.jsx';
import '../estilos/menu.css';

export default function Menu({ onPlay, onContinue }) {
  const { quality, done } = useSave();
  const next = CONTRACTS.find((c) => unlocked(c) && !done[c.id]) || CONTRACTS.at(-1);
  const kept = stored();
  const swapQuality = () => { change({ quality: quality === 'alta' ? 'baja' : 'alta' }); location.reload(); };
  return (
    <div className="screen menu" style={{ '--bg': `url("${fondo}")` }}>
      <img className="logo" src={logo} alt="Nsound" />
      <h1>EL GOLPE</h1>
      <Vistazo />
      {kept && <button className="main" id="continue" onClick={onContinue}>Continuar · {kept.place}<small>{kept.jobName} · botín {kept.loot} · {new Date(kept.when).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></button>}
      <div className="row">
        <button className="main" id="play" onClick={() => onPlay(next.id)}>{done[next.id] ? 'Jugar' : `Contrato ${CONTRACTS.indexOf(next) + 1}: ${next.name}`}</button>
        <button onClick={() => onPlay(null)}>Modo libre</button>
      </div>
      <Contratos onPlay={onPlay} />
      <Armario />
      <button className="small" onClick={swapQuality}>Gráficos: {quality}</button>
      <Tienda />
      <Ayuda />
    </div>
  );
}
