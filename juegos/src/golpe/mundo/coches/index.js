// El garaje: monta coches, cambia entre versión ligera y completa, mueve ruedas, luces y suspensión.
import * as THREE from 'three';
import M2 from '../../arte/coches/m2.webp';
import PURO from '../../arte/coches/puro.webp';
import PATRULLA from '../../arte/coches/patrulla.webp';
import HUIDA from '../../arte/coches/huida.webp';
import FERRARI from '../../arte/coches/ferrari.webp';
import ROLLS from '../../arte/coches/rolls.webp';
import { canvasOf, tex } from '../texturas.js';
import { CAR, loadNear } from './modelos.js';
import { paintMaterial, bodyMaterial, glassMaterial, clock, streetMaterial } from './pintura.js';
import { rider } from './calle.js';
import { fit } from '../../motor/equipo.js';

const URL = { m2: M2, puro: PURO, patrulla: PATRULLA, huida: HUIDA, ferrari: FERRARI, rolls: ROLLS };
/** Pintura con la que sale cada uno de fábrica. */
export const STOCK = { m2: 0x0b0c0f, puro: 0xa30a12, patrulla: 0xffffff, huida: 0x0a0b0e, ferrari: 0xa8060f, rolls: 0x07080c };
const LOOK = { m2: { metal: 0.45, rough: 0.36 }, puro: { metal: 0.3, rough: 0.3 }, patrulla: { metal: 0.22, rough: 0.3, tones: true }, huida: { metal: 0.45, rough: 0.27 }, ferrari: { metal: 0.25, rough: 0.28 }, rolls: { metal: 0.3, rough: 0.24 } };
const rand = (a, b) => a + Math.random() * (b - a);

