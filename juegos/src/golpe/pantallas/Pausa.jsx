import { useState } from 'react';
import { canKeep, forget, keep } from '../motor/memoria.js';

export default function Pausa({ onResume, onQuit }) {
  const [kept, setKept] = useState(false), can = canKeep();
  return (
    <div className="screen dim">
      <h1>Pausa</h1>
      <button className="main" onClick={onResume}>Seguir</button>
      <button disabled={!can || kept} onClick={() => setKept(keep(false))}>{kept ? '✓ Partida guardada' : 'Guardar partida'}</button>
      {!can && <p className="hint">No se puede guardar con la policía o los guardias encima.</p>}
      <button onClick={() => { keep(false); onQuit(); }}>Salir al menú</button>
      <button className="small" onClick={() => { forget(); onQuit(); }}>Abandonar el golpe</button>
    </div>
  );
}
