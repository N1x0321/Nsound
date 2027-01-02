// Semáforos que mandan de verdad sobre el tráfico: 9 s verde, 2 s ámbar y el otro eje.
import * as THREE from 'three';
import { flat } from '../texturas.js';
import { local } from '../objetos/index.js';

const COLORS = [0xff2030, 0xffb020, 0x28ff7a];
/** Luz de un eje en un cruce: 0 rojo, 1 ámbar, 2 verde. */
const phase = (t, cross, along) => { const a = (t + cross * 5.5) % 22, b = along === 'x' ? a : (a + 11) % 22; return b < 9 ? 2 : b < 10.8 ? 1 : 0; };
export function buildSignals(k, list, posts) {
  const mats = {}, lamp = (key, i) => (mats[key + i] ||= flat({ color: COLORS[i] })), body = k.plain(0x17181d, 0.5, 0.5), yellow = k.plain(0xd8a018, 0.5, 0.3);
  for (const s of list) {
    posts.push([s.x, s.z, 0.13]);
    // el foco mira a quien llega
    const ry = s.along === 'x' ? (-s.dir * Math.PI) / 2 : s.dir > 0 ? Math.PI : 0, key = s.cross + s.along;
    k.zone((g) => {
      const o = local(k, g, s.x, 0, s.z, 0), [ax, az] = s.arm; o.c(0.14, 0.17, 0.5, body, 0, 0.25, 0, 12); o.c(0.07, 0.09, 5.6, body, 0, 2.8, 0, 10); o.b(ax ? 4.6 : 0.1, 0.1, az ? 4.6 : 0.1, body, ax * 2.3, 5.45, az * 2.3);
      for (const [x, y, z] of [[ax * 4.3, 5.05, az * 4.3], [ax * 0.02, 2.9, az * 0.02]]) {
        const h = local(k, g, s.x + x, y, s.z + z, ry); h.r(0.34, 1.02, 0.24, yellow, 0, 0, 0.1, 0, 0, 0.05); h.b(0.5, 1.2, 0.03, body, 0, 0, -0.03);
        [0.32, 0, -0.32].forEach((dy, i) => { h.put(new THREE.CircleGeometry(0.115, 20), lamp(key, i), h.at(0, dy, 0.226)); h.put(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 16, 1, true, Math.PI, Math.PI).rotateX(Math.PI / 2), body, h.at(0, dy, 0.3)); });
      }
    }).userData.far = 80;
  }
  return {
    tick(t) { for (let c = 0; c < 4; c++) for (const along of ['x', 'z']) { const on = phase(t, c, along); for (let i = 0; i < 3; i++) lamp(c + along, i).color.setHex(COLORS[i]).multiplyScalar(on === i ? 2.4 : 0.07); } },
    /** Metros hasta la línea de parada si toca frenar, o infinito. */
    red(c, t) { let best = Infinity; for (const s of list) { if (s.along !== c.along || s.dir !== c.dir || phase(t, s.cross, s.along) === 2) continue; if (Math.abs((s.along === 'x' ? s.h : s.v) + 5 - c.lane) > 5) continue; const line = (s.along === 'x' ? s.v : s.h) + (s.dir > 0 ? -3.7 : 13.7), d = (line - (c.pos + c.dir * 2.7)) * c.dir; if (d > -1.2 && d < best) best = d; } return best; },
  };
}
