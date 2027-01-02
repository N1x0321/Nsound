import { useState } from 'react';
import { CONTRACTS, ITEMS } from '../../datos/contratos.js';
import { byId } from '../../datos/edificios.js';
import { unlocked } from '../../motor/contrato.js';
import { items } from '../../motor/guardado.js';
import { money } from '../../motor/util.js';
import { inView, useSave } from '../useSave.js';

export const Stars = ({ n }) => <span className="stars" aria-label={`${n} de 3 estrellas`}>{'★★★'.slice(0, n)}<i>{'★★★'.slice(n)}</i></span>;

/** La campaña sobre la mesa de planes: se elige en la lista y la ficha cuenta el golpe. */
export default function Contratos({ onPlay }) {
  const { done } = useSave(), mine = items(), [id, setId] = useState((CONTRACTS.find((c) => unlocked(c) && !done[c.id]) || CONTRACTS[0]).id), c = CONTRACTS.find((q) => q.id === id), b = byId[c.b], open = unlocked(c), miss = (c.needs || []).filter((n) => !mine.includes(n));
  return (
    <section className="jobs">
      <ol className="joblist">
        {CONTRACTS.map((q, i) => <li key={q.id} ref={inView(q.id === id)}><button aria-pressed={q.id === id} className={unlocked(q) ? '' : 'locked'} onClick={() => setId(q.id)}><em>{String(i + 1).padStart(2, '0')}</em><span>{unlocked(q) ? q.name : 'Bloqueado'}</span>{done[q.id] ? <Stars n={done[q.id]} /> : null}</button></li>)}
      </ol>
      <article className="sheet">
        {open ? (
          <>
            <small>{b.name} · {b.levels.length > 1 ? `${b.levels.length} plantas` : 'una planta'}</small>
            <h2>{c.name}</h2>
            <p>{c.brief}</p>
            <ul>{c.steps.map(([, , text, opt]) => <li key={text} className={opt ? 'opt' : ''}>{text}{opt ? ' (opcional)' : ''}</li>)}</ul>
            {c.gives && <p className="gift">Te llevas: {ITEMS[c.gives]}</p>}
            <div className="foot"><b className="pay">{money(c.pay)}</b><Stars n={done[c.id] || 0} /><button className="main" onClick={() => onPlay(c.id)}>{done[c.id] ? 'Repetir' : 'Empezar'}</button></div>
          </>
        ) : (
          <><small>Contrato {CONTRACTS.indexOf(c) + 1}</small><h2>Bloqueado</h2><p>{miss.length ? `Te falta: ${miss.map((n) => ITEMS[n]).join(', ')}.` : 'Completa antes el contrato anterior.'}</p></>
        )}
      </article>
    </section>
  );
}
