import { useEffect, useState } from 'react';
import thumbs from '../../arte/personaje/ropa.webp';
import { BAG_OF, OUTFITS } from '../../datos/conjuntos.js';
import { change } from '../../motor/guardado.js';
import { wear } from '../../motor/index.js';
import { showcase } from '../../motor/vestibulo.js';
import { inView, useSave } from '../useSave.js';

const POSES = [['', 'De pie'], ['lata', 'Con lata'], ['movil', 'Al móvil'], ['baile', 'Bailando'], ['mask', 'Con pañuelo']];
/** Ropa, mochila y postura: el chico se cambia delante de ti. */
export default function Vestuario() {
  const { outfit, bag } = useSave(), [busy, setBusy] = useState(''), [pose, setPose] = useState('');
  const pick = async (k) => { setBusy(k); try { await wear(k); } finally { setBusy(''); } };
  useEffect(() => { showcase({ spot: 'vestuario', pose }); }, [pose]);
  return (
    <section className="closet">
      <ul className="racks">
        {Object.entries(OUTFITS).map(([k, name], i, all) => <li key={k} ref={inView(outfit === k)}><button aria-pressed={outfit === k} disabled={busy === k} onClick={() => pick(k)}><i style={{ backgroundImage: `url(${thumbs})`, backgroundPosition: `${(i / (all.length - 1)) * 100}% 0` }} /><span>{name}</span></button></li>)}
      </ul>
      <div className="poses">
        {POSES.map(([k, name]) => <button key={name} aria-pressed={pose === k} onClick={() => setPose(k)}>{name}</button>)}
        <button aria-pressed={!!bag} onClick={() => change({ bag: !bag })}>{BAG_OF[outfit] === 'mochila' ? 'Mochila' : 'Bolsa'} Shark: {bag ? 'siempre' : 'solo con botín'}</button>
      </div>
    </section>
  );
}
