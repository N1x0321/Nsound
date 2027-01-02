// Suelo de la ciudad nueva: un plano de color a baja resolución y otro de carácter (mojado, losas, agua). Las marcas viales las dibuja el sombreador.
import * as THREE from 'three';
import { fit } from '../../motor/equipo.js';
import { CELLS, DISTRICTS, RIVER, shore, STREETS, X0, X1, Z0, Z1 } from '../../datos/ciudad.js';
import { BUILDINGS, rectOf } from '../../datos/edificios.js';
import { LOTS, PATCHES } from '../../datos/distritos.js';
import { AIRPORT, FERIA, GAS, LAKE, PLACES, PLANES } from '../../datos/lugares.js';
import { GARDENS, poolOf } from '../../datos/villas.js';
import { canvasOf, hex, noiseSeed, tex } from '../texturas.js';

const WW = X1 - X0, HH = Z1 - Z0;
/** c: color · k: R mojado, G losas, B agua. */
export function paintCity(px) {
  const c = canvasOf(WW * px, HH * px), g = c.getContext('2d'), kc = canvasOf(WW * px, HH * px), q = kc.getContext('2d'), rnd = noiseSeed;
  const X = (x) => (x - X0) * px, Z = (z) => (z - Z0) * px, kind = (wet, tile = 0, sea = 0) => `rgb(${wet * 255 | 0},${tile * 255 | 0},${sea * 255 | 0})`;
  const rect = (col, x, z, w, d, k) => { g.fillStyle = col; g.fillRect(X(x), Z(z), w * px, d * px); if (k) { q.fillStyle = k; q.fillRect(X(x), Z(z), w * px, d * px); } };
  const blob = (col, x, z, rx, rz, k) => { for (const [ctx, f] of [[g, col], [q, k]]) { if (!f) continue; ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(X(x), Z(z), rx * px, rz * px, 0, 0, 7); ctx.fill(); } };
  const PAVE = kind(0.45, 1), ROAD = kind(0.8), GRASS = kind(0), DIRT = kind(0.2), WATER = kind(1, 0, 0.55), SEAK = kind(1, 0, 1);
  const grass = (x, z, w, d, col = '#1d3b22') => { rect(col, x, z, w, d, GRASS); for (let i = 0; i < w * d * 0.12; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(70,130,60,.3)' : 'rgba(8,26,14,.3)'; g.fillRect(X(x + rnd() * w), Z(z + rnd() * d), 1, 1); } };
  // campo: hierba con claros más secos y senderos; encima, el pavimento de cada barrio y sus calles
  grass(X0, Z0, WW, HH, '#1c3820'); for (let i = 0; i < 900; i++) { const x = X0 + rnd() * WW, z = Z0 + rnd() * HH, r = 6 + rnd() * 26, l = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * px); l.addColorStop(0, ['rgba(64,92,40,.3)', 'rgba(14,34,20,.4)', 'rgba(92,86,48,.2)'][i % 3]); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(X(x - r), Z(z - r), r * 2 * px, r * 2 * px); }
  const trail = (pts, w = 2.4, col = '#6e5f4a', k = DIRT) => { for (const [ctx, f] of [[g, col], [q, k]]) { ctx.strokeStyle = f; ctx.lineWidth = w * px; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z)))); ctx.stroke(); } };
  for (const s of [-1, 1]) { const pts = []; for (let z = Z0; z < 440; z += 5) pts.push([RIVER.x(z) + s * (RIVER.half + 7), z]); trail(pts, 3); }
  const wave = (x0, x1, z, a) => { const pts = []; for (let x = x0; x <= x1; x += 5) pts.push([x, z + Math.sin(x / 23) * a]); return pts; }; trail(wave(-52, 226, -38, 8), 3.4, '#77706a'); trail(wave(-52, 226, 185, 6), 3.4, '#77706a'); trail(wave(-400, -130, -105, 12)); trail(wave(-400, -140, 186, 16)); trail(wave(-36, 420, 321, 5), 3, '#77706a'); trail(wave(-40, 360, -284, 12)); { const pts = []; for (let z = -290; z < 330; z += 5) pts.push([484 + Math.sin(z / 29) * 9, z]); trail(pts); const p2 = []; for (let z = -96; z < 150; z += 5) p2.push([237 + Math.sin(z / 19) * 7, z]); trail(p2, 3.4, '#77706a'); }
  for (const d of DISTRICTS) rect('#4b4854', d.v[0] - 4, d.h[0] - 4, d.v.at(-1) - d.v[0] + 18, d.h.at(-1) - d.h[0] + 18, PAVE);
  for (const s of STREETS.h) { rect('#4a4750', s.a, s.p - 2.6, s.b - s.a, 15.2, PAVE); } for (const s of STREETS.v) rect('#4a4750', s.p - 2.6, s.a, 15.2, s.b - s.a, PAVE);
  for (const s of STREETS.h) rect('#24232d', s.a, s.p, s.b - s.a, 10, ROAD); for (const s of STREETS.v) rect('#24232d', s.p, s.a, 10, s.b - s.a, ROAD);
  const TINT = { comuna: '#564d48', industria: '#3c3b42', puerto: '#3a3940', centro: '#54535f', ricos: '#57504c', hoteles: '#5c5450' };
  for (const s of CELLS) if (TINT[s.kind]) rect(TINT[s.kind], s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0, s.kind === 'industria' || s.kind === 'puerto' ? kind(0.6) : PAVE);
  for (let i = 0; i < 3600; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '0,0,0' : '255,240,255'},${rnd() * 0.07})`; g.fillRect(X(X0 + rnd() * WW), Z(Z0 + rnd() * HH), (1 + rnd() * 6) * px, (1 + rnd() * 5) * px); }
  const line = (col, x, z, w, d) => rect(col, x, z, w, d), frame = (col, x, z, w, d, t = 0.5) => { line(col, x, z, w, t); line(col, x, z + d - t, w, t); line(col, x, z, t, d); line(col, x + w - t, z, t, d); };
  const DRAW = {
    callejon: (x, z, w, d) => rect('#35343c', x, z, w, d, kind(0.7)), patio: (x, z, w, d) => rect('#33333a', x, z, w, d, kind(0.65)), plaza(x, z, w, d) { rect('#6a6472', x, z, w, d, kind(0.5, 1)); frame('#8a8292', x + 2, z + 2, w - 4, d - 4); blob('#7a7282', x + w / 2, z + d / 2, 9, 9, kind(0.5, 0.6)); },
    jardin(x, z, w, d) { grass(x, z, w, d); rect('#6b6472', x + w / 2 - 1.4, z, 2.8, d, PAVE); rect('#6b6472', x, z + d / 2 - 1.4, w, 2.8, PAVE); blob('#7a7282', x + w / 2, z + d / 2, 7.5, 7.5, PAVE); },
    parque(x, z, w, d) { grass(x, z, w, d); rect('#6b6472', x + w / 2 - 2, z, 4, d, PAVE); rect('#6b6472', x, z + d / 2 - 2, w, 4, PAVE); blob('#7a7282', x + w / 2, z + d / 2, 12, 12, PAVE); g.strokeStyle = '#7d6a55'; g.lineWidth = 1.8 * px; g.beginPath(); g.ellipse(X(x + w / 2), Z(z + d / 2), w * 0.36 * px, d * 0.36 * px, 0, 0, 7); g.stroke(); },
    cancha(x, z, w, d) { grass(x, z, w, d); const a = x + w / 2 - 14, b = z + d / 2 - 8; rect('#2a4a72', a - 1, b - 1, 30, 18, kind(0.55)); rect('#8a4a34', a, b, 28, 16, kind(0.55)); frame('#e8e6ea', a, b, 28, 16, 0.5); line('#e8e6ea', a + 13.75, b, 0.5, 16); for (const s of [a, a + 22.5]) frame('#e8e6ea', s, b + 5, 5.5, 6, 0.5); g.strokeStyle = '#e8e6ea'; g.lineWidth = 0.5 * px; g.beginPath(); g.arc(X(a + 14), Z(b + 8), 2.4 * px, 0, 7); g.stroke(); },
    parking(x, z, w, d) { rect('#2a2a33', x, z, w, d, kind(0.78)); for (const r of [z + 4, z + d / 2 - 5, z + d / 2, z + d - 9]) for (let a = x + 3; a < x + w - 2; a += 2.9) line('#d8d6de', a, r, 0.5, 5); },
    piscina(x, z, w, d) { rect('#8a7f72', x, z, w, d, kind(0.5, 0.7)); const a = x + w / 2, b = z + d / 2; rect('#c8beb0', a - 14, b - 7.5, 28, 15, kind(0.5, 0.4)); rect('#1795b8', a - 13, b - 6.5, 26, 13, WATER); blob('#c8beb0', a + 13, b, 7.5, 7.5); blob('#1795b8', a + 13, b, 6.5, 6.5, WATER); },
  };
  for (const [what, x, z, w, d] of PATCHES) DRAW[what]?.(x, z, w, d);
  // aeropuerto
  const A = AIRPORT, [r0, r1, z0, z1] = A.runway; grass(A.x0, Z0, A.x1 - A.x0, 104, '#223524'); rect('#34343c', -10, -374, 380, 48, kind(0.6)); rect('#1c1c22', r0, z0, r1 - r0, 26, kind(0.78)); rect('#26262e', r0, A.taxi - 5, r1 - r0, 10, kind(0.75)); for (const x of [r0 + 2, 180, r1 - 14]) rect('#26262e', x, z1, 12, 10, kind(0.75));
  for (let x = r0 + 40; x < r1 - 40; x += 18) line('#f0eef4', x, z0 + 12.5, 10, 1); for (const x of [r0 + 6, r1 - 20]) for (let i = 0; i < 8; i++) line('#f0eef4', x, z0 + 1.5 + i * 3, 14, 1.5); for (const x of [r0 + 60, r1 - 82]) for (const z of [z0 + 5, z0 + 18]) line('#f0eef4', x, z, 22, 3.6); for (let x = r0 + 5; x < r1 - 5; x += 1) line('#d8a418', x, A.taxi - 0.25, 0.8, 0.5); for (const [x] of PLANES) line('#d8a418', x - 0.25, -374, 0.5, 22); rect('#4b4854', A.x0, A.fence - 1, A.x1 - A.x0, 7, PAVE); rect('#2a2a33', A.gate[0], -374, A.gate[1] - A.gate[0], 55, ROAD);
  // feria, estadio, plaza, lago, golf
  const area = (id) => PLACES.find((p) => p.id === id).area, f = area('feria'); rect('#4a4250', f.x, f.z, f.w, f.d, kind(0.55, 0.6)); for (const key of ['noria', 'carrusel', 'tazas', 'martillo']) blob('#5e4a5e', ...FERIA[key], 8.5, 8.5, kind(0.5, 0.3)); for (let i = 0; i < 900; i++) { g.fillStyle = ['#ff5f8a', '#ffd23e', '#5fd0ff', '#ffffff'][i % 4]; g.globalAlpha = 0.5; g.fillRect(X(f.x + rnd() * f.w), Z(f.z + rnd() * f.d), 1, 1); } g.globalAlpha = 1;
  const e = area('estadio'), ex = e.x + e.w / 2, ez = e.z + e.d / 2; rect('#4a4854', e.x, e.z, e.w, e.d, PAVE); rect('#8a3a2c', ex - 29.5, ez - 26, 59, 52, kind(0.3)); for (let i = 0; i < 9; i++) rect(i % 2 ? '#23602f' : '#2a7038', ex - 27 + i * 6, ez - 21, 6, 42, GRASS); frame('#eef2ee', ex - 26, ez - 20, 52, 40, 0.5); line('#eef2ee', ex - 0.25, ez - 20, 0.5, 40); for (const s of [-26, 17]) frame('#eef2ee', ex + s, ez - 10, 9, 20, 0.5); g.strokeStyle = '#eef2ee'; g.lineWidth = 0.5 * px; g.beginPath(); g.arc(X(ex), Z(ez), 6 * px, 0, 7); g.stroke();
  const p = area('plaza'); rect('#77706a', p.x, p.z, p.w, p.d, kind(0.5, 1)); frame('#948a80', p.x + 24, p.z + 3, p.w - 27, p.d - 6, 1); blob('#948a80', p.x + 48.5, p.z + p.d / 2, 6, 6, kind(0.5, 0.5));
  const l = area('lago'); grass(l.x, l.z, l.w, l.d); g.strokeStyle = '#7d6a55'; g.lineWidth = 2.6 * px; g.beginPath(); g.ellipse(X(LAKE[0]), Z(LAKE[1]), (LAKE[2] + 4) * px, (LAKE[3] + 5) * px, 0, 0, 7); g.stroke(); rect('#7d6a55', l.x, LAKE[1] - 1.2, 5, 2.4, DIRT); rect('#7d6a55', l.x + l.w - 5, LAKE[1] - 1.2, 5, 2.4, DIRT); blob('#12485a', LAKE[0], LAKE[1], LAKE[2], LAKE[3], WATER);
  for (const { id, area: a } of PLACES.filter((p) => p.id.startsWith('golf'))) { grass(a.x, a.z, a.w, a.d, '#24502c'); blob('#2f6a38', a.x + a.w * 0.5, a.z + a.d * 0.5, a.w * 0.42, a.d * 0.3, GRASS); blob('#3f8a48', a.x + a.w * 0.22, a.z + a.d * 0.4, 7, 6, GRASS); blob('#a8946a', a.x + a.w * 0.36, a.z + a.d * 0.72, 5, 3, DIRT); blob('#a8946a', a.x + a.w * 0.1, a.z + a.d * 0.78, 3.4, 2.4, DIRT); if (id !== 'golf1') blob('#12485a', a.x + a.w * 0.74, a.z + a.d * 0.36, 9, 5, WATER); }
  for (const [x, z] of GAS) { rect('#2e2e36', x - 11.5, z - 9, 23, 18, kind(0.8)); frame('#d8a418', x - 11, z - 8.5, 22, 17, 0.5); }
  // mansiones: césped, entrada, sendero, piscina y terraza
  for (const { b, back } of GARDENS) { const r = (col, x0, x1, d0, d1, k) => { const s = rectOf(b, x0, x1, d0, d1); rect(col, s.x, s.z, s.w, s.d, k); }; const s = rectOf(b, -20.25, 20.25, -14, back); grass(s.x, s.z, s.w, s.d, ['#1f4426', '#234a28', '#1d3f2a'][b.look.garden % 3]); const stone = ['#8a8078', '#6e6a72', '#9a8a74', '#5c5a64'][b.look.tone % 4]; r(stone, 5.7, 12.3, -17.5, 0, kind(0.6, 0.5)); r(stone, 12, 19.6, -9.4, 0, kind(0.6, 0.5)); r(stone, 0.4, 6, -4, 0, kind(0.6, 0.5)); r('#a89a88', -11, 11, b.d, b.d + 4, kind(0.45, 0.7)); for (const [x0, x1, d0, d1] of poolOf(b)) r('#cfc4b4', x0 - 1.1, x1 + 1.1, d0 - 1.1, d1 + 1.1, kind(0.5, 0.5)); for (const z of poolOf(b)) { if (b.look.pool === 1) { const o = rectOf(b, ...z); blob('#18a2c8', o.x + o.w / 2, o.z + o.d / 2, o.w / 2, o.d / 2, WATER); } else r('#18a2c8', ...z, WATER); } }
  for (const b of BUILDINGS) if (b.far) { const r = rectOf(b, -b.hw, b.hw, 0, b.d); rect('#3a3a44', r.x, r.z, r.w, r.d, kind(0.4)); }
  // malecón, playa, muelle de carga, marina, mar y río
  rect('#6a625e', -46, 434, 470, 12, kind(0.5, 1)); for (let x = -46; x < 420; x += 6) rect('#857a72', x, 437.5, 3, 4, kind(0.5, 0.6)); rect('#6a625e', 440, 364, 196, 12, kind(0.5, 1)); rect('#3a3940', -410, 350, 232, 40, kind(0.6));
  rect('#a8976f', -52, 446, 482, 50, kind(0.05)); for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(230,212,170,.16)' : 'rgba(60,48,36,.16)'; g.fillRect(X(-52 + rnd() * 482), Z(446 + rnd() * 46), (0.5 + rnd() * 2) * px, 0.5 * px); }
  const coast = (off) => { const pts = []; for (let x = X0; x <= X1; x += 3) pts.push([x, shore(x) + off]); return pts; }, fillSea = (off, col, k) => { for (const [ctx, f] of [[g, col], [q, k]]) { ctx.fillStyle = f; ctx.beginPath(); coast(off).forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z)))); ctx.lineTo(X(X1), Z(Z1)); ctx.lineTo(X(X0), Z(Z1)); ctx.fill(); } };
  trail(coast(-3), 7, '#7a6c4e', kind(0.3)); rect('#3a3940', -410, 380, 214, 20, kind(0.6)); for (let x = -404; x < -200; x += 4) line('#d8a418', x, 396, 2, 1); fillSea(0, '#0b2c3c', SEAK); rect('#7a6a58', -38, 448, 10, 46, kind(0.4));
  const flowPts = []; for (let z = Z0; z < 470; z += 4) flowPts.push([RIVER.x(z), z]); trail(flowPts, RIVER.half * 2 + 3, '#5e5444', DIRT); trail(flowPts, RIVER.half * 2, '#0e3a48', kind(1, 0, 0.9)); for (const s of STREETS.h) if (s.a < -130 && s.b > -50) { rect('#54515c', -122, s.p - 3.4, 60, 16.8, kind(0.5, 0.6)); rect('#24232d', -122, s.p, 60, 10, ROAD); }
  const map = tex(c); map.generateMipmaps = true; const kt = new THREE.Texture(kc); kt.needsUpdate = true;
  return { map, kind: kt, canvas: c };
}
/** Mapa de la ciudad para el minimapa y el plano grande. */
export function paintPlan(base) {
  const px = fit.plan, c = canvasOf(WW * px, HH * px), g = c.getContext('2d'); g.drawImage(base, 0, 0, c.width, c.height); g.fillStyle = 'rgba(10,8,22,.35)'; g.fillRect(0, 0, c.width, c.height); const r = (q) => [(q.x - X0) * px, (q.z - Z0) * px, q.w * px, q.d * px];
  g.fillStyle = '#6a6880'; for (const s of STREETS.h) g.fillRect(...r({ x: s.a, z: s.p, w: s.b - s.a, d: 10 })); for (const s of STREETS.v) g.fillRect(...r({ x: s.p, z: s.a, w: 10, d: s.b - s.a }));
  for (const l of LOTS) { g.fillStyle = l.model.startsWith('torre') ? '#46508c' : l.model.startsWith('casa') ? '#8a5a4a' : l.model.startsWith('hotel') ? '#7a5f92' : l.model.startsWith('nave') ? '#5a606c' : '#4a4670'; g.fillRect(...r(l.r)); }
  for (const b of BUILDINGS) { g.fillStyle = '#17152a'; g.fillRect(...r(rectOf(b, -b.hw, b.hw, 0, b.d))); g.strokeStyle = hex(b.neon); g.lineWidth = (b.villa && b.far ? 0.75 : 1.5) * px; g.strokeRect(...r(rectOf(b, -b.hw, b.hw, 0, b.d))); }
  return c;
}
const list = (a) => `vec3[${a.length}](${a.map((q) => `vec3(${q.p.toFixed(1)},${q.a.toFixed(1)},${q.b.toFixed(1)})`).join(',')})`;
/** Trozo de sombreador: color y mojado fuera del casco antiguo, con todas las marcas de la calzada. */
export const CITY_GLSL = `uniform sampler2D tCity,tKind;
const vec3 RV[${STREETS.v.length}]=${list(STREETS.v)};const vec3 RH[${STREETS.h.length}]=${list(STREETS.h)};
void ciudad(vec3 p,inout vec3 c,inout float wet,inout float agua,float h1){
 vec2 uv=vec2((p.x-(${X0}.))/${WW}.,1.-(p.z-(${Z0}.))/${HH}.);bool fuera=uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.;vec3 k=texture2D(tKind,clamp(uv,.001,.999)).rgb;c=texture2D(tCity,clamp(uv,.001,.999)).rgb;wet=k.r;agua=smoothstep(.3,.6,k.b)*k.b;
 float dx=99.,dz=99.,ax_=0.;for(int i=0;i<${STREETS.v.length};i++){vec3 r=RV[i];float q=p.x-r.x-5.;if(p.z>r.y&&p.z<r.z&&abs(q)<abs(dx))dx=q;}for(int i=0;i<${STREETS.h.length};i++){vec3 r=RH[i];float q=p.z-r.x-5.;if(p.x>r.y&&p.x<r.z&&abs(q)<abs(dz))dz=q;}
 if(fuera){c=vec3(.006,.016,.009);wet=0.;agua=0.;if(p.z>430.||(p.z>${Z1}.)){c=vec3(.004,.026,.045);wet=1.;agua=1.;}for(int i=0;i<${STREETS.h.length};i++)if(abs(p.z-RH[i].x-5.)<5.&&(p.x<0.?RH[i].y<-550.:RH[i].z>750.)){c=vec3(.018,.017,.026);wet=.8;}ax_=1.;}
 if(ax_>.5)dx=dz=99.;float ax=abs(dx),az=abs(dz);vec3 bl=vec3(.72,.70,.76),am=vec3(.69,.38,.02);
 if(ax<5.&&az>5.){c=vec3(.0178,.0168,.026);if(az>5.4&&az<7.9&&mod(dx+5.,1.06)<.56&&ax<4.7)c=bl;if(az>8.5&&ax<.08&&mod(p.z,5.)<2.6)c=bl;if(az>8.1&&az<8.45&&dx*dz<0.&&ax<4.8)c=bl;c*=1.-.28*(smoothstep(.24,.1,abs(ax-1.9))+smoothstep(.24,.1,abs(ax-3.1)))*step(8.5,az);}
 if(az<5.&&ax>5.){c=vec3(.0178,.0168,.026);if(ax>5.4&&ax<7.9&&mod(dz+5.,1.06)<.56&&az<4.7)c=bl;if(ax>8.5&&az<.08&&mod(p.x,5.)<2.6)c=bl;if(ax>8.1&&ax<8.45&&dx*dz>0.&&az<4.8)c=bl;c*=1.-.28*(smoothstep(.24,.1,abs(az-1.9))+smoothstep(.24,.1,abs(az-3.1)))*step(8.5,ax);}
 if(ax<5.&&az<5.)c=vec3(.0178,.0168,.026);
 if(!fuera&&min(ax,az)>=5.){if((abs(ax-5.17)<.11&&az>8.4)||(abs(az-5.17)<.11&&ax>8.4))c=am;if(k.g>.3&&((abs(ax-6.55)<.2&&az>8.4&&mod(p.z,.3)<.24)||(abs(az-6.55)<.2&&ax>8.4&&mod(p.x,.3)<.24)))c=mix(c,am*.7,.5);
  float l=min(min(mod(p.x,2.5),2.5-mod(p.x,2.5)),min(mod(p.z,2.5),2.5-mod(p.z,2.5)));c*=1.-.45*k.g*smoothstep(.055,.02,l);}
 // alcantarillas y hierba
 if(min(ax,az)<5.){vec2 id=floor(p.xz/19.),o=(id+.5)*19.+vec2(3.,-2.);float d=length(p.xz-o);if(d<.42)c=vec3(.045,.043,.055)*(.7+.5*step(.5,fract(d*9.)));}
 if(k.r<.02&&k.g<.02)c*=.72+.6*h1;
}`;
