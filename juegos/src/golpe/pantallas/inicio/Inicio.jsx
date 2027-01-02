import { useEffect, useRef, useState } from 'react';
import logo from '../../arte/marca/logo.webp';
import { CONTRACTS } from '../../datos/contratos.js';
import { byId } from '../../datos/edificios.js';
import { unlocked } from '../../motor/contrato.js';
import { crashed, TIER_NAME } from '../../motor/equipo.js';
import { stored } from '../../motor/memoria.js';
import { money } from '../../motor/util.js';
import { showcase, twist } from '../../motor/vestibulo.js';
import { useSave } from '../useSave.js';
import Ajustes from './Ajustes.jsx';
import Contratos from './Contratos.jsx';
import Tienda from './Tienda.jsx';
import Vestuario from './Vestuario.jsx';
import '../../estilos/inicio.css';

const TABS = [['inicio', 'Inicio', 'M3 11 12 4l9 7v9h-6v-6H9v6H3z'], ['contratos', 'Contratos', 'M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5'], ['tienda', 'Tienda', 'M4 8h16l-1.5 12h-13zM8 8a4 4 0 0 1 8 0'], ['vestuario', 'Vestuario', 'M8 3l4 2.5L16 3l5 4-2.5 4-2-1V21h-9V10l-2 1L3 7z'], ['ajustes', 'Ajustes', 'M4 7h10M18 7h2M4 12h3M11 12h9M4 17h8M16 17h4M14 5v4M7 10v4M12 15v4']];
/** Estrellas ganadas en la campaña. */
const starsOf = (done) => Object.values(done).reduce((a, n) => a + n, 0);

/** El inicio se dibuja dentro del búnker: el lienzo está detrás y aquí solo van los mandos. */
export default function Inicio({ onPlay, onContinue }) {
  const { done, cash, quality, manual } = useSave(), [tab, setTab] = useState('inicio'), [fade, setFade] = useState(0), hold = useRef(null), kept = stored();
  const next = CONTRACTS.find((c) => unlocked(c) && !done[c.id]) || CONTRACTS.at(-1), rep = done[next.id];
  useEffect(() => { if (tab !== 'tienda') showcase({ spot: tab === 'ajustes' ? 'inicio' : tab }); }, [tab]);
  const go = (t) => { if (t === tab) return; setFade(Date.now()); setTab(t); };
  const drag = { onPointerDown: (e) => { hold.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }, onPointerMove: (e) => { if (hold.current === null) return; twist(e.clientX - hold.current); hold.current = e.clientX; }, onPointerUp: () => { hold.current = null; }, onPointerCancel: () => { hold.current = null; } };
  return (
    <div className={`lobby on-${tab}`}>
      <div className="stage" {...drag} />
      {fade > 0 && <div className="cut" key={fade} onAnimationEnd={() => setFade(0)} />}
      <header>
        <button className="brand" onClick={() => go('inicio')} aria-label="Nsound: El Golpe. Inicio"><img src={logo} alt="" /><span>NSOUND</span><b>EL GOLPE</b></button>
        <p className="wallet"><span title="Estrellas">★ {starsOf(done)}<small>/{CONTRACTS.length * 3}</small></span><b>{money(cash)}</b></p>
      </header>
      <nav aria-label="Secciones">
        {TABS.map(([id, name, d]) => <button key={id} id={`tab-${id}`} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg><span>{name}</span></button>)}
      </nav>
      <main key={tab}>
        {tab === 'inicio' && (
          <section className="home">
            {crashed && <p className="notice">La última vez el navegador se quedó sin memoria y cerró el juego. {manual ? 'Prueba con gráficos más ligeros.' : `Hemos bajado los gráficos a «${TIER_NAME[quality]}».`} {kept ? 'Tu partida está guardada.' : ''}</p>}
            {kept && <button className="go" id="continue" onClick={onContinue}><small>Continuar</small><b>{kept.place}</b><i>{kept.jobName} · botín {kept.loot} · {new Date(kept.when).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</i></button>}
            <button className={kept ? 'go other' : 'go'} id="play" onClick={() => onPlay(next.id)}><small>{rep ? 'Repetir el último golpe' : `Contrato ${CONTRACTS.indexOf(next) + 1}`}</small><b>{next.name}</b><i>{byId[next.b].name} · paga {money(next.pay)}</i></button>
            <button className="go plain" id="free" onClick={() => onPlay(null)}><b>Modo libre</b><i>La ciudad entera, sin prisa</i></button>
          </section>
        )}
        {tab === 'contratos' && <Contratos onPlay={onPlay} />}
        {tab === 'tienda' && <Tienda />}
        {tab === 'vestuario' && <Vestuario />}
        {tab === 'ajustes' && <Ajustes />}
      </main>
    </div>
  );
}
