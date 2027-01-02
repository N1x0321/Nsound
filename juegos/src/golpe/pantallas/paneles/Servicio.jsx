import { money } from '../../motor/util.js';
import { choose } from '../../motor/servicios.js';
import { useSave } from '../useSave.js';

/** Mostrador de un negocio: qué ofrece y cuánto cuesta. */
export default function Servicio({ name, icon, options }) {
  const { cash } = useSave();
  return (
    <>
      <h3>{icon} {name}</h3>
      <p className="hint">Llevas {money(cash)}</p>
      <div className="trade">
        {options.map((o, i) => (
          <button key={o.label} disabled={o.off || (o.price > 0 && cash < o.price)} onClick={() => choose(i)}>
            <b>{o.label}</b>{o.price > 0 && <span>{money(o.price)}</span>}{o.note && <small>{o.note}</small>}
          </button>
        ))}
      </div>
    </>
  );
}
