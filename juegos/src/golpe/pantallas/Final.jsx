import { money } from '../motor/util.js';

export default function Final({ result: r, onAgain, onMenu }) {
  return (
    <div className="screen dim over">
      <h1>{r.won ? (r.clean ? 'Golpe perfecto' : 'Escapaste') : 'Golpe fallido'}</h1>
      {r.won ? (
        <>
          <p>Botín: {money(r.secured)}</p>
          {r.bonus > 0 && <p>Extra por sigilo: {money(r.bonus)}</p>}
          {r.penalty > 0 && <p>Civiles: −{money(r.penalty)}</p>}
          <p className="big">{money(r.total)}</p>
          <p>Mejor golpe: {money(r.best)}</p>
        </>
      ) : <p>{r.why} El botín se queda en la calle.</p>}
      <button className="main" onClick={onAgain}>Otro golpe</button>
      <button onClick={onMenu}>Menú y tienda</button>
    </div>
  );
}
