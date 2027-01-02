import fondo from '../../../../site/img/fondos/hq-garaje.webp';
import logo from '../arte/marca/logo.webp';
import { change } from '../motor/guardado.js';
import { useSave } from './useSave.js';
import Vistazo from './Vistazo.jsx';
import Armario from './Armario.jsx';
import Tienda from './Tienda.jsx';
import Ayuda from './Ayuda.jsx';
import '../estilos/menu.css';

export default function Menu({ onPlay }) {
  const { quality } = useSave();
  const swapQuality = () => { change({ quality: quality === 'alta' ? 'baja' : 'alta' }); location.reload(); };
  return (
    <div className="screen menu" style={{ '--bg': `url("${fondo}")` }}>
      <img className="logo" src={logo} alt="Nsound" />
      <h1>EL GOLPE</h1>
      <Vistazo />
      <button className="main" id="play" onClick={onPlay}>Jugar</button>
      <Armario />
      <button className="small" onClick={swapQuality}>Gráficos: {quality}</button>
      <Tienda />
      <Ayuda />
    </div>
  );
}
