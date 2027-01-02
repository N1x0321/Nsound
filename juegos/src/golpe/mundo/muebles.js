// Muebles, vitrinas, contenedores, fuente… y los coches aparcados.
import * as THREE from 'three';
import { PROPS } from '../datos/muebles.js';

export function buildFurniture(k, car) {
  const { scene, light, halo, lam, plain, glow, put, mtx, box, cyl, piece, spin } = k;
  const metal = plain(0x2a2d38, 0.35, 0.8);
  for (const p of PROPS) {
    const x = p.x + p.w / 2, z = p.z + p.d / 2;
    if (p.hidden) continue;
    if (p.kind === 'car') { const g = car(p.model, p.color, x, z, p.yaw, scene, { dry: !!p.in, plate: p.escape ? 'NSD' : undefined, glow: p.escape ? 0x1fae62 : 0 }); g.userData.car.place = p.in || ''; g.userData.car.prop = p; p.car = g.userData.car; }
    else if (p.kind === 'container') { const c = [0xe04a3a, 0x3f86d0, 0x3fae72, 0xf0a030][p.tone]; box(p.w, 2.7, p.d, lam('cont' + p.tone, { map: 'contenedor', color: c }), mtx(x, 1.35, z), 2); box(p.w + 0.05, 0.12, p.d + 0.05, metal, mtx(x, 2.66, z)); box(p.w + 0.05, 0.12, p.d + 0.05, metal, mtx(x, 0.08, z)); if (p.tone % 2 === 0) box(p.w, 2.6, p.d, lam('cont' + ((p.tone + 1) % 4), { map: 'contenedor', color: [0xd06a2a, 0x3a7fc0, 0xd06a2a, 0x3a7fc0][p.tone] }), mtx(x + 0.5, 4.05, z), 2); }
    else if (p.kind === 'crate') { box(p.w, p.h, p.d, lam('caja', { map: 'madera', color: 0xc9a878 }), mtx(x, p.h / 2, z), 1.4); for (const s of [-1, 1]) box(p.w + 0.04, 0.1, p.d + 0.04, plain(0x3a2a1c), mtx(x, p.h / 2 + s * (p.h / 2 - 0.08), z)); }
    else if (p.kind === 'fountain') { cyl(3, 3.1, 0.6, lam('piedra'), mtx(x, 0.3, z), 32); cyl(2.75, 2.75, 0.05, glow(0x1fa8d0, 0.9), mtx(x, 0.62, z), 32); cyl(0.3, 0.5, 1.8, lam('piedra'), mtx(x, 1.2, z)); cyl(1.1, 0.5, 0.25, lam('piedra'), mtx(x, 2.1, z), 24); cyl(1, 1, 0.04, glow(0x5fe3ff, 1.1), mtx(x, 2.24, z), 24); light(x, 2.6, z, 0x4fd6ff, 34); halo(x, 2, z, 0x3fc8ff, 7, scene, 0.25); }
    else if (p.kind === 'logo') { for (const r of [0, Math.PI]) { const m = piece('logo-oro'); m.position.set(x, 0, z + (r ? -0.14 : 0.14)); m.rotation.y = r; scene.add(m); } put(new THREE.CylinderGeometry(1.5, 1.5, 0.22, 48).rotateX(Math.PI / 2), plain(0xb9822e, 0.3, 0.9), mtx(x, 2.02, z)); light(x, 1.4, z - 2, 0xffc04a, 20); light(x, 1.4, z + 2, 0xffc04a, 20); }
    else if (p.kind === 'fire') { cyl(0.9, 1, 0.6, lam('piedra'), mtx(x, 0.3, z), 20); const f = halo(x, 1.3, z, 0xff7a1a, 3.4, scene, 0.9), f2 = halo(x, 1, z, 0xffd27a, 1.7, scene, 1); spin.push((t) => { f.scale.y = 3.4 + Math.sin(t * 11) * 0.5 + Math.sin(t * 7.3) * 0.4; f2.scale.y = 1.8 + Math.sin(t * 13) * 0.3; }); light(x, 1.6, z, 0xff8a2a, 40); }
  }
}