/** Sombra de contacto: oscura bajo el chasis, casi negra bajo cada goma. */
function shadowTexture() {
  const c = canvasOf(256, 512), g = c.getContext('2d');
  g.filter = 'blur(22px)'; g.fillStyle = 'rgba(0,0,0,.9)'; g.beginPath(); g.roundRect(52, 46, 152, 420, 46); g.fill(); g.fillRect(64, 60, 128, 392);
  g.filter = 'blur(7px)'; g.fillStyle = '#000'; for (const x of [54, 172]) for (const y of [92, 372]) g.fillRect(x, y, 30, 52);
  return tex(c);
}
/** Matrícula amarilla, como las de Medellín. */
function plateTexture(text) {
  const c = canvasOf(192, 96), g = c.getContext('2d');
  g.fillStyle = '#e9b91c'; g.beginPath(); g.roundRect(2, 2, 188, 92, 10); g.fill(); g.strokeStyle = '#14130f'; g.lineWidth = 4; g.beginPath(); g.roundRect(7, 7, 178, 82, 7); g.stroke();
  g.fillStyle = '#14130f'; g.textAlign = 'center'; g.font = '700 46px "Chakra Petch", sans-serif'; g.fillText(text, 96, 62); g.font = '600 13px "Chakra Petch", sans-serif'; g.fillText('MEDELLÍN', 96, 82);
  return tex(c);
}
const letters = () => Array.from({ length: 3 }, () => 'ABCDEFGHJKLMNRSTUVXZ'[(Math.random() * 20) | 0]).join('');
export function createGarage(k, { low }) {
  const { scene } = k, loader = new THREE.TextureLoader(), shared = {}, fleet = new Set(), ray = new THREE.Raycaster();
  /** En móviles, los atlas a la mitad. */
  const shrink = (t) => { if (fit.atlas >= 1) return; const i = t.image, c = canvasOf(Math.round(i.width * fit.atlas), Math.round(i.height * fit.atlas)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; };
  const atlas = (m) => (shared[m] ||= (() => { const t = loader.load(URL[m] || CAR[m].map, shrink); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; })());
  const atlasRelief = (m) => (shared[`${m}R`] ||= (() => { const t = loader.load(CAR[m].relief, shrink); t.flipY = false; t.anisotropy = 4; return t; })());
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.96, polygonOffset: true, polygonOffsetFactor: -2 });
  const flare = k.halo, beamTex = (() => { const c = canvasOf(256, 256), g = c.getContext('2d'), l = g.createRadialGradient(128, 205, 4, 128, 120, 122); l.addColorStop(0, 'rgba(225,235,255,.9)'); l.addColorStop(0.5, 'rgba(200,215,255,.26)'); l.addColorStop(1, 'rgba(180,200,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 256, 0, 200); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); g.fillStyle = m; g.fillRect(0, 0, 256, 256); return tex(c); })();
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -3 });
  const plates = {};
  /** Altura y fondo donde la chapa deja sitio a la matrícula. */
  function plateSpot(model, dir) {
    const key = model + dir;
    if (plates[key]) return plates[key];
    const c = CAR[model], g = c.near || c.far, list = [g.paint, g.solid].filter((q) => q?.isBufferGeometry).map((q) => new THREE.Mesh(q, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    let best = null;
    for (const y of dir < 0 ? [0.72, 0.64, 0.56, 0.48, 0.4] : [0.46, 0.4, 0.34, 0.3]) {
      const zs = [[-0.16, 0.05], [0.16, 0.05], [0, 0], [-0.16, -0.05], [0.16, -0.05]].map(([x, h]) => { ray.set(new THREE.Vector3(x, y + h, dir * 4), new THREE.Vector3(0, 0, -dir)); const hit = ray.intersectObjects(list, false)[0]; return hit ? hit.point.z * dir : 0; });
      const flat = Math.max(...zs) - Math.min(...zs); if (!best || flat < best.flat - 0.006) best = { y, z: dir * (Math.max(...zs) + 0.012), flat };
    }
    return (plates[key] = best);
  }

  function carAt(model, color, x, z, yaw, parent = scene, o = {}) {
    const c = CAR[model], g = new THREE.Group(), body = new THREE.Group(), wet = { value: o.dry ? 0 : 1 };
    const street = c.street, paint = street ? null : paintMaterial({ color: color ?? STOCK[model], ...LOOK[model] }), relief = street && atlasRelief(model), solid = street ? streetMaterial(atlas(model), c.paint, relief) : bodyMaterial(atlas(model)), glass = street ? null : glassMaterial(), plain = street ? streetMaterial(null, c.paint) : null, wheelMat = street ? streetMaterial(atlas(model), null, relief) : solid, mats = [paint, solid, glass, plain, street && wheelMat].filter(Boolean);
    for (const m of mats) m.userData.u.uWet = wet;
    const light = solid.userData.u, far = new THREE.Group(); if (street) for (const q of ['uFront', 'uRear', 'uSiren', 'uPaint', 'uMix']) plain.userData.u[q] = light[q];
    if (street) { far.add(new THREE.Mesh(c.far.solid, plain)); if (color !== undefined && c.paint) { light.uPaint.value.set(color); light.uMix.value = 1; } } else { far.add(new THREE.Mesh(c.far.paint, paint), new THREE.Mesh(c.far.solid, solid), new THREE.Mesh(c.far.glass, glass)); far.children[2].renderOrder = 2; } body.add(far); g.add(body);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(c.width * 1.62, c.length * 1.2).rotateX(-Math.PI / 2), shadowMat); sh.position.y = 0.022; if (!o.lift) g.add(sh);
    const [fa, fb] = c.lamps, lampsAt = (l, color, size) => [-1, 1].map((s) => flare(s * l.x, l.y, l.z, color, size, g, 0)), fl = lampsAt(fa, 0xe6eeff, 0.75), rl = lampsAt(fb, 0xff1a22, 0.6);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(6, 10).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.03, c.length / 2 + 4.3), beamMat); beam.visible = false; g.add(beam);
    if (o.glow) { const u = new THREE.Mesh(new THREE.PlaneGeometry(c.width * 2.1, c.length * 1.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: k.glowMap, color: o.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 })); u.position.y = 0.026; u.renderOrder = -1; g.add(u); }
    g.position.set(x, o.lift || 0, z); g.rotation.y = yaw; parent.add(g);
    const seat = { m2: [1.06, -0.12], puro: [1.27, 0.12], patrulla: [1.05, -0.18], huida: [1.24, 0.12], ferrari: [0.99, -0.12], rolls: [1.25, 0.3] }[model];
    const text = `${o.plate || letters()} ${String((Math.random() * 1000) | 0).padStart(3, '0')}`;
    const car = {
      paintHex: color,
      group: g, body, model, spec: c, wheels: null, near: null, far, paint, on: 0, brake: false, shine: [0, 0], dist: 99, spin: 0, lean: 0, dive: 0, flares: [fl, rl], isNear: false,
      /** Luces: 0 apagado, 1 posición, 2 cruce. */
      lights(on, brake = false) { if (on === this.on && brake === this.brake) return; if (!on && !brake) for (const s of [...fl, ...rl]) s.visible = false; this.on = on; this.brake = brake; light.uFront.value = [0, 0.9, 2.6][on]; light.uRear.value = brake ? 2.6 : on ? 0.75 : 0; this.shine = [[0, 0.3, 0.85][on], brake ? 0.9 : on ? 0.4 : 0]; beam.visible = on > 1; },
      /** Sirenas: brillo de la roja y de la azul. */
      sirens(r, b) { light.uSiren.value.set(r, b); },
      /** El destello solo se ve de frente a la luz. */
      face(cam) { const a = g.rotation.y, d = ((cam.x - g.position.x) * Math.sin(a) + (cam.z - g.position.z) * Math.cos(a)) / (Math.hypot(cam.x - g.position.x, cam.z - g.position.z) || 1); const set = (l, o) => { for (const s of l) { s.material.opacity = o; s.visible = o > 0.02; } }; set(fl, this.shine[0] * Math.max(0, d * 1.3 - 0.15)); set(rl, this.shine[1] * Math.max(0, -d * 1.3 - 0.1)); },
      color(v) { if (!street) paint.color.set(v); else if (c.paint) { light.uPaint.value.set(v); light.uMix.value = 1; } },
      paintable: !street || !!c.paint,
      env(t) { for (const m of mats) if (t && m.envMap !== t) { const first = !m.envMap; m.envMap = t; if (first) m.needsUpdate = true; } },
      detail(on) {
        if (on && !this.near && c.near) {
          const q = (this.near = new THREE.Group()); q.add(new THREE.Mesh(c.near.solid, solid)); if (!street) { q.add(new THREE.Mesh(c.near.paint, paint), new THREE.Mesh(c.near.glass, glass)); q.children[2].renderOrder = 2; }
          this.wheels = c.wheels.map((w) => { const hub = new THREE.Group(), m = new THREE.Mesh(w.front ? c.near.wheelf : c.near.wheelb, wheelMat), turn = new THREE.Group(); hub.position.set(w.x, w.y, w.z); if (w.side < 0) turn.rotation.y = Math.PI; turn.add(m); hub.add(turn); g.add(hub); return { ...w, hub, m }; });
          if (!c.bike) for (const d of [-1, 1]) { const s = plateSpot(model, d), m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.17), (this.plate ||= new THREE.MeshStandardMaterial({ map: plateTexture(text), roughness: 0.5 }))); m.position.set(0, s.y, s.z); if (d < 0) m.rotation.y = Math.PI; q.add(m); }
          body.add(q);
        }
        const yes = !!(on && this.near); this.isNear = yes;
        if (this.near) { this.near.visible = yes; for (const w of this.wheels) w.hub.visible = yes; }
        far.visible = !yes;
      },
      /** Alguien al volante: se ve a través de los cristales. */
      driver(on, look = {}) {
        if (street && !c.bike) return;
        if (on && !this.man && c.bike) { this.man = rider(model, look.coat ?? [0x2a2d38, 0x6a1c24, 0x1f3f5a, 0x3a3a2a][(Math.random() * 4) | 0]); body.add(this.man); }
        if (on && !this.man) {
          const q = (this.man = new THREE.Group()), part = (geo, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); m.position.set(x, y, z); m.rotation.x = rx; q.add(m); }, coat = look.coat ?? [0x23252e, 0x3a2f2a, 0x2a3a4a, 0x4a2a30][(Math.random() * 4) | 0];
          part(new THREE.SphereGeometry(0.098, 14, 12).scale(0.9, 1.12, 1), look.skin ?? 0xb98562, 0, 0, 0); part(new THREE.SphereGeometry(0.106, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.95, 1.1, 1.04), look.hair ?? 0x17120f, 0, 0.012, -0.012); if (look.cap) part(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 14, 1, false, -Math.PI / 2, Math.PI), look.hair ?? 0x0c0c10, 0, 0.035, 0.085, 0.1);
          part(new THREE.CapsuleGeometry(0.13, 0.2, 4, 12).rotateZ(Math.PI / 2).scale(1, 1, 0.8), coat, 0, -0.2, -0.03); part(new THREE.BoxGeometry(0.36, 0.4, 0.2), coat, 0, -0.4, -0.05); for (const s of [-1, 1]) part(new THREE.CapsuleGeometry(0.042, 0.34, 3, 8), coat, s * 0.17, -0.3, 0.17, 1.15);
          q.position.set(0.36, seat[0], seat[1]); body.add(q);
        }
        if (this.man) this.man.visible = on;
      },
      /** Rodar: velocidad, giro del volante e inclinación de la carrocería. */
      roll(dt, speed, steer = 0, side = 0, push = 0) {
        this.spin += (speed * dt) / (c.bike ? c.wheels[0].r : 0.36); const tilt = c.bike ? Math.max(-0.5, Math.min(0.5, -steer * Math.min(1, Math.abs(speed) / 7) * 1.1)) : Math.max(-0.05, Math.min(0.05, side * 0.005)); this.lean += (tilt - this.lean) * Math.min(1, dt * 7); this.dive += (Math.max(-0.035, Math.min(0.028, -push * 0.0024)) - this.dive) * Math.min(1, dt * 7);
        body.rotation.z = this.lean; body.rotation.x = this.dive; body.position.y = Math.abs(speed) > 1 ? Math.sin(this.spin * 2.3) * 0.0022 : 0;
        if (this.isNear) for (const w of this.wheels) { w.hub.rotation.y = w.front ? steer : 0; w.m.rotation.x = this.spin * w.side; }
      },
    };
    g.userData.car = car; fleet.add(car);
    return g;
  }

  const MAX = fit.cars, recent = [];
  /** Suelta el modelo completo que lleva más tiempo sin usarse. */
  const unload = (name) => { const c = CAR[name]; if (!c?.near) return; for (const q of fleet) if (q.model === name && q.near) { q.detail(false); q.near.removeFromParent(); for (const w of q.wheels) w.hub.removeFromParent(); q.near = q.wheels = null; } for (const g of Object.values(c.near)) g.dispose(); c.near = null; c.asking = false; if (c.street) for (const key of [name, `${name}R`]) { shared[key]?.dispose(); } };
  const use = (name) => { const i = recent.indexOf(name); if (i >= 0) recent.splice(i, 1); recent.unshift(name); while (recent.length > Math.max(1, fit.models)) unload(recent.pop()); };
  let scan = 0;
  return {
    carAt, fleet,
    /** Reparte detalle: completos solo los más cercanos. */
    tick(t, dt, p, probes, cam) {
      clock.value = t;
      for (const c of fleet) if (c.on && c.group.visible) c.face(cam);
      if ((scan -= dt) > 0) return;
      scan = 0.15;
      const list = [];
      for (const c of fleet) {
        const g = c.group; if (!g.parent) { fleet.delete(c); continue; }
        g.getWorldPosition(ray.ray.origin); const q = ray.ray.origin; c.dist = Math.hypot(q.x - p.x, q.z - p.z); g.visible = c.dist < 100 && !p.lv && !c.hidden;
        if (g.visible) list.push(c);
      }
      list.sort((a, b) => a.dist - b.dist).forEach((c, i) => { const want = i < MAX && c.dist < 24; if (want) { if (recent[0] !== c.model) use(c.model); if (!c.spec.near) loadNear(c.model); } c.detail(want); if (probes && c.dist < 60) c.env(probes.at(c.group.position, c.place)); });
    },
    /** En los reflejos del suelo basta la versión ligera. */
    mirror(on) { for (const c of fleet) { if (!c.group.visible && !c.skip) continue; if (c.dist > 32) { c.skip = on; c.group.visible = !on; continue; } if (c.isNear) { c.near.visible = !on; for (const w of c.wheels) w.hub.visible = !on; c.far.visible = on; } } },
    warm: (models) => (MAX ? Promise.all(models.map(loadNear)) : Promise.resolve()),
  };
}
export { CAR, rand };
