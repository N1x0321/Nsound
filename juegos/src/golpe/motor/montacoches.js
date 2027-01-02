// El montacoches: une el almacén cerrado de la calle con el búnker. Se baja a pie o con el coche; mientras viaja, la ciudad se prepara.
import { byId } from '../datos/edificios.js';
import { LIFT } from '../datos/planos.js';
import { PLATFORM, under } from '../datos/refugio.js';
import { alive, enemy, say } from './gente.js';
import { world } from './escena.js';
import { G } from './estado.js';
import { sfx } from './sonido.js';
import { dist } from './util.js';
import { arrive } from './vida.js';
import { nudge } from './conducir.js';

const CLOSE = 1, TRAVEL = 2.7;
const local = (b, p) => [b.cx - p.x, p.z - b.cz]; // las dos puntas miran a la misma parte
const siteOf = (p) => (p.b === 'hq' || p.b === 'acceso' ? byId[p.b] : null);
const onPlatform = (p) => { const b = siteOf(p); if (!b || p.lv) return false; const [x, d] = local(b, p); return Math.abs(x) < PLATFORM.x && d > PLATFORM.d0 && d < PLATFORM.d1; };
/** Aviso al estar sobre la plataforma. */
export function hoistNear() {
  const p = G.p; if (G.hoist || !onPlatform(p)) return null; const down = !under(p), r = p.car;
  if (r && r.car.spec.length > 7) return { text: 'Este vehículo no cabe en el montacoches', blocked: true };
  if (r && r.kmh > 6) return null;
  return { text: down ? 'Bajar al búnker' : 'Subir a la calle', time: 0.35, run: () => { if (down && G.npcs.some((n) => enemy(n) && alive(n) && n.state === 'combat' && dist(n, p) < 70)) { say('Te siguen. Despístalos antes de bajar: nadie debe saber dónde está el búnker.', 4); return; } G.hoist = { t: 0, down }; if (r) r.v = [0, 0]; p.moving = false; sfx('puerta'); } };
}
/** Cambia de punta sin que se note: el mismo sitio de la plataforma, la misma dirección. */
function swap(down) {
  const p = G.p, a = byId[down ? 'acceso' : 'hq'], b = byId[down ? 'hq' : 'acceso'], dx = b.cx - a.cx, dz = b.cz - a.cz;
  p.x += dx; p.z += dz; p.b = b.id; if (p.car) { p.car.x += dx; p.car.z += dz; p.car.car.group.position.set(p.car.x, 0, p.car.z); }
  // si en la otra punta había un coche parado encima, se aparta
  for (const r of G.rides) if (r !== p.car && onPlatform({ ...r, b: b.id, lv: 0 })) { G.solids = G.solids.filter((s) => s.ride !== r); nudge(r, down ? 13.4 : -6.4, b); }
  G.fieldT = 0; G.path = null; G.zone = null; if (down) world.city.forget?.(); else arrive();
}
export function updateHoist(dt) {
  const w = world.bunker, p = G.p, h = G.hoist;
  for (const [id, c, d] of [['acceso', w.up, 0], ['hq', w.down, LIFT]]) {
    const b = byId[id], [x, q] = local(b, p), want = !h && p.b !== (id === 'hq' ? 'acceso' : 'hq') && Math.abs(x) < 9 && Math.abs(q - d) < 9.4 ? 1 : 0;
    if (c.open !== want) c.set(Math.max(0, Math.min(1, c.open + Math.sign(want - c.open) * (dt / 0.9))));
  }
  if (!h) return; h.t += dt; const k = h.t - CLOSE, on = k > 0 && k < TRAVEL; h.y = (h.y || 0) + (on ? dt * 3.4 * Math.sin(Math.min(1, k / 0.5, (TRAVEL - k) / 0.5) * 1.57) : 0) * (h.down ? 1 : -1);
  for (const c of [w.up, w.down]) { c.go(h.y); c.run(on); } if (on) { G.shake = Math.max(G.shake || 0, 0.09); if (!h.hum) { h.hum = true; sfx('motor'); } }
  if (k > TRAVEL / 2 && !h.done) { h.done = true; swap(h.down); }
  if (k > TRAVEL + 0.15) { G.hoist = null; sfx('puerta'); if (h.down) { if (!G.welcome) { G.welcome = true; say('Búnker Nsound, nivel −4. Aquí abajo nadie te encuentra.', 4); } } }
}
