import { useEffect, useRef } from 'react';
import { drawMap } from '../motor/minimapa.js';
import { press } from '../motor/entrada.js';

export default function Mapa() {
  const ref = useRef(null);
  useEffect(() => {
    const id = setInterval(() => drawMap(ref.current), 90);
    return () => clearInterval(id);
  }, []);
  return <canvas ref={ref} className="map" width="240" height="180" role="button" aria-label="Abrir el mapa" onClick={() => press('map', true)} />;
}
