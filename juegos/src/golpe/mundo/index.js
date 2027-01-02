// Monta la ciudad entera y la mantiene viva.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadImages, imageCount } from './imagenes.js';
import { createKit } from './kit.js';
import { buildGround } from './suelo.js';
import { buildSky } from './cielo.js';
import { buildShops } from './locales.js';
import { buildWarehouse } from './bodega.js';
import { buildMansion } from './mansion.js';
import { buildPets, buildScreens } from './refugio.js';
import { buildVault } from './banco.js';
import { buildFurniture } from './muebles.js';
import { carMaker } from './coches.js';
import { buildStreet } from './calle.js';
import { buildRain } from './lluvia.js';
import { createCulling } from './lejania.js';
import { createPool, createLighting } from './luces.js';

export async function buildWorld(scene, renderer, { low, onProgress }) {
  let done = 0;
  await loadImages(() => onProgress?.(++done / imageCount));
  scene.background = new THREE.Color(0x1f1a3c); scene.fog = new THREE.Fog(0x1f1a3c, 55, 230);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight(0xb9b0ff, 0x3a2b4a, 1.15));
  const moonLight = new THREE.DirectionalLight(0xaab6ff, 0.55); moonLight.position.set(60, 80, 90); scene.add(moonLight);

  const k = createKit(scene, low), pool = createPool(scene), { ground, maps, gu } = buildGround(scene, low, pool), carAt = carMaker(k);
  const sky = buildSky(k), { walls, doors } = buildShops(k);
  buildWarehouse(k); buildMansion(k); buildFurniture(k, carAt); buildPets(k); buildScreens(k);
  const vault = buildVault(k), plants = buildStreet(k), { rain, fall } = buildRain(scene, low);
  k.flush();
  const cull = createCulling(scene, ground, [...sky, rain], low), lighting = createLighting(pool, k.lights, gu);
  return {
    walls, maps, vault, ground, carAt, halo: k.halo, glowMap: k.glowMap,
    /** Luces cercanas, puertas, pantallas y lluvia. */
    tick(t, dt, p, yaw, cam, indoor, extra = []) {
      cull(t, p); lighting(dt, p, extra); gu.uT.value = t;
      for (const f of k.spin) f(t);
      for (const m of plants) m.rotation.y = yaw;
      for (const d of doors) { const open = Math.hypot(d.x - p.x, d.z - p.z) < 3.2; d.k = Math.max(0, Math.min(1, (d.k || 0) + (open ? dt : -dt) * 3)); d.p.position.x = d.x0 + d.s * d.k * 0.95; }
      rain.visible = !indoor;
      if (!indoor) fall(t, cam);
    },
  };
}
