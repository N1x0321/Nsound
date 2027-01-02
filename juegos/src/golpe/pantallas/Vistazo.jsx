import { useEffect, useRef } from 'react';
import { atlas, person } from '../personajes/index.js';
import { BAG_OF } from '../datos/conjuntos.js';
import { useSave } from './useSave.js';

const W = 760, H = 480, PX = 224; // puntos del dibujo por metro
/** Qué hace el chico en el menú: camina un rato, se para, bebe, mira el móvil y baila. */
const ACTS = [['', 24], ['lata', 14], ['bebe', 8], ['lata', 8], ['movil', 14], ['', 24], ['baile', 5], ['lata', 4], ['baile', 5]];
/** El chico con su conjunto y los dos perros. */
export default function Vistazo() {
  const ref = useRef(null), { outfit, bag } = useSave();
  useEffect(() => {
    const cv = ref.current, k = Math.min(2, devicePixelRatio || 1); cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k); g.imageSmoothingQuality = 'high';
    const made = new Map(), me = (still, phase) => { const key = still + phase; if (!made.has(key)) made.set(key, person({ outfit, view: 'front', phase, still, bag: bag && (!still || still === 'lata') ? BAG_OF[outfit] : '' }, k)); return made.get(key); };
    const pet = (name, x, flip, breath) => { const a = atlas.perros, q = a.at[name], [u, v, w, h] = q.uv, [bw, bh, px, py] = q.box, s = PX * 1.18; g.save(); g.translate(x, 452); g.scale(flip, 1 + breath); g.drawImage(a.image, u * a.image.width, (1 - v - h) * a.image.height, w * a.image.width, h * a.image.height, -px * s, -py * s, bw * s, bh * s); g.restore(); };
    let f = 0, act = 0, left = ACTS[0][1];
    const paint = () => {
      const [still] = ACTS[act], sit = still ? [11, 0] : null, air = Math.sin(f * 0.35) * 0.008;
      g.clearRect(0, 0, W, H); pet(`beagle${sit ? sit[0] : 4 + (f % 6)}`, 158, 1, sit ? air : 0); pet(`jack${sit ? sit[1] : 4 + (f % 6)}`, 602, -1, sit ? -air : 0);
      const c = me(still, still ? 0 : 1 + (f % 8)); g.save(); g.translate(380, 452); if (still === 'baile' && act % 2) g.scale(-1, 1); g.scale(1, still ? 1 + air : 1); g.drawImage(c, -132, -444, 264, 456); g.restore();
      f++; if (--left <= 0) { act = (act + 1) % ACTS.length; left = ACTS[act][1]; }
    };
    paint(); const id = setInterval(paint, 120); return () => clearInterval(id);
  }, [outfit, bag]);
  return <canvas ref={ref} className="preview" width={W} height={H} />;
}
