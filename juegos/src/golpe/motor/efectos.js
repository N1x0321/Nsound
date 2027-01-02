// Huellas de goma, humo y salpicaduras. Todo sale de dos reservas fijas, sin crear nada en marcha.
import * as THREE from 'three';
import { scene, world } from './escena.js';

const MARKS = 260, PUFFS = 46, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
let marks = null, next = 0, puffs = [], turn = 0;
function ready() {
  if (marks) return;
  marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.62).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x08070b, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS);
  marks.frustumCulled = false; m4.makeScale(0, 0, 0); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, m4); scene.add(marks);
  puffs = Array.from({ length: PUFFS }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glowMap, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.layers.set(1); scene.add(s); return { s, t: 0, life: 1, size: 1, alpha: 0 }; });
}
export function mark(x, z, yaw) { ready(); m4.compose(at.set(x, 0.028, z), q.setFromAxisAngle(up, yaw), one); marks.setMatrixAt(next, m4); marks.instanceMatrix.needsUpdate = true; next = (next + 1) % MARKS; }
export function puff(x, y, z, size, color, alpha) { ready(); const p = puffs[turn]; turn = (turn + 1) % PUFFS; p.t = 0; p.life = 0.5 + Math.random() * 0.5; p.size = size; p.alpha = alpha; p.s.visible = true; p.s.material.color.setHex(color); p.s.position.set(x + Math.random() * 0.2 - 0.1, y, z + Math.random() * 0.2 - 0.1); }
export function updateEffects(dt) { for (const p of puffs) { if (!p.s.visible) continue; p.t += dt; const k = p.t / p.life; if (k >= 1) { p.s.visible = false; continue; } p.s.position.y += dt * 0.7; p.s.scale.setScalar(p.size * (0.7 + k * 2.2)); p.s.material.opacity = p.alpha * (1 - k); } }
