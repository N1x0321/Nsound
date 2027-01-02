// Minimapa centrado en el jugador.
import { W } from '../datos/ciudad.js';
import { rectOf, BUILDINGS } from '../datos/edificios.js';
import { VANS } from '../datos/muebles.js';
import { clamp, dist } from './util.js';
import { G, yaw } from './estado.js';
import { world } from './escena.js';
import { alive, enemy } from './gente.js';

export function drawMap(canvas) {
  const p = G?.p;
  if (!p || !world) return;
  const map = canvas.getContext('2d');
  const S = 2.5, mw = canvas.width, mh = canvas.height, px = world.maps.mini.width / W, X = (v) => (v - p.x) * S + mw / 2, Y = (v) => (v - p.z) * S + mh / 2;
  map.fillStyle = '#0b0c16'; map.fillRect(0, 0, mw, mh);
  map.drawImage(world.maps.mini, (p.x - mw / 2 / S) * px, (p.z - mh / 2 / S) * px, (mw / S) * px, (mh / S) * px, 0, 0, mw, mh);
  for (const b of BUILDINGS) { const r = rectOf(b, -b.hw, b.hw, 0, b.d); map.strokeStyle = '#' + b.neon.toString(16).padStart(6, '0'); map.lineWidth = 2.5; map.strokeRect(X(r.x), Y(r.z), r.w * S, r.d * S); }
  const dot = (o, color, r = 3) => { map.fillStyle = color; map.beginPath(); map.arc(clamp(X(o.x), 5, mw - 5), clamp(Y(o.z), 5, mh - 5), r, 0, 7); map.fill(); };
  for (const o of G.loot) if (!o.done && dist(o, p) < 60) dot(o, '#ffd23e', 2.6);
  for (const n of G.npcs) if (alive(n) && enemy(n) && dist(n, p) < 60) dot(n, '#ff4b62', 2.8);
  for (const c of G.cars) dot(c.obj.position, '#4f7bff', 4);
  const van = [...VANS].sort((q, r) => dist(q, p) - dist(r, p))[0]; for (const v of VANS) if (v === van || dist(v, p) < 50) dot(v, '#3ddc84', 5);
  map.save(); map.translate(mw / 2, mh / 2); map.rotate(Math.atan2(-Math.cos(yaw), -Math.sin(yaw))); map.fillStyle = '#fff'; map.strokeStyle = '#000'; map.beginPath(); map.moveTo(8, 0); map.lineTo(-6, 6); map.lineTo(-3, 0); map.lineTo(-6, -6); map.closePath(); map.fill(); map.stroke(); map.restore();
}
