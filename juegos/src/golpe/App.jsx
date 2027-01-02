import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getSnap, onSnap } from './motor/avisos.js';
import { boot, pause, play, resume, toMenu } from './motor/index.js';
import Carga from './pantallas/Carga.jsx';
import Inicio from './pantallas/inicio/Inicio.jsx';
import Marcador from './pantallas/Marcador.jsx';
import Pausa from './pantallas/Pausa.jsx';
import Final from './pantallas/Final.jsx';
import Panel from './pantallas/paneles/Panel.jsx';

let started = false; // el motor arranca una sola vez, aunque React vuelva a montar

/** El motor dibuja en el lienzo; React solo pinta la pantalla que toca encima. */
export default function App() {
  const canvas = useRef(null);
  const snap = useSyncExternalStore(onSnap, getSnap);
  useEffect(() => { if (!started) { started = true; boot(canvas.current); } }, []);
  const { screen } = snap;
  return (
    <>
      <canvas id="view" ref={canvas} />
      {screen === 'load' && <Carga progress={snap.progress} error={snap.error} />}
      {screen === 'menu' && <Inicio onPlay={play} onContinue={resume} />}
      {(screen === 'play' || screen === 'pause') && snap.hud && <Marcador hud={snap.hud} onPause={() => pause(true)} />}
      {screen === 'play' && snap.panel && <Panel key={snap.panel.type + (snap.panel.b || '')} panel={snap.panel} />}
      {screen === 'pause' && <Pausa onResume={() => pause(false)} onQuit={toMenu} />}
      {screen === 'over' && <Final result={snap.result} onAgain={() => play()} onMenu={toMenu} />}
    </>
  );
}
