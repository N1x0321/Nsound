import { press } from '../motor/entrada.js';
import '../estilos/tactil.css';

const BUTTONS = [
  ['low', '🐾', 'Agacharse'], ['notes', '📓', 'Cuaderno'], ['map', '🗺️', 'Mapa'], ['alt', '🤏', 'Robar tarjeta'],
  ['mask', '🎭', 'Máscara'], ['shout', '📢', 'Gritar'], ['swap', '🔁', 'Cambiar de arma'],
  ['reload', '🔄', 'Recargar'], ['use', '✋', 'Usar'], ['fire', '🎯', 'Disparar'],
];

const DRIVE = [['map', '🗺️', 'Mapa'], ['reload', '📻', 'Radio'], ['shout', '📯', 'Claxon'], ['low', '💡', 'Luces'], ['use', '🚪', 'Bajar'], ['fire', '🅿️', 'Freno de mano']];

/** Botones para el móvil; cambian al volante. */
export default function Controles({ driving }) {
  const hold = (name) => ({
    onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(name, true); },
    onPointerUp: () => press(name, false),
    onPointerCancel: () => press(name, false),
  });
  return <div className="touch">{(driving ? DRIVE : BUTTONS).map(([name, icon, label]) => <button key={name} className={name} aria-label={label} {...hold(name)}>{icon}</button>)}</div>;
}
