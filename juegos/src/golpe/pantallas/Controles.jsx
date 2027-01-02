import { press } from '../motor/entrada.js';
import '../estilos/tactil.css';

const BUTTONS = [
  ['low', '🐾', 'Agacharse'], ['notes', '📓', 'Cuaderno'], ['alt', '🤏', 'Robar tarjeta'],
  ['mask', '🎭', 'Máscara'], ['shout', '📢', 'Gritar'], ['swap', '🔁', 'Cambiar de arma'],
  ['reload', '🔄', 'Recargar'], ['use', '✋', 'Usar'], ['fire', '🎯', 'Disparar'],
];

/** Botones para el móvil. */
export default function Controles() {
  const hold = (name) => ({
    onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(name, true); },
    onPointerUp: () => press(name, false),
    onPointerCancel: () => press(name, false),
  });
  return <div className="touch">{BUTTONS.map(([name, icon, label]) => <button key={name} className={name} aria-label={label} {...hold(name)}>{icon}</button>)}</div>;
}
