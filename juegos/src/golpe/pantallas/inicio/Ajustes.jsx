import { change } from '../../motor/guardado.js';
import { TIER_NAME, TIERS } from '../../motor/equipo.js';
import { useSave } from '../useSave.js';
import Ayuda from './Ayuda.jsx';

/** Gráficos y cómo se juega. */
export default function Ajustes() {
  const { quality, manual } = useSave(), set = (patch) => { change(patch); location.reload(); };
  return (
    <section className="prefs">
      <h2>Gráficos</h2>
      <div className="poses">
        <button aria-pressed={!manual} onClick={() => manual && set({ manual: false })}>Automáticos{!manual && ` (${TIER_NAME[quality]})`}</button>
        {TIERS.map((t) => <button key={t} aria-pressed={!!manual && quality === t} onClick={() => set({ quality: t, manual: true })}>{TIER_NAME[t][0].toUpperCase() + TIER_NAME[t].slice(1)}</button>)}
      </div>
      <Ayuda />
    </section>
  );
}
