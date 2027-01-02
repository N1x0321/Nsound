// Minimapa centrado en el jugador.
import { DISTRICTS, X0, Z0 } from '../datos/ciudad.js';
import { PLACES } from '../datos/lugares.js';
import { BUS_STOPS, RACES, SERVICES } from '../datos/servicios.js';
import { goalNow, setWay } from './gps.js';
import { at, byId } from '../datos/edificios.js';
import { clamp, dist } from './util.js';
import { G, yaw } from './estado.js';
import { world } from './escena.js';
import { fit } from './equipo.js';
import { alive, enemy } from './gente.js';
import { DEVICES } from '../datos/seguridad.js';
import { sameLv } from './mapa.js';
import { under } from '../datos/refugio.js';

/** La ruta del GPS, como una cinta sobre la calle. */
function trail(map, X, Y, w) { if (!G.path) return; map.strokeStyle = '#ff5fd0'; map.globalAlpha = 0.85; map.lineWidth = w; map.lineJoin = map.lineCap = 'round'; map.beginPath(); G.path.forEach((q, i) => (i ? map.lineTo(X(q.x), Y(q.z)) : map.moveTo(X(q.x), Y(q.z)))); map.stroke(); map.globalAlpha = 1; }
/** Sitios con icono en el plano grande. */
export const PLACES_ON_MAP = [...SERVICES.map((s) => [s.icon, s.name, s.door.x, s.door.z]), ...BUS_STOPS.map((s) => ['🚌', `Parada ${s.name}`, s.x, s.z]), ...[['aeropuerto', '✈️', 98, -326], ['feria', '🎡'], ['estadio', '🏟️'], ['plaza', '⛪'], ['lago', '🛶'], ['golf1', '⛳'], ['puerto', '🏗️'], ['muelle', '🎣'], ['marina', '⛵'], ['faro', '🗼']].map(([id, icon, x, z]) => { const p = PLACES.find((q) => q.id === id); return [icon, p.name, x ?? p.x, z ?? (id === 'muelle' || id === 'faro' ? p.area.z + 4 : p.z)]; }), ...RACES.map((r) => ['🏁', r.name, r.points[0].x, r.points[0].z])];
export const planView = (c) => ({ x: G.p.x, z: G.p.z, s: Math.max(0.5, Math.min(c.width / 700, c.height / 480)) });
export const markAt = (x, z, name) => setWay(x, z, name || PLACES_ON_MAP.find((q) => Math.hypot(q[2] - x, q[3] - z) < 16)?.[1] || 'Destino');
/** El plano de toda la ciudad. v: centro y píxeles por metro. */
export function drawPlan(c, v) {
  if (!v || !G) return; const g = c.getContext('2d'), X = (x) => (x - v.x) * v.s + c.width / 2, Y = (z) => (z - v.z) * v.s + c.height / 2, plan = world.maps.plan, p = G.p; g.fillStyle = '#0a1a14'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#0a1f30'; g.fillRect(0, Y(Z0 + plan.height / fit.plan) - 2, c.width, c.height); g.imageSmoothingEnabled = true; g.drawImage(plan, X(X0), Y(Z0), (plan.width / fit.plan) * v.s, (plan.height / fit.plan) * v.s); trail(g, X, Y, Math.max(4, 5 * v.s));
  g.textAlign = 'center'; g.textBaseline = 'middle'; const k = c.width / c.clientWidth || 1; for (const d of DISTRICTS) { if (d.id === 'palmas2') continue; const x = X((d.v[0] + d.v.at(-1)) / 2 + 5), y = Y(d.h[0]) - 12 * k; g.font = `800 ${Math.round(Math.max(13, Math.min(24, 13 * v.s)) * k)}px "Chakra Petch", sans-serif`; g.lineWidth = 5 * k; g.strokeStyle = 'rgba(8,8,20,.85)'; g.strokeText(d.name.toUpperCase(), x, y); g.fillStyle = '#fff'; g.fillText(d.name.toUpperCase(), x, y); }
  g.font = `${Math.round(Math.max(12, Math.min(22, 12 * v.s)) * k)}px sans-serif`; for (const [icon, , x, z] of PLACES_ON_MAP) g.fillText(icon, X(x), Y(z));
  const dot = (o, color, r) => { g.fillStyle = color; g.strokeStyle = '#000'; g.lineWidth = 2 * k; g.beginPath(); g.arc(X(o.x), Y(o.z), r * k, 0, 7); g.fill(); g.stroke(); }; for (const r of G.rides) if (r.mine && r !== p.car) dot(r, '#2f9dff', 5); const way = goalNow(); if (way) { dot(way, '#ff5fd0', 7); g.font = `700 ${13 * k}px "Chakra Petch", sans-serif`; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(8,8,20,.9)'; g.strokeText(way.name, X(way.x), Y(way.z) - 16 * k); g.fillStyle = '#ffc8ec'; g.fillText(way.name, X(way.x), Y(way.z) - 16 * k); }
  g.save(); g.translate(X(p.x), Y(p.z)); g.rotate(p.car ? Math.atan2(p.dz, p.dx) : Math.atan2(-Math.cos(yaw), -Math.sin(yaw))); g.scale(1.5 * k, 1.5 * k); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-6, 6); g.lineTo(-3, 0); g.lineTo(-6, -6); g.closePath(); g.fill(); g.stroke(); g.restore();
}
export function drawMap(canvas) {
  const p = G?.p;
  if (!p || !world) return;
  const map = canvas.getContext('2d');
  const S = 2.5, mw = canvas.width, mh = canvas.height, px = fit.plan, X = (v) => (v - p.x) * S + mw / 2, Y = (v) => (v - p.z) * S + mh / 2;
  map.fillStyle = '#0b0c16'; map.fillRect(0, 0, mw, mh);
  const inside = p.lv || under(p); if (inside) { map.fillStyle = '#1c1a2a'; map.fillRect(0, 0, mw, mh); for (const r of G.by[p.lv]) if (Math.abs(r.x - p.x) < 50 && !r.water) { map.fillStyle = r.item ? '#3d3858' : '#8a84b4'; map.fillRect(X(r.x), Y(r.z), r.w * S, r.d * S); } } else {
    map.drawImage(world.maps.plan, (p.x - mw / 2 / S - X0) * px, (p.z - mh / 2 / S - Z0) * px, (mw / S) * px, (mh / S) * px, 0, 0, mw, mh);
trail(map, X, Y, 4);
  }
  const dot = (o, color, r = 3) => { map.fillStyle = color; map.beginPath(); map.arc(clamp(X(o.x), 5, mw - 5), clamp(Y(o.z), 5, mh - 5), r, 0, 7); map.fill(); };
  for (const o of G.loot) if (!o.done && sameLv(o, p) && dist(o, p) < 60) dot(o, o.goal ? '#3ddc84' : '#ffd23e', o.goal ? 4 : 2.4);
  for (const n of G.npcs) if (alive(n) && enemy(n) && sameLv(n, p) && (dist(n, p) < 14 || n.state === 'combat' || G.radar.has(n.b))) dot(n, '#ff4b62', 2.8);
  if (!p.lv) for (const q of SERVICES) if (dist(q.door, p) < 46) { map.font = '12px sans-serif'; map.textAlign = 'center'; map.textBaseline = 'middle'; map.fillText(q.icon, X(q.door.x), Y(q.door.z)); }
  if (!p.lv) for (const q of BUS_STOPS) if (dist(q, p) < 46) { map.font = '12px sans-serif'; map.textAlign = 'center'; map.textBaseline = 'middle'; map.fillText('🚌', X(q.x), Y(q.z)); }
  const way = goalNow(); if (way && !p.lv && (G.way || G.errand)) { map.strokeStyle = '#ff5fd0'; map.lineWidth = 3; map.beginPath(); map.arc(clamp(X(way.x), 9, mw - 9), clamp(Y(way.z), 9, mh - 9), 6, 0, 7); map.stroke(); }
  if (G.job && !p.lv) { const q = at(byId[G.job.b], 0, 2); map.strokeStyle = '#3ddc84'; map.lineWidth = 3; map.beginPath(); map.arc(clamp(X(q.x), 9, mw - 9), clamp(Y(q.z), 9, mh - 9), 7 + Math.sin(G.time * 4) * 1.5, 0, 7); map.stroke(); }
  for (const d of DEVICES) if (d.type === 'ascensor' && sameLv(d, p) && dist(d, p) < 60) { map.fillStyle = '#ffb040'; map.fillRect(X(d.x) - 3, Y(d.z) - 3, 6, 6); }
  if (!p.lv) for (const c of G.cars) dot(c.obj.position, '#4f7bff', 4);
  if (!p.lv) { const mine = G.rides.filter((r) => r.mine && r !== p.car), van = [...mine].sort((q, r) => dist(q, p) - dist(r, p))[0]; for (const v of mine) if (v === van || dist(v, p) < 50) dot(v, '#2f9dff', 5); for (const t of G.traffic) if (!t.lost && dist(t.o.position, p) < 60) dot(t.o.position, '#8f8aa8', 2.4); }
  map.save(); map.translate(mw / 2, mh / 2); map.rotate(p.car ? Math.atan2(p.dz, p.dx) : Math.atan2(-Math.cos(yaw), -Math.sin(yaw))); map.fillStyle = '#fff'; map.strokeStyle = '#000'; map.beginPath(); map.moveTo(8, 0); map.lineTo(-6, 6); map.lineTo(-3, 0); map.lineTo(-6, -6); map.closePath(); map.fill(); map.stroke(); map.restore();
}
