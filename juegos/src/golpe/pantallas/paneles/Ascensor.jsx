import { useEffect } from 'react';
import { panelMove } from '../../motor/entorno.js';

export default function Ascensor({ name, floors, now }) {
  useEffect(() => {
    const press = (e) => { const i = +e.key - 1; if (i >= 0 && i < floors.length && i !== now) panelMove('ascensor', i); };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, [floors, now]);
  return (
    <>
      <h3>{name}</h3>
      <div className="floors">
        {floors.map((f, i) => <button key={f} className={i === now ? 'here' : ''} disabled={i === now} onClick={() => panelMove('ascensor', i)}><b>{i + 1}</b>{f}</button>).reverse()}
      </div>
    </>
  );
}
