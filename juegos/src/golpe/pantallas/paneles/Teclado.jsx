import { useEffect, useState } from 'react';
import { forceIt, tryCode, useCard as passCard, notebook } from '../../motor/entorno.js';
import { startDrill } from '../../motor/acciones.js';
import { closePanel } from '../../motor/entorno.js';

/** Clave de cuatro cifras, tarjeta o fuerza bruta: tú eliges. */
export default function Teclado({ title, tries, card, force, only, wrong, drill }) {
  const [code, setCode] = useState('');
  useEffect(() => { if (wrong) setCode(''); }, [wrong]);
  useEffect(() => { if (code.length === 4) { const id = setTimeout(() => tryCode(code), 160); return () => clearTimeout(id); } }, [code]);
  const add = (d) => setCode((c) => (c.length < 4 ? c + d : c));
  useEffect(() => {
    const press = (e) => { if (/^\d$/.test(e.key)) add(e.key); else if (e.key === 'Backspace') setCode((c) => c.slice(0, -1)); };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, []);
  return (
    <>
      <h3>{title}</h3>
      {only !== 'tarjeta' && (
        <>
          <div key={wrong || 0} className={`digits ${wrong ? 'bad' : ''}`}>{[0, 1, 2, 3].map((i) => <span key={i}>{code[i] || '·'}</span>)}</div>
          <p className="hint">{wrong ? 'Clave incorrecta. ' : ''}Te quedan {tries} {tries > 1 ? 'intentos' : 'intento'} antes de que salte la alarma.</p>
          <div className="keys">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} onClick={() => add(String(d))}>{d}</button>)}<button onClick={() => setCode('')}>C</button><button onClick={() => add('0')}>0</button><button onClick={() => setCode((c) => c.slice(0, -1))}>⌫</button></div>
        </>
      )}
      {only === 'tarjeta' && <p className="hint">{card ? 'Tienes una tarjeta que sirve.' : 'Los guardias llevan tarjeta: róbala por la espalda o regístralos. También se puede imprimir en un ordenador.'}</p>}
      <div className="options">
        {card && <button className="main" onClick={passCard}>Pasar la tarjeta</button>}
        {force > 0 && <button onClick={forceIt}>Forzar ({force} s, hace ruido)</button>}
        {drill && <button onClick={() => { closePanel(); startDrill(); }}>Usar el taladro (ruidoso)</button>}
        <button onClick={() => { closePanel(); notebook(); }}>Cuaderno</button>
      </div>
    </>
  );
}
