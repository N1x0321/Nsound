import { ITEMS } from '../datos/contratos.js';
import { money } from '../motor/util.js';
import { Stars } from './inicio/Contratos.jsx';

export default function Final({ result: r, onAgain, onMenu }) {
  return (
    <div className="screen dim over">
      <h1>{r.won ? (r.clean ? 'Golpe perfecto' : 'Escapaste') : 'Golpe fallido'}</h1>
      {r.won ? (
        <>
          {r.job && <><p>{r.job}</p><Stars n={r.rate} /><p><small>★ cumplido · ★ sin alarma · ★ sin muertos</small></p><p>Contrato: {money(r.pay)}</p></>}
          {r.gives && <p className="gift">Nuevo objeto: {ITEMS[r.gives]}</p>}
          {r.last && <p className="gift">La ciudad es tuya.</p>}
          <p>Botín: {money(r.secured)}</p>
          {r.bonus > 0 && <p>Extra por sigilo: {money(r.bonus)}</p>}
          {r.penalty > 0 && <p>Civiles: −{money(r.penalty)}</p>}
          <p className="big">{money(r.total)}</p>
          <p>Mejor golpe: {money(r.best)}</p>
        </>
      ) : <p>{r.why} El botín se queda en la calle.</p>}
      <button className="main" onClick={onAgain}>{r.won ? 'Repetir' : 'Reintentar'}</button>
      <button onClick={onMenu}>Contratos y tienda</button>
    </div>
  );
}
