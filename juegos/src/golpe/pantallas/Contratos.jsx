import { CONTRACTS, ITEMS } from '../datos/contratos.js';
import { byId } from '../datos/edificios.js';
import { unlocked } from '../motor/contrato.js';
import { items } from '../motor/guardado.js';
import { money } from '../motor/util.js';
import { useSave } from './useSave.js';
import '../estilos/contratos.css';

export const Stars = ({ n }) => <span className="stars" aria-label={`${n} de 3 estrellas`}>{'★★★'.slice(0, n)}<i>{'★★★'.slice(n)}</i></span>;

/** La campaña: cada contrato abre el siguiente. */
export default function Contratos({ onPlay }) {
  const { done } = useSave(), mine = items();
  return (
    <section>
      <h2>Contratos · {Object.keys(done).length}/{CONTRACTS.length}</h2>
      <div className="jobs">
        {CONTRACTS.map((c, i) => {
          const open = unlocked(c);
          return (
            <button key={c.id} className={`job ${done[c.id] ? 'done' : ''}`} disabled={!open} onClick={() => onPlay(c.id)}>
              <b>{i + 1}. {open ? c.name : '???'}</b>
              <small>{open ? `${byId[c.b].name} · ${byId[c.b].levels.length} ${byId[c.b].levels.length > 1 ? 'plantas' : 'planta'}` : 'Completa el anterior'}</small>
              {open && <p>{c.brief}</p>}
              <span className="pay">{open ? money(c.pay) : '🔒'} <Stars n={done[c.id] || 0} /></span>
            </button>
          );
        })}
      </div>
      <p className="items">{Object.entries(ITEMS).map(([k, n]) => <span key={k} className={mine.includes(k) ? 'got' : ''}>{mine.includes(k) ? '✓' : '○'} {n}</span>)}</p>
    </section>
  );
}
