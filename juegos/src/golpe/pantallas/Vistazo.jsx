import { useEffect, useRef } from 'react';
import { dog, person } from '../personajes/index.js';
import { getSave } from '../motor/guardado.js';

/** El chico con su conjunto y los dos perros, caminando en el menú. */
export default function Vistazo() {
  const ref = useRef(null);
  useEffect(() => {
    const g = ref.current.getContext('2d');
    const paint = (f) => {
      g.clearRect(0, 0, 760, 480);
      g.drawImage(dog('beagle', 4 + (f % 6)), 20, 236, 270, 216);
      g.save(); g.translate(740, 0); g.scale(-1, 1); g.drawImage(dog('jack', 4 + (f % 6)), 0, 236, 270, 216); g.restore();
      g.drawImage(person({ kind: 'hero', outfit: getSave().outfit, view: 'front', phase: 1 + (f % 8) }), 248, 8, 264, 456);
    };
    let f = 0;
    paint(f);
    const id = setInterval(() => paint(++f), 120);
    return () => clearInterval(id);
  }, []);
  return <canvas ref={ref} className="preview" width="760" height="480" />;
}
