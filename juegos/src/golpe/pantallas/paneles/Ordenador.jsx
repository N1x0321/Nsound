import { useState } from 'react';
import { COMPUTER, compute } from '../../motor/entorno.js';

export default function Ordenador({ b, name, used }) {
  const [now, setNow] = useState('');
  const busy = now && !used.includes(b + now);
  return (
    <>
      <h3>{name} · Seguridad</h3>
      <div className="commands">
        {Object.entries(COMPUTER).map(([id, [text, secs]]) => {
          const done = used.includes(b + id);
          return <button key={id} disabled={done || busy} className={now === id && busy ? 'running' : ''} onClick={() => { setNow(id); compute(id); }}><span>{done ? '✓' : '›'} {text}</span><small>{done ? 'hecho' : `${secs} s`}</small></button>;
        })}
      </div>
      <p className="hint">Mientras escribes, el mundo sigue. Vigila tu espalda.</p>
    </>
  );
}
