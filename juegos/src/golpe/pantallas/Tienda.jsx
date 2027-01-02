import { UPGRADES, WEAPONS } from '../datos/armas.js';
import { buy } from '../motor/index.js';
import { money } from '../motor/util.js';
import { useSave } from './useSave.js';

const ITEMS = Object.entries({ ...WEAPONS, ...UPGRADES }).filter(([, it]) => it.price > 0);

export default function Tienda() {
  const { cash, owned } = useSave();
  return (
    <section>
      <h2>Tienda · {money(cash)}</h2>
      <div className="row shop">
        {ITEMS.map(([k, it]) => {
          const mine = owned.includes(k);
          return (
            <button key={k} disabled={mine || cash < it.price} onClick={() => buy(k, it.price)}>
              <b>{it.name}</b>
              <small>{mine ? 'Comprado' : money(it.price)}{it.desc && ` · ${it.desc}`}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
