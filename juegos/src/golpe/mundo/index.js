// Monta la ciudad entera y la mantiene viva.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadImages, imageCount } from './imagenes.js';
import { createKit } from './kit.js';
import { buildGround } from './suelo.js';
import { buildSky } from './cielo.js';
import { buildShops } from './locales.js';
import { buildFacades } from './fachadas.js';
import { buildFloors } from './plantas.js';
import { buildLoot } from './botin.js';
import { buildDevices } from './aparatos.js';
import { tickWindows } from './ventanas.js';
import { buildWarehouse } from './bodega.js';
import { buildMansion } from './mansion.js';
import { buildPets, buildScreens } from './refugio.js';
import { buildVault } from './banco.js';
import { buildFurniture } from './muebles.js';
import { createGarage } from './coches/index.js';
import { createProbes } from './coches/reflejos.js';
import { buildStreet } from './calle/index.js';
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

  const lamp = new THREE.SpotLight(0xf0f4ff, 0, 42, 0.5, 0.7, 1.2); scene.add(lamp, lamp.target);
  const k = createKit(scene, low), pool = createPool(scene), { ground, maps, gu } = buildGround(scene, low, pool), garage = createGarage(k, { low }), { carAt } = garage;
  const sky = buildSky(k), { walls, doors, inner } = buildShops(k);
  buildFacades(k); buildWarehouse(k); inner.mansion.push(...buildMansion(k)); buildFurniture(k, carAt); buildPets(k); buildScreens(k);
  const upper = buildFloors(k), loot = buildLoot(k), devices = buildDevices(k);
  const vault = buildVault(k), street = buildStreet(k), { rain, fall } = buildRain(scene, low);
  k.flush();
  const cull = createCulling(scene, ground, [...sky, rain, ...upper.map((u) => u.g)], low, garage), probes = low ? null : createProbes(scene, renderer, ground), lighting = createLighting(pool, k.lights, gu);
  let floor = '';
  return {
    walls, maps, vault, loot, devices, ground, carAt, garage, posts: street.posts, signals: street.signals, kick: street.kick, resetLoose: street.resetLoose, halo: k.halo, glowMap: k.glowMap,
    /** Luces cercanas, puertas, pantallas y lluvia. */
    tick(t, dt, p, yaw, cam, indoor, extra = [], power = null, locked = null) {
      cull(t, p); garage.tick(t, dt, p, probes, cam); probes?.tick(dt, p, (on) => { if (p.sprite) p.sprite.visible = !on; }); lighting(dt, p, extra, power); gu.uT.value = t; tickWindows(t);
      // arriba solo existe la planta en la que estás; lo que la taparía se esconde
      const here = `${p.b}${p.lv || 0}`;
      if (here !== floor) { floor = here; for (const u of upper) u.g.visible = p.lv > 0 && u.b === p.b && u.lv === p.lv; for (const [id, list] of Object.entries(inner)) for (const m of list) m.visible = !(p.lv > 0 && id === p.b); }
      for (const f of k.spin) f(t);
      street.tick(t, dt, p);
      // los faros del coche que llevas alumbran de verdad el asfalto, las paredes y a la gente
      const r = p.car, on = r?.on === 2; gu.uBeam.value += ((on ? 1 : 0) - gu.uBeam.value) * Math.min(1, dt * 8);
      if (r) { const sx = Math.sin(r.yaw), sz = Math.cos(r.yaw), l = r.car.spec.length / 2; gu.uCar.value.set(r.x + sx * l, 0, r.z + sz * l); gu.uDir.value.set(sx, sz); lamp.position.set(r.x + sx * l, 0.9, r.z + sz * l); lamp.target.position.set(r.x + sx * (l + 12), 0.3, r.z + sz * (l + 12)); }
      lamp.intensity = on ? 120 : 0;
      for (const d of doors) { const open = !p.lv && Math.hypot(d.x - p.x, d.z - p.z) < 3.2 && !(d.b && locked?.(d.b)); d.k = Math.max(0, Math.min(1, (d.k || 0) + (open ? dt : -dt) * 3)); d.p.position.x = d.x0 + d.s * d.k * 0.95; }
      rain.visible = !indoor;
      if (!indoor) fall(t, cam);
    },
  };
}
