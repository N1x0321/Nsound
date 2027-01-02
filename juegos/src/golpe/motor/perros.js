// Los perros: a salvo en el HQ.
import { rectOf, byId } from '../datos/edificios.js';
import { inside } from './reglas.js';
import { sfx } from './sonido.js';
import { rnd, clamp, dist } from './util.js';
import { G } from './estado.js';
import { walkTo } from './gente.js';

const HOME = rectOf(byId.hq, -byId.hq.in, byId.hq.in, 0.8, byId.hq.part);
/** Se quedan en el HQ: duermen, comen, juegan y reciben al chico cuando vuelve. Nada les hace daño. */
export function updateDog(d, dt) {
  const p = G.p, visit = inside(HOME, p.x, p.z) && dist(d, p) < 11 && !p.lv;
  d.moving = false; d.t -= dt;
  if (visit && !d.seen && d.plan !== 'saluda') { d.plan = 'saluda'; d.t = 7; sfx('ladrido'); }
  d.seen = visit;
  if (d.t < 0) { d.plan = ['duerme', 'duerme', 'echado', 'sentado', 'come', 'juega'][(Math.random() * 6) | 0]; d.t = rnd(6, 14); }
  const k = d.kind === 'beagle' ? -1 : 1;
  let goal = d.bed, pose = { duerme: 2, echado: 12, sentado: 0, come: 10, juega: 13, saluda: 11 }[d.plan];
  if (d.plan === 'come') goal = { x: d.bowl.x - k * 0.55, z: d.bowl.z };
  if (d.plan === 'juega') goal = { x: byId.hq.cx + k * 1.3, z: d.bed.z - 2.6 };
  if (d.plan === 'saluda' && visit) { const a = Math.atan2(byId.hq.cz + 12 - p.z, byId.hq.cx + k * 1.2 - p.x); goal = { x: p.x + Math.cos(a) * 1.2 + k * 0.45, z: p.z + Math.sin(a) * 1.2 }; }
  goal = { x: clamp(goal.x, HOME.x + 0.6, HOME.x + HOME.w - 0.6), z: clamp(goal.z, HOME.z + 0.6, HOME.z + HOME.d - 0.6) };
  if (dist(d, goal) > 0.4) walkTo(d, goal, d.plan === 'saluda' ? 3.6 : 1.5, dt, true);
  else { const to = d.plan === 'saluda' ? p : d.plan === 'come' ? d.bowl : { x: byId.hq.cx, z: byId.hq.cz }, l = dist(d, to) || 1; d.dx = (to.x - d.x) / l; d.dz = (to.z - d.z) / l; }
  d.pose = d.plan === 'saluda' && !visit ? 0 : pose;
}
