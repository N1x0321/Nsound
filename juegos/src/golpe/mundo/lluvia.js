// Lluvia alrededor de la cámara.
import * as THREE from 'three';

export function buildRain(scene, low) {
  const drops = low ? 500 : 1400, rp = new Float32Array(drops * 6), seeds = Array.from({ length: drops }, () => [Math.random() * 44 - 22, Math.random() * 16, Math.random() * 44 - 22, 15 + Math.random() * 8]);
  const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rp, 3)), new THREE.LineBasicMaterial({ color: 0xb8c4ff, transparent: true, opacity: 0.22, depthWrite: false })); rain.frustumCulled = false; rain.layers.set(1); scene.add(rain);
  return { rain, fall(t, cam) { const a = rain.geometry.attributes.position; seeds.forEach((s, i) => { const y = ((s[1] - t * s[3]) % 16 + 16) % 16, x = cam.x + s[0], z = cam.z + s[2]; rp.set([x, y, z, x + 0.05, y + 0.5, z], i * 6); }); a.needsUpdate = true; } };
}
