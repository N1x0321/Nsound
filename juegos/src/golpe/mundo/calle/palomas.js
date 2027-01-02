// Palomas que picotean y salen volando si te acercas o pasas en coche.
import * as THREE from 'three';

const FLOCKS = [[27, 121], [24.5, 131], [97, 36], [76, 52.6], [148, 94.6], [20, 52.4]];
export function buildBirds(k) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const tone = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const bodyGeo = (() => { const q = [tone(new THREE.SphereGeometry(0.085, 9, 7).scale(0.8, 0.85, 1.5).translate(0, 0.14, 0), 0x6b7080), tone(new THREE.SphereGeometry(0.046, 8, 6).translate(0, 0.25, 0.12), 0x3d5a5a), tone(new THREE.ConeGeometry(0.014, 0.05, 5).rotateX(Math.PI / 2).translate(0, 0.245, 0.175), 0xc8a080), tone(new THREE.BoxGeometry(0.07, 0.012, 0.14).translate(0, 0.13, -0.17), 0x3f4350)].map((g) => (g.index ? g.toNonIndexed() : g)); const n = q.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of q) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, 3)); } return out; })();
  const wingGeo = tone(new THREE.PlaneGeometry(0.2, 0.13).rotateX(-Math.PI / 2).translate(0.1, 0, 0), 0x585d6c);
  const N = FLOCKS.length * 7, parts = [bodyGeo, wingGeo, wingGeo].map((g) => { const m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; m.userData.merged = true; k.scene.add(m); return m; });
  const birds = FLOCKS.flatMap(([x, z]) => Array.from({ length: 7 }, () => ({ hx: x + Math.random() * 3.4 - 1.7, hz: z + Math.random() * 3 - 1.5, x, z, y: 0, a: Math.random() * 6.28, fly: 0, seed: Math.random() * 9 }))); for (const b of birds) { b.x = b.hx; b.z = b.hz; }
  const o = new THREE.Object3D(), w = new THREE.Object3D(); o.rotation.order = 'YXZ'; o.add(w);
  return (t, dt, p) => {
    const reach = p.car ? 8 : 3.4, show = !p.lv;
    for (const m of parts) m.visible = show;
    if (!show) return;
    birds.forEach((b, i) => {
      const near = Math.hypot(b.x - p.x, b.z - p.z) < reach && p.moving;
      if (!b.fly && near) { b.fly = 0.01; b.a = Math.atan2(b.x - p.x, b.z - p.z) + Math.random() - 0.5; }
      if (b.fly) { b.fly += dt; if (b.fly < 5) { const v = 3.5 + b.seed * 0.3; b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt; b.y += (3.4 - b.fly * 0.25) * dt; b.a += Math.sin(t + b.seed) * dt * 0.5; } else if (b.fly > 26 && Math.hypot(b.hx - p.x, b.hz - p.z) > 14) { b.fly = 0; b.y = 0; b.x = b.hx; b.z = b.hz; } } else if (Math.sin(t * 0.7 + b.seed * 3) > 0.6) { b.x += Math.sin(b.a) * dt * 0.25; b.z += Math.cos(b.a) * dt * 0.25; b.a += Math.sin(t * 2 + b.seed) * dt; }
      const flap = b.fly ? Math.sin(t * 26 + b.seed) * 0.9 : 1.35; o.position.set(b.x, b.fly > 5 ? -9 : b.y, b.z); o.rotation.set(b.fly ? -0.25 : Math.max(0, Math.sin(t * 5 + b.seed * 7)) ** 6 * 0.55, b.a, 0); o.updateMatrix(); parts[0].setMatrixAt(i, o.matrix);
      for (const s of [0, 1]) { w.position.set(s ? -0.05 : 0.05, 0.18, 0); w.rotation.set(0, s ? Math.PI : 0, b.fly ? flap : -flap); w.updateMatrix(); parts[1 + s].setMatrixAt(i, w.matrix.premultiply(o.matrix)); }
    });
    for (const m of parts) m.instanceMatrix.needsUpdate = true;
  };
}
