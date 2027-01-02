import fondo from '../../../../site/img/fondos/hq-garaje.webp';
import logo from '../arte/marca/logo.webp';
import { CONTRACTS } from '../datos/contratos.js';
import { unlocked } from '../motor/contrato.js';
import { change } from '../motor/guardado.js';
import { stored } from '../motor/memoria.js';
import { crashed, TIER_NAME, TIERS } from '../motor/equipo.js';
import { useSave } from './useSave.js';
import Vistazo from './Vistazo.jsx';
import Contratos from './Contratos.jsx';
import Armario from './Armario.jsx';
import Tienda from './Tienda.jsx';
import Ayuda from './Ayuda.jsx';
import '../estilos/menu.css';

export default function Menu({ onPlay, onContinue }) {
  const { quality, manual, done } = useSave();
  const next = CONTRACTS.find((c) => unlocked(c) && !done[c.id]) || CONTRACTS.at(-1);
  const kept = stored();
  // de automático a cada nivel, y vuelta a automático
  const swapQuality = () => { const i = manual ? TIERS.indexOf(quality) + 1 : 0; change(i < TIERS.length ? { quality: TIERS[i], manual: true } : { manual: false }); location.reload(); };
  return (
    <div className="screen menu" style={{ '--bg': `url("${fondo}")` }}>
      <img className="logo" src={logo} alt="Nsound" />
      <h1>EL GOLPE</h1>
      <Vistazo />
      {crashed && <p className="notice">La última vez el navegador se quedó sin memoria y cerró el juego. {manual ? 'Prueba con gráficos más ligeros.' : `Hemos bajado los gráficos a «${TIER_NAME[quality]}».`} {kept ? 'Tu partida está guardada.' : ''}</p>}
      {kept && <button className="main" id="continue" onClick={onContinue}>Continuar · {kept.place}<small>{kept.jobName} · botín {kept.loot} · {new Date(kept.when).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></button>}
      <div className="row">
        <button className="main" id="play" onClick={() => onPlay(next.id)}>{done[next.id] ? 'Jugar' : `Contrato ${CONTRACTS.indexOf(next) + 1}: ${next.name}`}</button>
        <button onClick={() => onPlay(null)}>Modo libre</button>
      </div>
      <Contratos onPlay={onPlay} />
      <Armario />
      <button className="small" onClick={swapQuality}>Gráficos: {manual ? TIER_NAME[quality] : `automáticos (${TIER_NAME[quality]})`}</button>
      <Tienda />
      <Ayuda />
    </div>
  );
}
