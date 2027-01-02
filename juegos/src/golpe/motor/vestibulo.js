// El inicio: el búnker de verdad, con el chico y los perros dentro. La cámara viaja de sala en sala según lo que se mira.
import { byId } from '../datos/edificios.js';
import { RIDES } from '../datos/tienda.js';
import { camera, world } from './escena.js';
import { G, stage } from './estado.js';
import { newGame } from './partida.js';
import { updateDog } from './perros.js';

const b = byId.hq, A = (x, y, d) => [b.cx - x, y, b.cz + d], STAND = [16.33, 6.2];
/** Cada vista: dónde está la cámara, a qué mira y dónde espera el chico. */
const VIEWS = {
  inicio: { pos: A(1.5, 1.45, 21.1), look: A(0.1, 1.08, 26), me: A(0.1, 0, 25.4), shift: [-0.15, 0] },
  contratos: { pos: A(-13.1, 2.35, 8.9), look: A(-16.3, 0.75, 4.1), me: A(-16.9, 0, 2.3), shift: [-0.02, 0.04] },
  tienda: { pos: A(15.1, 1.86, 8.55), look: A(STAND[0], 1.5, STAND[1]), me: A(0, 0, 13.6), shift: [0.055, 0.045] },
  vestuario: { pos: A(14.9, 1.35, 19.9), look: A(16.5, 1, 16.4), me: A(16.5, 0, 16.4), shift: [-0.1, 0.13] },
  vehiculos: { pos: A(5.4, 1.9, 12.4), look: A(0, 0.8, 18.4), me: A(-5.4, 0, 21.6), shift: [0.05, 0.09] },
};
let view = VIEWS.inicio, shown = null, aura = null, want = '', spin = 0, drag = 0, clock = 0, car = null, act = '';
const now = { pos: [...view.pos], look: [...view.look] };

/** Prepara el búnker para el inicio: una partida quieta, sin reglas corriendo. */
export function enterLobby() {
  car = null; shown = null; want = ''; newGame(null, { fresh: false, lobby: true }); G.time = clock;
  const p = G.p; p.b = 'hq'; G.indoor = true; stage.shot = { pos: now.pos, look: now.look, shift: true }; showcase({ spot: 'inicio' }, true);
  G.dogs.forEach((d, i) => { d.x = b.cx - (i ? 1.75 : 0.98); d.z = b.cz + (i ? 25.5 : 24.7); d.plan = 'sentado'; d.t = 6; d.seen = true; });
}
export function leaveLobby() { drop(); stage.shot = null; camera.clearViewOffset(); }
function drop() { if (aura) aura.visible = false; if (shown) { shown.removeFromParent(); world.scrap(shown); shown = null; } }
/** spot: sala; shop e id: qué pieza se pone en el expositor; pose: qué hace el chico. */
export function showcase({ spot, shop, id, finish, pose = '' }, jump = false) {
  if (!G?.lobby) return; const v = VIEWS[spot === 'tienda' && shop === 'vehiculos' ? 'vehiculos' : spot] || VIEWS.inicio, key = `${shop}-${id}-${finish}`; act = pose;
  // de una sala a otra se corta; dentro de la misma nave, la cámara se desliza
  const room = (q) => (q.pos[0] < b.cx - 12 ? 1 : q.pos[0] > b.cx + 12 ? 2 : 0); if (jump || room(v) !== room(view) || Math.hypot(v.pos[0] - view.pos[0], v.pos[2] - view.pos[2]) > 16) { now.pos = [...v.pos]; now.look = [...v.look]; } view = v;
  const p = G.p; [p.x, , p.z] = v.me; p.y = 0; p.head = undefined; p.still = 9;
  if (key === want) return; want = key; drop(); if (car) { car.removeFromParent(); G.objects = G.objects.filter((o) => o !== car); car = null; }
  const rolls = G.rides.find((r) => r.car.model === 'rolls' && Math.hypot(r.x - b.cx, r.z - b.cz - 18.4) < 2); if (rolls) rolls.car.hidden = false;
  if (shop === 'vehiculos' && RIDES[id]) { const q = RIDES[id]; if (rolls) rolls.car.hidden = true; car = world.carAt(q.model, q.color, b.cx, b.cz + 18.4, 0); G.objects.push(car); car.userData.car.lights(2); spin = -1.95; } else if (shop && id) { shown = world.exhibit(shop, id, finish); const [x, , z] = A(STAND[0], 0, STAND[1]); shown.position.set(x, 1.62, z); world.ground.parent.add(shown); aura ||= world.halo(0, 0, 0, 0x7fa6ff, 4.2, world.ground.parent, 0.5); aura.position.set(x + (x - now.pos[0]) * 0.3, 1.62, z + (z - now.pos[2]) * 0.3); aura.visible = true; spin = shop === 'armas' || shop === 'acabados' ? 0.62 : 0.3; }
}
/** Girar con el dedo o el ratón lo que se está mirando. */
export const twist = (dx) => { drag = dx * 0.012; spin += drag; };
/** Los coches se encuadran según lo que miden: un patinete de cerca, el autobús de lejos. */
const goal = () => { if (view !== VIEWS.vehiculos || !car) return view.pos; const s = car.userData.car.spec, d = [0, 1, 2].map((i) => view.pos[i] - view.look[i]), l = Math.hypot(...d), far = Math.min(8.9, 2.5 + Math.max(s.length, s.height * 1.7) * 0.92); return d.map((v, i) => view.look[i] + (v / l) * far); };
const ease = (a, z, k) => a.map((v, i) => v + (z[i] - v) * k);
export function lobbyFrame(dt) {
  clock += dt; G.time = clock; const k = Math.min(1, dt * 4.2), p = G.p, sway = [Math.sin(clock * 0.31) * 0.05, Math.sin(clock * 0.47) * 0.025, 0]; now.pos = ease(now.pos, goal(), k); now.look = ease(now.look, view.look, k);
  const wide = innerWidth / innerHeight, tall = wide < 0.85; // en vertical la escena va arriba y el panel debajo
  const back = tall ? 1.18 : 1, pos = now.pos.map((v, i) => now.look[i] + (v - now.look[i]) * back + sway[i]); stage.shot = { pos, look: now.look, shift: tall ? [0, view === VIEWS.tienda || view === VIEWS.vehiculos ? 0.2 : 0.16] : innerHeight < 480 && view === VIEWS.vestuario ? [-0.1, 0.2] : innerHeight < 480 && view === VIEWS.inicio ? [-0.2, 0.05] : view.shift };
  const dx = pos[0] - p.x, dz = pos[2] - p.z, l = Math.hypot(dx, dz) || 1; p.dx = dx / l; p.dz = dz / l; p.moving = false; p.still = 6 + clock; p.act = act; p.mask = act === 'mask';
  drag *= 0.9; spin += dt * 0.42 + drag * 0.4; if (shown) { shown.rotation.y = spin; shown.position.y = 1.6 + Math.sin(clock * 1.3) * 0.025; } if (car) car.rotation.y = spin;
  for (const d of G.dogs) { if (view !== VIEWS.inicio) { updateDog(d, dt); continue; } d.moving = false; d.pose = (clock + (d.kind === 'jack' ? 4 : 0)) % 13 < 9 ? (d.kind === 'jack' ? 0 : 11) : 1; d.dx = 0.75; d.dz = -0.66; }
}
