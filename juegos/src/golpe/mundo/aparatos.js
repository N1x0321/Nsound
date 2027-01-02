// El entorno que se usa: ascensores, cuadros eléctricos, ordenadores, taquillas, música, puertas cerradas y pistas.
import * as THREE from 'three';
import { at, byId } from '../datos/edificios.js';
import { COLORS, DEVICES, LOCKS } from '../datos/seguridad.js';
import { canvasOf, flat, tex } from './texturas.js';
import { local } from './objetos/index.js';
import { model, SHOES } from './modelos.js';

const MES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
/** Dibuja la pista con la clave de esta partida. Es la misma imagen que se ve de cerca en la nota. */
export const CLUES = {
  calendario(g, c) { const day = +c.slice(0, 2), m = +c.slice(2); g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b81f30'; g.fillRect(0, 0, 256, 56); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.fillText(MES[m - 1], 128, 38); g.font = 'bold 17px sans-serif'; for (let d = 1; d <= 31; d++) { const x = 30 + ((d - 1) % 7) * 33, y = 92 + Math.floor((d - 1) / 7) * 36; g.fillStyle = '#2a2530'; g.fillText(d, x, y); if (d === day) { g.strokeStyle = '#d0203a'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 6, 17, 15, 0.2, 0, 7); g.stroke(); } } },
  reloj(g, c) { const h = +c.slice(0, 2), m = +c.slice(2); g.fillStyle = '#1a1420'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = '#c79b4a'; g.lineWidth = 12; g.stroke(); g.fillStyle = '#2a2230'; g.font = 'bold 24px serif'; for (let i = 1; i <= 12; i++) g.fillText(i, 128 + Math.sin((i / 6) * Math.PI) * 88, 136 - Math.cos((i / 6) * Math.PI) * 88); g.lineCap = 'round'; for (let i = 0; i < 60; i++) { const a = (i / 30) * Math.PI; g.lineWidth = i % 5 ? 1 : 3; g.strokeStyle = '#2a2230'; g.beginPath(); g.moveTo(128 + Math.sin(a) * 102, 128 - Math.cos(a) * 102); g.lineTo(128 + Math.sin(a) * 107, 128 - Math.cos(a) * 107); g.stroke(); } for (const [a, l, w] of [[((h % 12) + m / 60) / 12, 52, 9], [m / 60, 80, 5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a * 6.2832) * l, 128 - Math.cos(a * 6.2832) * l); g.stroke(); } },
  disco(g, c) { g.fillStyle = '#17131f'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c79b4a'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 240); const l = g.createRadialGradient(128, 100, 8, 128, 100, 74); l.addColorStop(0, '#fff6d8'); l.addColorStop(0.5, '#d9c27a'); l.addColorStop(1, '#8a7438'); g.fillStyle = l; g.beginPath(); g.arc(128, 100, 72, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1; for (let r = 26; r < 72; r += 5) { g.beginPath(); g.arc(128, 100, r, 0, 7); g.stroke(); } g.fillStyle = '#b81f30'; g.beginPath(); g.arc(128, 100, 20, 0, 7); g.fill(); g.fillStyle = '#f6ecd0'; g.font = 'bold 15px sans-serif'; g.fillText('DISCO DE PLATINO', 128, 200); g.font = 'bold 30px sans-serif'; g.fillText(c, 128, 234); },
  serie(g, c) { g.fillStyle = '#d8622a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f6efe0'; g.fillRect(24, 60, 208, 136); g.fillStyle = '#1a1420'; g.font = 'bold 20px sans-serif'; g.fillText('EDICIÓN LIMITADA', 128, 92); g.font = 'bold 54px monospace'; g.fillText(c, 128, 150); g.font = '15px sans-serif'; g.fillText('N.º DE PAR · NO TOCAR', 128, 180); },
  postit(g, c) { g.fillStyle = '#ffe36a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e8c83a'; g.fillRect(0, 0, 256, 34); g.fillStyle = '#2a3a8a'; g.font = 'italic 26px "Comic Sans MS", cursive'; g.fillText('clave nueva!!', 128, 88); g.font = 'italic bold 62px "Comic Sans MS", cursive'; g.fillText(c, 128, 160); g.font = 'italic 20px "Comic Sans MS", cursive'; g.fillText('(no dejar a la vista)', 128, 212); },
  ruleta(g, c) { g.fillStyle = '#0a0810'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffc83d'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 244); g.fillStyle = '#ffc83d'; g.font = 'bold 22px sans-serif'; g.fillText('ÚLTIMOS NÚMEROS', 128, 46); [...c].forEach((n, i) => { g.fillStyle = +n === 0 ? '#1f9a5a' : i % 2 ? '#c01828' : '#2a2636'; g.fillRect(22 + i * 55, 84, 47, 90); g.fillStyle = '#fff'; g.font = 'bold 52px sans-serif'; g.fillText(n, 45 + i * 55, 148); }); g.fillStyle = '#8f88a8'; g.font = '16px sans-serif'; g.fillText('de izquierda a derecha', 128, 216); },
  colores(g, c, order) { g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#9aa0ae'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 248); g.fillStyle = '#26324a'; g.font = 'italic bold 24px sans-serif'; g.fillText('Orden de apertura', 128, 52); order.forEach((n, i) => { g.fillStyle = COLORS[n][1]; g.beginPath(); g.arc(46 + i * 55, 122, 23, 0, 7); g.fill(); g.fillStyle = '#26324a'; if (i < 3) g.fillText('›', 73 + i * 55, 130); }); g.font = 'italic 19px sans-serif'; g.fillText('mirar las cajas pintadas', 128, 206); },
};
export function drawClue(canvas, type, code, order) { const g = canvas.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; CLUES[type](g, code, order); }

const MAKE = {
  electricidad(o) { o.b(0.8, 1.1, 0.18, o.p(0x8a93a6, 0.5, 0.5), 0, 1.5, 0.05); o.b(0.3, 0.3, 0.02, o.p(0xffd23e, 0.6), -0.18, 1.78, 0.15, 0, 0, 0.78); o.b(0.05, 0.16, 0.02, o.p(0x14141a), -0.18, 1.78, 0.165); for (let i = 0; i < 4; i++) o.b(0.07, 0.05, 0.03, o.g(i % 2 ? 0x3ddc84 : 0xff3b4e, 1.6), -0.24 + i * 0.16, 1.3, 0.16); o.b(0.06, 0.26, 0.08, o.p(0xd02030, 0.4), 0.24, 1.66, 0.18); for (const x of [-0.2, 0.1]) o.c(0.025, 0.025, 1.9, o.p(0x3a3d48, 0.5, 0.5), x, 2.95, 0.03, 8); },
  taquilla(o) { for (const x of [-0.5, 0, 0.5]) { o.r(0.47, 1.9, 0.4, o.p(x ? 0x4a5a78 : 0x35507a, 0.5, 0.4), x, 0.97, 0.16); for (let i = 0; i < 3; i++) o.b(0.26, 0.015, 0.01, o.p(0x1a2030), x, 1.62 + i * 0.05, 0.365); o.b(0.03, 0.12, 0.03, o.p(0xd9dde8, 0.2, 0.9), x + 0.15, 1.05, 0.37); } o.b(0.2, 0.06, 0.01, o.p(0xffd23e), 0, 1.45, 0.37); },
  ordenador(o) { o.r(1.7, 0.05, 0.7, o.p(0x2a2b38, 0.4), 0, 0.76, 0.1); for (const s of [-1, 1]) o.b(0.06, 0.74, 0.6, o.p(0x14141c, 0.5, 0.5), s * 0.78, 0.37, 0.1); o.add(model('nitro', 1.15), 0, 0.785, 0.12, 0); o.c(0.05, 0.04, 0.1, o.p(0xff3b5c), 0.6, 0.83, 0.15, 10); },
  musica(o) { o.r(0.9, 1.5, 0.5, o.p(0x7a1a2a, 0.35, 0.3), 0, 0.77, 0.1); o.t(0.42, 0.05, o.g(0xffb040, 1.5), 0, 1.3, 0.34); o.b(0.6, 0.5, 0.02, o.g(0xff4fd8, 0.6), 0, 0.85, 0.36); for (let i = 0; i < 6; i++) o.b(0.06, 0.2 + (i % 3) * 0.1, 0.03, o.g([0x3f8bff, 0xffc83d, 0x3ddc84][i % 3], 1.5), -0.24 + i * 0.096, 0.85, 0.38); },
};
export function buildDevices(k) {
  const clues = [], crates = [], lights = {}, locks = {}, lifts = [];
  const build = (d, parent) => {
    const b = byId[d.b], q = at(b, ...d.at), y = b.ys[d.lv], ry = (b.f === 's' ? 0 : Math.PI) + (d.rot * Math.PI) / 2;
    const g = k.zone((group) => {
      const o = local(k, group, q.x, y, q.z, ry, b.neon);
      if (MAKE[d.type]) MAKE[d.type](o);
      if (d.type === 'electricidad') lights[d.b] = k.halo(...new THREE.Vector3(0.3, 1.3, 0.3).applyMatrix4(o.at(0, 0, 0)).toArray(), 0x3ddc84, 0.6, group, 0.8);
      if (d.type === 'ascensor') {
        // cabina con espejo, pasamanos y luz; las dos hojas de acero corren al acercarse
        const steel = o.p(0xa8aebc, 0.28, 0.85), dark = o.p(0x16161e, 0.35, 0.6), gold = o.p(0xb98a45, 0.3, 0.85); for (const s of [-1, 1]) { o.b(0.24, 2.95, 0.36, gold, s * 0.9, 1.48, 0.16); o.b(0.05, 2.5, 0.38, o.p(0xe0c080, 0.2, 0.95), s * 0.76, 1.25, 0.17); } o.b(2.04, 0.5, 0.36, gold, 0, 2.75, 0.16);
        o.w(1.54, 2.5, 0.03, 'nogal', 0, 1.25, 0.02, 0, 0x5a3a24, 0.4); o.b(1.1, 1.1, 0.035, o.p(0x9fb4c4, 0.02, 1), 0, 1.65, 0.022); o.c(0.018, 0.018, 1.2, steel, 0, 0.98, 0.09, 10, 0, Math.PI / 2); o.b(1.5, 0.03, 0.3, o.p(0x3a3f4a, 0.4, 0.6), 0, 0.03, 0.17); o.b(0.9, 0.02, 0.16, o.g(0xfff0d8, 1.7), 0, 2.47, 0.16);
        o.b(1.2, 0.3, 0.03, dark, 0, 2.78, 0.35); for (let i = 0; i < b.levels.length; i++) o.b(0.1, 0.1, 0.02, o.g(i === d.lv ? 0x3ddc84 : 0x3a3a48, i === d.lv ? 1.8 : 1), (i - (b.levels.length - 1) / 2) * 0.26, 2.78, 0.37); o.b(1.9, 0.04, 0.04, o.g(b.neon, 1.6), 0, 3.02, 0.34);
        o.b(0.15, 0.34, 0.03, dark, 1.14, 1.25, 0.03); for (const z of [1.33, 1.18]) o.c(0.033, 0.033, 0.03, o.g(0xffd28a, 1.6), 1.14, z, 0.05, 14, 1.57);
        const leaves = [-1, 1].map((s) => { const h = new THREE.Group(); k.zone((zg) => { const q = local(k, zg, 0, 0, 0, 0, b.neon), m = q.p(0xa8aebc, 0.28, 0.85); q.b(0.74, 2.48, 0.035, m, 0, 1.26, 0); for (let i = 0; i < 3; i++) q.b(0.012, 2.3, 0.006, q.p(0x6a707e, 0.3, 0.8), -0.2 + i * 0.2, 1.26, 0.02); q.b(0.02, 2.48, 0.04, q.p(0x2a2d36, 0.5, 0.5), s * -0.365, 1.26, 0); }, h); o.add(h, s * 0.373, 0, 0.29); return { h, s }; });
        lifts.push({ d, x: q.x, z: q.z, leaves, a: 0, ry, at: o.at });
      }
      if (d.type === 'pista') { const c = canvasOf(256, 256), t = tex(c); clues.push({ d, c, t }); const big = d.clue === 'colores' || d.clue === 'ruleta' ? 1.5 : 1; o.b(big + 0.1, big + 0.1, 0.05, o.p(0x1a1720, 0.4, 0.3), 0, 1.75, 0.04); o.add(new THREE.Mesh(new THREE.PlaneGeometry(big, big), flat({ map: t })), 0, 1.75, 0.075); o.b(big * 0.7, 0.05, 0.1, o.g(0xffe6b8, 1.3), 0, 1.75 + big / 2 + 0.14, 0.14); if (d.clue === 'serie') { o.r(0.7, 0.9, 0.5, o.p(0x15141f, 0.4, 0.3), 0, 0.45, 0.35); o.add(model(SHOES[0], 1.6), 0, 0.91, 0.35, 0.7); } }
      if (d.type === 'color') { const c = canvasOf(128, 128), t = tex(c); crates.push({ d, c, t }); const col = COLORS[d.color][1]; o.b(0.9, 0.9, 0.9, o.p(new THREE.Color(col).getHex(), 0.75), 0, 0.45, 0); for (const s of [-0.42, 0.42]) { o.b(0.94, 0.08, 0.94, o.p(0x2a1c12, 0.9), 0, 0.45 + s, 0); } for (const r of [0, 1, 2, 3]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), flat({ map: t })); o.add(m, Math.sin((r * Math.PI) / 2) * 0.456, 0.45, Math.cos((r * Math.PI) / 2) * 0.456, (r * Math.PI) / 2); } }
    }, parent);
    if (!parent) Object.assign(g.userData, { lv: d.lv, b: d.b, far: 26 });
  };
  for (const d of DEVICES) if (!byId[d.b].far) build(d);
  // hojas de las puertas cerradas
  for (const l of LOCKS) {
    const b = byId[l.b], ry = b.f === 's' ? 0 : Math.PI;
    locks[l.b] = k.zone((g) => { const q = at(b, l.at[0], l.at[1] + 0.17), o = local(k, g, q.x, 0, q.z, ry, b.neon), w = l.hw * 2; o.b(0.22, 0.3, 0.1, o.p(0x0c0d14, 0.4), w / 2 + 0.28, 1.3, 0.24); o.b(0.14, 0.06, 0.02, o.g(0xff3b4e, 1.8), w / 2 + 0.28, 1.4, 0.3); o.b(0.14, 0.1, 0.02, o.g(l.lock === 'codigo' ? 0x3f8bff : 0xffc83d, 1), w / 2 + 0.28, 1.25, 0.3); });
    Object.assign(locks[l.b].userData, { lv: 0, b: l.b, far: 30 });
  }
  return {
    lights, locks,
    forget(id, lv) { for (let i = lifts.length - 1; i >= 0; i--) if (lifts[i].d.b === id && lifts[i].d.lv === lv) lifts.splice(i, 1); },
    add(id, lv, parent) { for (const d of DEVICES) if (d.b === id && d.lv === lv) build(d, parent); },
    /** Las hojas del ascensor corren al acercarse. */
    tick(dt, p) { const w = new THREE.Vector3(); for (const l of lifts) { if (l.d.lv !== (p.lv || 0) || Math.abs(l.x - p.x) > 20 || Math.abs(l.z - p.z) > 20) continue; const want = Math.hypot(l.x - p.x, l.z - p.z) < 1.9 ? 0.66 : 0; if (Math.abs(l.a - want) < 0.003) continue; l.a += (want - l.a) * Math.min(1, dt * 5); for (const { h, s } of l.leaves) { w.setFromMatrixPosition(l.at(s * (0.373 + l.a), 0, 0.29)); h.position.copy(w); } } },
    /** Pinta las pistas con las claves de la partida: codes[b] = { code, order }. */
    setCodes(codes) {
      for (const { d, c, t } of clues) { drawClue(c, d.clue, codes[d.b].code, codes[d.b].order); t.needsUpdate = true; }
      for (const { d, c, t } of crates) { const g = c.getContext('2d'), { code, order } = codes[d.b]; g.fillStyle = COLORS[d.color][1]; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 116); g.fillStyle = '#fff'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(code[order.indexOf(d.color)], 64, 70); t.needsUpdate = true; }
    },
  };
}
