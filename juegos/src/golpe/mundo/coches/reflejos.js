// Lo que reflejan los coches es la ciudad de verdad: fotos envolventes tomadas en varios puntos.
import * as THREE from 'three';
import { at, byId } from '../../datos/edificios.js';

const inside = (id, d = 4.5) => { const p = at(byId[id], 0, d); return [p.x, p.z, id]; };
const SPOTS = [[24, 45], [61, 45], [92, 45], [112, 45], [133, 45], [166, 45], [61, 72], [133, 72], [61, 22], [133, 22], [30, 101], [61, 101], [96, 101], [133, 101], [168, 101], [61, 128], [133, 130], [97, 30], inside('medallo'), inside('fusion'), inside('hq', 15)];

export function createProbes(scene, renderer, ground) {
  const gen = new THREE.PMREMGenerator(renderer), pos = new THREE.Vector3(), spots = SPOTS.map(([x, z, b]) => ({ x, z, b, map: null }));
  let wait = 0;
  const take = (s) => {
    const before = ground.onBeforeRender, ref = ground.material.uniforms.uRef, r = ref.value;
    ground.onBeforeRender = () => {}; ref.value = 0; pos.set(s.x, s.b ? 1.5 : 1.3, s.z);
    s.map = gen.fromScene(scene, 0.012, 0.3, 160, { size: 256, position: pos }).texture;
    ground.onBeforeRender = before; ref.value = r;
  };
  const near = (o, b) => spots.reduce((m, s) => { const d = Math.hypot(s.x - o.x, s.z - o.z) + (s.b && s.b !== b ? 200 : 0) - (s.b && s.b === b ? 30 : 0); return d < m[0] ? [d, s] : m; }, [1e9, null])[1];
  return {
    /** Reflejo que le toca a un punto; si aún no hay foto, se pide. */
    at: (o, b) => near(o, b)?.map || null,
    /** Hace como mucho una foto por segundo, siempre la más cercana. */
    tick(dt, p, hide) { if ((wait -= dt) > 0 || p.lv) return; const s = near(p, p.b); if (!s || s.map) return; wait = 1; hide(true); take(s); hide(false); },
  };
}
