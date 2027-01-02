import { closePanel } from '../../motor/entorno.js';
import Ascensor from './Ascensor.jsx';
import Teclado from './Teclado.jsx';
import Nota from './Nota.jsx';
import Ordenador from './Ordenador.jsx';
import Servicio from './Servicio.jsx';
import Arcade from './Arcade.jsx';
import Plano from './Plano.jsx';
import '../../estilos/paneles.css';

const KIND = { ascensor: Ascensor, teclado: Teclado, nota: Nota, ordenador: Ordenador, servicio: Servicio, arcade: Arcade, plano: Plano };

/** Ventana sobre el juego. El mundo no se detiene mientras está abierta. */
export default function Panel({ panel }) {
  const Body = KIND[panel.type];
  return (
    <div className="panel-back" onPointerDown={(e) => e.target === e.currentTarget && closePanel()}>
      <div className={`window ${panel.type}`} role="dialog">
        <button className="close" onClick={closePanel} aria-label="Cerrar">✕</button>
        <Body {...panel} />
      </div>
    </div>
  );
}
