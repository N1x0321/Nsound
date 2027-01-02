import mochila from '../arte/bolsos/mochila.webp';
import bolso from '../arte/bolsos/bolso.webp';
import { money, touch } from '../motor/util.js';
import Mapa from './Mapa.jsx';
import Controles from './Controles.jsx';
import Cuadro from './Cuadro.jsx';
import '../estilos/marcador.css';

const BAG = { mochila, bolso };
const Bar = ({ name, value }) => <div className={`bar ${name}`}><i style={{ width: `${value}%` }} /></div>;

/** Vida, botín, mapa, avisos y arma. Recibe el resumen que publica el motor. */
export default function Marcador({ hud, onPause }) {
  return (
    <div className={`hud ${touch ? 'is-touch' : ''}`}>
      <div className="flash" />
      <div className="vitals panel">
        <Bar name="hp" value={hud.hp} />
        <Bar name="armor" value={hud.armor} />
        <div className="secured">{money(hud.secured)}</div>
        {hud.inv.length > 0 && <div className="inv">{hud.inv.map((t) => <span key={t}>{t}</span>)}</div>}
        {hud.bag && <div className="bag"><img src={BAG[hud.bag.type]} alt="" /><span>{hud.bag.text}</span></div>}
      </div>
      <div className="top panel">
        <div className={`phase ${hud.phase}`}>{hud.status}</div>
        {hud.place && <div className="place">{hud.place}</div>}
        {hud.errand && <div className={`errand ${hud.errand.t < 15 ? 'late' : ''}`}>{hud.errand.text} · {hud.errand.t} s</div>}
        {hud.detect > 0.03 && <Bar name="detect" value={hud.detect * 100} />}
      </div>
      <Mapa />
      {hud.zone && <div className="zone" key={hud.zone.name}><b>{hud.zone.name}</b><span>{hud.zone.note}</span></div>}
      {hud.job && (
        <div className="steps panel">
          <b>{hud.job.name}</b>
          <span className="ok"> {hud.job.steps.filter((s) => s.ok).length}/{hud.job.steps.length}</span>
          {hud.job.steps.filter((s) => !s.ok).slice(0, 3).map((s) => <div key={s.text}>○ {s.text}{s.opt && <em> (opcional)</em>}</div>)}
        </div>
      )}
      <div className="fade" />
      <div className="msgs" aria-live="polite">{hud.msgs.map((m, i) => <p key={m + i}>{m}</p>)}</div>
      {hud.act && <div className="act panel"><div>{hud.act}</div><div className="bar"><i /></div></div>}
      {hud.alt && <div className="second panel"><div>{hud.alt}</div><div className="bar"><i /></div></div>}
      {hud.car ? <Cuadro car={hud.car} /> : <div className="weapon panel"><div>{hud.gun}</div><div className="ammo">{hud.ammo}</div></div>}
      {hud.mask && !hud.car && <div className="cross" />}
      <button className="pause" onClick={onPause} aria-label="Pausa">II</button>
      {touch && <Controles driving={!!hud.car} />}
    </div>
  );
}
