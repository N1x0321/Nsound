import { useEffect, useRef, useState } from 'react';
import { PLACES_ON_MAP, drawPlan, markAt, planView } from '../../motor/minimapa.js';
import { clearWay } from '../../motor/gps.js';
import { getSave } from '../../motor/guardado.js';
import { DISCS } from '../../datos/servicios.js';

/** El mapa de toda la ciudad: se arrastra, se acerca y al tocar marca un destino con ruta. */
export default function Plano() {
  const ref = useRef(null), view = useRef(null), drag = useRef(null), [, redraw] = useState(0);
  const zoom = (f) => { const v = view.current; v.s = Math.max(0.35, Math.min(6, v.s * f)); };
  useEffect(() => {
    const c = ref.current, size = () => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; view.current = { ...planView(c), ...(view.current && { x: view.current.x, z: view.current.z, s: view.current.s }) }; }; size();
    const wheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 0.87); }; c.addEventListener('wheel', wheel, { passive: false }); addEventListener('resize', size); let raf; const loop = () => { raf = requestAnimationFrame(loop); drawPlan(c, view.current); }; loop();
    return () => { cancelAnimationFrame(raf); c.removeEventListener('wheel', wheel); removeEventListener('resize', size); };
  }, []);
  const spot = (e) => { const r = ref.current.getBoundingClientRect(), v = view.current, k = ref.current.width / r.width; return [v.x + ((e.clientX - r.left) * k - ref.current.width / 2) / v.s, v.z + ((e.clientY - r.top) * k - ref.current.height / 2) / v.s]; };
  return (
    <>
      <canvas ref={ref} className="plan"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, moved: 0 }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const k = ref.current.width / ref.current.getBoundingClientRect().width, v = view.current; v.x -= ((e.clientX - d.x) * k) / v.s; v.z -= ((e.clientY - d.y) * k) / v.s; d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; }}
        onPointerUp={(e) => { if (drag.current?.moved < 6) { markAt(...spot(e)); redraw((n) => n + 1); } drag.current = null; }} />
      <div className="plan-bar">
        <button onClick={() => zoom(1.3)} aria-label="Acercar">＋</button><button onClick={() => zoom(0.77)} aria-label="Alejar">－</button><button onClick={() => { clearWay(); redraw((n) => n + 1); }}>Quitar destino</button>
        <span>Toca para marcar destino · Discos {(getSave().discs || []).length}/{DISCS.length}</span>
      </div>
      <div className="legend">{PLACES_ON_MAP.map(([icon, name, x, z]) => <button key={name} onClick={() => { const v = view.current; v.x = x; v.z = z; v.s = Math.max(v.s, 1.6); markAt(x, z, name); redraw((n) => n + 1); }}>{icon} {name}</button>)}</div>
    </>
  );
}
