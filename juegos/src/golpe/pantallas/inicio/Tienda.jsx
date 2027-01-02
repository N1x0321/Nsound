import { useEffect, useState } from 'react';
import { SHOP, tagOf } from '../../datos/tienda.js';
import { carName, carStats } from '../../motor/conducir.js';
import { buy } from '../../motor/index.js';
import { money } from '../../motor/util.js';
import { showcase } from '../../motor/vestibulo.js';
import { inView, useSave } from '../useSave.js';

const pct = (v, top) => Math.round(Math.min(1, v / top) * 100);
/** Barras de cada pieza: lo que importa a la hora de elegir. */
const STATS = {
  armas: (w) => [['Daño', pct(w.dmg * (w.pellets || 1), 152)], ['Cadencia', pct(1 / w.rate, 12)], ['Precisión', pct(0.02 / (w.spread + 0.01), 1)], ['Sigilo', pct(36 - w.noise, 32)], ['Cargador', pct(w.mag, 32)]],
  vehiculos: (r) => carStats(r.model),
};
const nameOf = (shop, it) => (shop.id === 'vehiculos' ? carName(it.model) : it.name);

/** La tienda del búnker: la pieza elegida gira en el expositor y aquí se compra o se equipa. */
export default function Tienda() {
  const save = useSave(), { cash, owned, finish } = save, [sid, setSid] = useState('armas'), shop = SHOP.find((s) => s.id === sid), ids = Object.keys(shop.items);
  const [pick, setPick] = useState({}), id = pick[sid] || (shop.pick && save[shop.pick] && shop.items[save[shop.pick]] ? save[shop.pick] : ids[sid === 'armas' ? 1 : 0]), it = shop.items[id];
  const has = (k) => !shop.items[k].price || owned.includes(tagOf(shop, k)), on = (k) => (shop.pick ? save[shop.pick] === k : has(k)), lack = it.price - cash, got = has(id);
  useEffect(() => { showcase({ spot: 'tienda', shop: sid, id, finish: sid === 'armas' ? finish : '' }); }, [sid, id, finish]);
  return (
    <section className="store">
      <div className="tabs" role="tablist" aria-label="Secciones de la tienda">{SHOP.map((s) => <button key={s.id} ref={inView(s.id === sid)} role="tab" aria-selected={s.id === sid} onClick={() => setSid(s.id)}>{s.name}</button>)}</div>
      <ul className="shelf">
        {ids.map((k) => <li key={k} ref={inView(k === id)}><button aria-pressed={k === id} onClick={() => setPick({ ...pick, [sid]: k })}><b>{nameOf(shop, shop.items[k])}</b><small className={has(k) ? 'mine' : cash < shop.items[k].price ? 'far' : ''}>{on(k) ? (shop.pick ? 'Puesto' : 'Tuyo') : has(k) ? 'Tuyo' : money(shop.items[k].price)}</small></button></li>)}
      </ul>
      <article className="sheet">
        <small>{shop.hint}</small>
        <h2>{nameOf(shop, it)}</h2>
        {it.desc && <p className="effect">{it.desc}</p>}
        <p>{it.note}</p>
        {STATS[sid] && <dl>{STATS[sid](it).map(([k, v]) => <div key={k}><dt>{k}</dt><dd><i style={{ width: `${v}%` }} /></dd></div>)}</dl>}
        <div className="foot">
          <b className="pay">{got ? 'Es tuyo' : money(it.price)}</b>
          {got && !shop.pick ? <button className="main" disabled>Equipado</button> : <button className="main" disabled={(!got && lack > 0) || (got && on(id) && shop.pick !== 'ride')} onClick={() => buy(shop, id)}>{got ? (on(id) ? (shop.pick === 'ride' ? 'Dejar en el garaje' : 'Puesto') : shop.pick === 'ride' ? 'Sacar a la puerta' : 'Ponerse') : lack > 0 ? `Te faltan ${money(lack)}` : 'Comprar'}</button>}
        </div>
      </article>
    </section>
  );
}
