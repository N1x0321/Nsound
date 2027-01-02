// Cielo de la mansión, luna, montañas y torres lejanas.
import * as THREE from 'three';
import { W, H } from '../datos/ciudad.js';
import { canvasOf, tex, flat } from './texturas.js';
import { images } from './imagenes.js';

export function buildSky(k) {
  const { scene, halo } = k;
  const skyTex = tex(images.get('cielo')); skyTex.wrapS = THREE.MirroredRepeatWrapping; skyTex.repeat.x = 8;
  const R = 330, sky = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 118, 64, 1, true), flat({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.set(W / 2, 50, H / 2); sky.renderOrder = -2; scene.add(sky);
  const pxs = canvasOf(1, 1), pg = pxs.getContext('2d'); pg.drawImage(images.get('cielo'), 200, 0, 800, 4, 0, 0, 1, 1); const top = new THREE.Color().setRGB(...[...pg.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255), THREE.SRGBColorSpace);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(Math.PI / 2), flat({ color: top, fog: false, depthWrite: false })); cap.position.set(W / 2, 108.6, H / 2); cap.renderOrder = -2; scene.add(cap);
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), flat({ map: tex(images.get('luna')), transparent: true, fog: false, depthWrite: false })); moon.position.set(W / 2 + 120, 86, H / 2 - 285); moon.lookAt(W / 2, 30, H / 2); scene.add(moon);
  const glow = halo(W / 2 + 119, 86, H / 2 - 284, 0x9aa8ff, 90, scene, 0.5); glow.material.fog = false; glow.userData.merged = true; const all = [sky, cap, moon, glow], base = all.map((o) => o.position.clone());
  return { all, follow(p) { all.forEach((o, i) => { o.position.x = base[i].x + p.x - W / 2; o.position.z = base[i].z + p.z - H / 2; }); } };
}
