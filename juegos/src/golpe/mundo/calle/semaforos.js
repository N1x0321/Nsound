// Semáforos que mandan de verdad sobre el tráfico: 9 s verde, 2 s ámbar y el otro eje.
import * as THREE from 'three';
import { flat } from '../texturas.js';
import { local } from '../objetos/index.js';

const COLORS = [0xff2030, 0xffb020, 0x28ff7a];
/** Luz de un eje en un cruce: 0 rojo, 1 ámbar, 2 verde. */
const phase = (t, cross, along) => { const a = (t + cross * 5.5) % 22, b = along === 'x' ? a : (a + 11) % 22; return b < 9 ? 2 : b < 10.8 ? 1 : 0; };
/** Poste con brazo y dos cabezas; los focos van aparte cuando se repite. */
export function signalPost(k, g, s, bulb) {
  const body = k.plain(0x17181d, 0.5, 0.5), yellow = k.plain(0xd8a018, 0.5, 0.3), ry = s.along === 'x' ? (-s.dir * Math.PI) / 2 : s.dir > 0 ? Math.PI : 0, o = local(k, g, s.x, 0, s.z, 0), [ax, az] = s.arm; o.c(0.14, 0.17, 0.5, body, 0, 0.25, 0, 12); o.c(0.07, 0.09, 5.6, body, 0, 2.8, 0, 10); o.b(ax ? 4.6 : 0.1, 0.1, az ? 4.6 : 0.1, body, ax * 2.3, 5.45, az * 2.3);
  for (const [x, y, z] of [[ax * 4.3, 5.05, az * 4.3], [ax * 0.02, 2.9, az * 0.02]]) { const h = local(k, g, s.x + x, y, s.z + z, ry); h.r(0.34, 1.02, 0.24, yellow, 0, 0, 0.1, 0, 0, 0.05); h.b(0.5, 1.2, 0.03, body, 0, 0, -0.03); [0.32, 0, -0.32].forEach((dy, i) => { bulb?.(h, dy, i); h.put(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 12, 1, true, Math.PI, Math.PI).rotateX(Math.PI / 2), body, h.at(0, dy, 0.3)); }); }
}
/** Todos los focos de la ciudad nueva en un dibujo: cada uno sabe cuándo le toca. */
export function bulbs(list) {
  const g = new THREE.CircleGeometry(0.115, 12), n = list.length * 6, mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'attribute vec2 aP;varying vec2 vP;void main(){vP=aP;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT;varying vec2 vP;void main(){float b=mod(uT+vP.x,22.),s=b<9.?2.:b<10.8?1.:0.;vec3 c=vP.y<.5?vec3(1.,.015,.03):vP.y<1.5?vec3(1.,.43,.015):vec3(.02,1.,.2);gl_FragColor=vec4(c*(abs(s-vP.y)<.5?2.4:.07),1.);\n#include <colorspace_fragment>\n}' });
  const mesh = new THREE.InstancedMesh(g, mat, n), a = new Float32Array(n * 2), m = new THREE.Matrix4(), e = new THREE.Vector3(1, 1, 1); let i = 0;
  for (const s of list) { const ry = s.along === 'x' ? (-s.dir * Math.PI) / 2 : s.dir > 0 ? Math.PI : 0, [ax, az] = s.arm, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)); for (const [x, y, z] of [[ax * 4.3, 5.05, az * 4.3], [ax * 0.02, 2.9, az * 0.02]]) [0.32, 0, -0.32].forEach((dy, c) => { m.compose(new THREE.Vector3(s.x + x + Math.sin(ry) * 0.226, y + dy, s.z + z + Math.cos(ry) * 0.226), q, e); mesh.setMatrixAt(i, m); a[i * 2] = s.cross * 5.5 + (s.along === 'x' ? 0 : 11); a[i * 2 + 1] = c; i++; }); }
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 2)); mesh.frustumCulled = false; mesh.userData.merged = true; return { mesh, tick(t) { mat.uniforms.uT.value = t % 22; } };
}
export function buildSignals(k, list, posts, more = []) {
  const all = [...list, ...more], mats = {}, lamp = (key, i) => (mats[key + i] ||= flat({ color: COLORS[i] })), body = k.plain(0x17181d, 0.5, 0.5), yellow = k.plain(0xd8a018, 0.5, 0.3);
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
    red(c, t) { let best = Infinity; for (const s of all) { if (s.along !== c.along || s.dir !== c.dir || Math.abs(s.x - c.o.position.x) > 40 || Math.abs(s.z - c.o.position.z) > 40 || phase(t, s.cross, s.along) === 2) continue; if (Math.abs((s.along === 'x' ? s.h : s.v) + 5 - c.lane) > 5) continue; const line = (s.along === 'x' ? s.v : s.h) + (s.dir > 0 ? -3.7 : 13.7), d = (line - (c.pos + c.dir * 2.7)) * c.dir; if (d > -1.2 && d < best) best = d; } return best; },
  };
}
