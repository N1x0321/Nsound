// Conos, cajas, bolsas, sillas y cubos: si un coche los golpea, vuelan, ruedan y se quedan donde caen.
import { LOOSE_THINGS } from '../../datos/calle.js';
import { local } from '../objetos/index.js';
import { LOOSE_OBJ } from './mobiliario.js';

const HEAVY = { cubo: 0.6, silla: 0.9, cono: 1.1, caja: 1, bolsa: 0.8, cartel: 0.9 };
export function buildLoose(k) {
  const list = LOOSE_THINGS.map((q) => { const g = k.zone((h) => LOOSE_OBJ[q.kind](local(k, h, 0, 0, 0, 0))); g.position.set(q.x, 0, q.z); g.rotation.y = q.ry; g.userData.merged = true; g.traverse((m) => m.layers.set(1)); // en los charcos no hacen falta
    return { ...q, g, v: null, w: [0, 0, 0], home: q }; });
  return {
    reset() { for (const o of list) { o.v = null; o.g.position.set(o.home.x, 0, o.home.z); o.g.rotation.set(0, o.home.ry, 0); } },
    /** Golpe de un coche a lo que tenga delante. */
    kick(r, speed) {
      if (speed < 1.5) return;
      const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw), l = r.car.spec.length / 2 + 0.25, w = r.car.spec.width / 2 + 0.25;
      for (const o of list) { const dx = o.g.position.x - r.x, dz = o.g.position.z - r.z; if (Math.abs(dx) > 3.5 || Math.abs(dz) > 3.5 || o.g.position.y > 1.1) continue; if (Math.abs(dx * fx + dz * fz) > l || Math.abs(dx * fz - dz * fx) > w) continue; const q = HEAVY[o.kind], s = (Math.random() - 0.5) * 3; o.v = [r.v[0] * 1.15 * q + fz * s, 1.4 + speed * 0.2 * q, r.v[1] * 1.15 * q - fx * s]; o.w = [Math.random() * 12 - 6, Math.random() * 8 - 4, Math.random() * 12 - 6]; o.g.position.x += fx * 0.3; }
    },
    tick(dt, p) {
      for (const o of list) o.g.visible = !p.lv && Math.abs(o.g.position.x - p.x) < 34 && Math.abs(o.g.position.z - p.z) < 34;
      for (const o of list) { if (!o.v) continue; const p = o.g.position; o.v[1] -= 13 * dt; p.x += o.v[0] * dt; p.y += o.v[1] * dt; p.z += o.v[2] * dt; o.g.rotation.x += o.w[0] * dt; o.g.rotation.y += o.w[1] * dt; o.g.rotation.z += o.w[2] * dt; if (p.y <= 0.12) { p.y = 0.12; if (o.v[1] < 0) { o.v[1] *= -0.32; o.v[0] *= 0.62; o.v[2] *= 0.62; o.w = o.w.map((v) => v * 0.55); } if (Math.hypot(...o.v) < 0.5) { o.v = null; o.g.rotation.x = Math.round(o.g.rotation.x / (Math.PI / 2)) * (Math.PI / 2); o.g.rotation.z = 0; } } }
    },
  };
}
