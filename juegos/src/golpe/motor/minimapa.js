// Minimapa centrado en el jugador.
import { W } from '../datos/ciudad.js';
import { rectOf, BUILDINGS, at, byId } from '../datos/edificios.js';
import { clamp, dist } from './util.js';
import { G, yaw } from './estado.js';
import { world } from './escena.js';
import { alive, enemy } from './gente.js';
import { DEVICES } from '../datos/seguridad.js';
import { sameLv } from './mapa.js';

export function drawMap(canvas) {
  const p = G?.p;
  if (!p || !world) return;
  const map = canvas.getContext('2d');
  const S = 2.5, mw = canvas.width, mh = canvas.height, px = world.maps.mini.width / W, X = (v) => (v - p.x) * S + mw / 2, Y = (v) => (v - p.z) * S + mh / 2;
  map.fillStyle = '#0b0c16'; map.fillRect(0, 0, mw, mh);
  if (p.lv) { map.fillStyle = '#1c1a2a'; map.fillRect(0, 0, mw, mh); for (const r of G.by[p.lv]) if (Math.abs(r.x - p.x) < 50) { map.fillStyle = r.item ? '#3d3858' : '#8a84b4'; map.fillRect(X(r.x), Y(r.z), r.w * S, r.d * S); } } else {
    map.drawImage(world.maps.mini, (p.x - mw / 2 / S) * px, (p.z - mh / 2 / S) * px, (mw / S) * px, (mh / S) * px, 0, 0, mw, mh);
    for (const b of BUILDINGS) { const r = rectOf(b, -b.hw, b.hw, 0, b.d); map.strokeStyle = '#' + b.neon.toString(16).padStart(6, '0'); map.lineWidth = 2.5; map.strokeRect(X(r.x), Y(r.z), r.w * S, r.d * S); }
  }
  const dot = (o, color, r = 3) => { map.fillStyle = color; map.beginPath(); map.arc(clamp(X(o.x), 5, mw - 5), clamp(Y(o.z), 5, mh - 5), r, 0, 7); map.fill(); };
  for (const o of G.loot) if (!o.done && sameLv(o, p) && dist(o, p) < 60) dot(o, o.goal ? '#3ddc84' : '#ffd23e', o.goal ? 4 : 2.4);
  for (const n of G.npcs) if (alive(n) && enemy(n) && sameLv(n, p) && (dist(n, p) < 14 || n.state === 'combat' || G.radar.has(n.b))) dot(n, '#ff4b62', 2.8);
  if (G.job && !p.lv) { const q = at(byId[G.job.b], 0, 2); map.strokeStyle = '#3ddc84'; map.lineWidth = 3; map.beginPath(); map.arc(clamp(X(q.x), 9, mw - 9), clamp(Y(q.z), 9, mh - 9), 7 + Math.sin(G.time * 4) * 1.5, 0, 7); map.stroke(); }
  for (const d of DEVICES) if (d.type === 'ascensor' && sameLv(d, p) && dist(d, p) < 60) { map.fillStyle = '#ffb040'; map.fillRect(X(d.x) - 3, Y(d.z) - 3, 6, 6); }
  if (!p.lv) for (const c of G.cars) dot(c.obj.position, '#4f7bff', 4);
  if (!p.lv) { const mine = G.rides.filter((r) => r.mine && r !== p.car), van = [...mine].sort((q, r) => dist(q, p) - dist(r, p))[0]; for (const v of mine) if (v === van || dist(v, p) < 50) dot(v, '#2f9dff', 5); for (const t of G.traffic) if (dist(t.o.position, p) < 60) dot(t.o.position, '#8f8aa8', 2.4); }
  map.save(); map.translate(mw / 2, mh / 2); map.rotate(p.car ? Math.atan2(p.dz, p.dx) : Math.atan2(-Math.cos(yaw), -Math.sin(yaw))); map.fillStyle = '#fff'; map.strokeStyle = '#000'; map.beginPath(); map.moveTo(8, 0); map.lineTo(-6, 6); map.lineTo(-3, 0); map.lineTo(-6, -6); map.closePath(); map.fill(); map.stroke(); map.restore();
}
