// Cielo de la mansión, luna, montañas y torres lejanas.
import * as THREE from 'three';
import { W, H } from '../datos/ciudad.js';
import { canvasOf, tex, flat, noiseSeed, TILE } from './texturas.js';
import { images } from './imagenes.js';

export function buildSky(k) {
  const { scene, halo, lam, mtx, box } = k;
  const skyTex = tex(images.get('cielo')); skyTex.wrapS = THREE.MirroredRepeatWrapping; skyTex.repeat.x = 8;
  const R = 330, sky = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 118, 64, 1, true), flat({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.set(W / 2, 50, H / 2); sky.renderOrder = -2; scene.add(sky);
  const pxs = canvasOf(1, 1), pg = pxs.getContext('2d'); pg.drawImage(images.get('cielo'), 200, 0, 800, 4, 0, 0, 1, 1); const top = new THREE.Color().setRGB(...[...pg.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255), THREE.SRGBColorSpace);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(Math.PI / 2), flat({ color: top, fog: false, depthWrite: false })); cap.position.set(W / 2, 108.6, H / 2); cap.renderOrder = -2; scene.add(cap);
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), flat({ map: tex(images.get('luna')), transparent: true, fog: false })); moon.position.set(W / 2 + 120, 86, H / 2 - 285); moon.lookAt(W / 2, 30, H / 2); scene.add(moon); halo(W / 2 + 119, 86, H / 2 - 284, 0x9aa8ff, 90, scene, 0.5).material.fog = false;
  const towers = lam('torres'); towers.emissive = new THREE.Color(0xffffff); towers.emissiveMap = towers.map; towers.emissiveIntensity = 0.5;
  for (let i = 0; i < 84; i++) { const a = (i / 84) * Math.PI * 2, far = 1 + (i % 3) * 0.16, x = W / 2 + Math.cos(a) * 150 * far, z = H / 2 + Math.sin(a) * 124 * far, h = 16 + noiseSeed() * 26 + (i % 3) * 10; if ((x > -9 && x < W + 9 && z > -9 && z < H + 9) || z < 8) continue; box(9 + noiseSeed() * 9, h, 9 + noiseSeed() * 9, towers, mtx(x, h / 2, z, noiseSeed() * 0.4), TILE.torres); if (i % 4 === 0) halo(x, h + 1, z, 0xff2b3a, 3); }
  return [sky, cap, moon];
}
