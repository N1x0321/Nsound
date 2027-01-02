import { useState } from 'react';
import { BAG_OF, OUTFITS } from '../datos/conjuntos.js';
import { change } from '../motor/guardado.js';
import { wear } from '../motor/index.js';
import thumbs from '../arte/personaje/ropa.webp';
import { useSave } from './useSave.js';

export default function Armario() {
  const { outfit, bag } = useSave();
  const [busy, setBusy] = useState('');
  const pick = async (k) => { setBusy(k); try { await wear(k); } finally { setBusy(''); } };
  return (
    <section>
      <h2>Armario</h2>
      <div className="closet">
        {Object.entries(OUTFITS).map(([k, name], i) => (
          <button key={k} aria-pressed={outfit === k} disabled={busy === k} onClick={() => pick(k)}>
            <i style={{ backgroundImage: `url(${thumbs})`, backgroundPosition: `${-i * 44}px 0` }} />{name}
          </button>
        ))}
      </div>
      <button className="wide" aria-pressed={!!bag} onClick={() => change({ bag: !bag })}>
        {BAG_OF[outfit] === 'mochila' ? 'Mochila Shark' : 'Bolsa Shark'}: {bag ? 'siempre encima' : 'solo con botín'}
      </button>
    </section>
  );
}
