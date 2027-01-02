// La ciudad vista de lejos: volumen y ventanas de los 770 edificios en tres dibujos. El detalle se pone encima al acercarse.
import * as THREE from 'three';
import { FACING } from '../../datos/edificios.js';
import { LOTS, SIGN_LIST } from '../../datos/distritos.js';
import { canvasOf, hex, tex } from '../texturas.js';
import { farWindows, shared } from '../ventanas.js';

const TONE = { ladrillo: 0x4a3430, colonial: 0x5a5046, brutal: 0x3a3944, cristal: 0x22263a, torre: 0x1e2232, hotel: 0x5a5650, casa: 0x6a4a3c, nave: 0x3c3f4a };
const Y = new THREE.Vector3(0, 1, 0), at = (l, x, y, z, turn = 0) => { const a = FACING[l.f], c = Math.cos(a), s = Math.sin(a); return new THREE.Matrix4().makeRotationAxis(Y, a + turn).setPosition(l.cx + x * c + z * s, y, l.cz - x * s + z * c); };
export function buildFar(scene) {
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), LOTS.length), panes = [], col = new THREE.Color(), m = new THREE.Matrix4();
  LOTS.forEach((l, i) => {
    const type = l.model.match(/^[a-z]+?(?=\d)/)[0], w = l.hw * 2 - 1.2, d = l.d - 1.5, H = l.h - 0.3, seed = (i * 7.13) % 97, kind = type === 'cristal' || type === 'torre' ? 1 : type === 'brutal' ? i % 2 : 0;
    m.copy(at(l, 0, H / 2, -l.d / 2 - 0.15)); body.setMatrixAt(i, m.scale(new THREE.Vector3(w, H, d))); body.setColorAt(i, col.setHex(type === 'casa' ? [0x8a3f30, 0x26606a, 0x8a6a2a, 0x3f6a3c, 0x74395e, 0x2c4c78, 0x8a5a3c, 0x5c4878][(i * 3) % 8] : TONE[type]));
    if (type === 'nave') return; const y0 = type === 'casa' ? 0.4 : 4.4, h = H - y0 - 0.5, rw = type === 'torre' ? 3.1 : type === 'casa' ? 2.4 : 3, rh = type === 'torre' ? 3.7 : type === 'casa' ? 2.9 : 3.2; if (h < 1.5) return;
    const pane = (W, x, z, turn, k = kind) => panes.push({ m: at(l, x, y0 + h / 2, z, turn), w: W, h, rw, rh, kind: k, seed: seed + turn });
    pane(w - 0.4, 0, -0.88, 0); pane(w - 0.4, 0, -l.d + 0.58, Math.PI); if (type !== 'casa') for (const s of [-1, 1]) pane(d - 2, s * (w / 2 + 0.02), -l.d / 2, (s * Math.PI) / 2); if (type !== 'casa') panes.push({ m: at(l, 0, 1.9, -0.88), w: w - 0.6, h: 2.8, rw: 3.6, rh: 2.8, kind: 3, seed });
  });
  body.frustumCulled = false; const glass = farWindows(panes); for (const o of [body, glass]) { o.userData.merged = true; scene.add(o); }
  // letreros: un atlas para todos
  const c = canvasOf(2048, 1024), g = c.getContext('2d'), rows = 16, cw = 2048 / 3, ch = 1024 / rows; g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGN_LIST.forEach(([text, neon], i) => { const x = (i % 3) * cw, y = Math.floor(i / 3) * ch, n = hex(neon); g.fillStyle = '#0a0b16'; g.fillRect(x, y, cw, ch); g.strokeStyle = n; g.lineWidth = 3; g.shadowColor = n; g.shadowBlur = 8; g.strokeRect(x + 5, y + 5, cw - 10, ch - 10); g.font = '800 36px "Chakra Petch", sans-serif'; g.fillStyle = '#fff'; g.fillText(text, x + cw / 2, y + ch / 2 + 3, cw - 50); g.shadowBlur = 0; });
  const list = LOTS.filter((l) => l.sign >= 0), slot = new Float32Array(list.length * 2), map = tex(c); map.generateMipmaps = true;
  const mat = new THREE.ShaderMaterial({ uniforms: { tMap: { value: map }, ...shared }, vertexShader: 'attribute vec2 aSlot;varying vec2 vUv;varying vec3 vW;void main(){vUv=(vec2(aSlot.x,15.-aSlot.y)+uv)*vec2(1./3.,1./16.);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform sampler2D tMap;uniform vec3 uFog;varying vec2 vUv;varying vec3 vW;void main(){vec3 c=texture2D(tMap,vUv).rgb*1.25;gl_FragColor=vec4(mix(c,uFog,smoothstep(55.,230.,length(cameraPosition-vW))),1.);\n#include <colorspace_fragment>\n}' });
  const signs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, list.length); list.forEach((l, i) => { const big = l.model.startsWith('torre') ? 1 : l.model.startsWith('hotel') ? 2 : 0, w = big ? 9 : Math.min(l.hw * 2 - 2, 8.6); m.copy(at(l, big ? 0 : -0.4, big === 2 ? 4.8 : big ? 6.3 : 4, big === 2 ? 0.56 : big ? 0.94 : 0.37)); signs.setMatrixAt(i, m.scale(new THREE.Vector3(w, big ? 0.86 : 1.3, 1))); slot.set([l.sign % 3, Math.floor(l.sign / 3)], i * 2); });
  signs.geometry.setAttribute('aSlot', new THREE.InstancedBufferAttribute(slot, 2)); signs.frustumCulled = false; signs.userData.merged = true; scene.add(signs);
  return [body, glass, signs];
}
