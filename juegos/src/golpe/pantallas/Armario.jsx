import { useState } from 'react';
import { OUTFITS } from '../datos/conjuntos.js';
import { wear } from '../motor/index.js';
import { useSave } from './useSave.js';

export default function Armario() {
  const { outfit } = useSave();
  const [busy, setBusy] = useState('');
  const pick = async (k) => { setBusy(k); try { await wear(k); } finally { setBusy(''); } };
  return (
    <section>
      <h2>Armario</h2>
      <div className="row">
        {Object.entries(OUTFITS).map(([k, name]) => (
          <button key={k} aria-pressed={outfit === k} disabled={busy === k} onClick={() => pick(k)}>{name}</button>
        ))}
      </div>
    </section>
  );
}
