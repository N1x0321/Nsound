// El búnker del HQ: bóveda de hormigón con costillas de acero, tuberías, ventilación, compuerta blindada y el montacoches que sube a la calle.
import * as THREE from 'three';
import { byId } from '../datos/edificios.js';
import { LIFT } from '../datos/planos.js';
import { canvasOf, flat, tex } from './texturas.js';
import { images } from './imagenes.js';
import { local } from './objetos/index.js';

const SPAN = 12, SPRING = 4.45, RISE = 2.9, LONG = [LIFT + 0.15, 31.55], RUST = 0x7a4a2c, HAZARD = 0xe0b01c;
/** Punto del arco de la bóveda: a de -1 a 1. */
const arch = (a) => { const r = (SPAN * SPAN + RISE * RISE) / (2 * RISE), t = Math.asin(SPAN / r) * a; return [Math.sin(t) * r, SPRING + RISE - r + Math.cos(t) * r, -t]; };
/** Franjas amarillas y negras a lo largo de una pieza. */
function stripes(o, len, x, y, z, { tall = 0.24, along = 'x', out = 0.02 } = {}) { const n = Math.round(len / 0.34); for (let i = 0; i < n; i++) { const s = -len / 2 + (i + 0.5) * (len / n); along === 'x' ? o.b(len / n, tall, out, o.p(i % 2 ? HAZARD : 0x15151b, 0.6), x + s, y, z) : o.b(out, tall, len / n, o.p(i % 2 ? HAZARD : 0x15151b, 0.6), x, y, z + s); } }
function stencil(text, w, h, { color = '#d8dbe6', size = 90, sub = '', bg = '' } = {}) {
  const c = canvasOf(w, h), g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${size}px "Chakra Petch", sans-serif`; g.fillText(text, w / 2, sub ? h * 0.4 : h / 2); if (sub) { g.font = `600 ${size * 0.36}px "Chakra Petch", sans-serif`; g.fillText(sub, w / 2, h * 0.78); }
  // pintura gastada
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.5; g.fillRect((i * 97) % w, (i * 61) % h, 1 + (i % 4), 1 + (i % 3)); }
  return flat({ map: tex(c), transparent: true, depthWrite: false });
}

/** Jaula del montacoches: la misma arriba y abajo. Devuelve cómo mover sus puertas y las luces del viaje. */
function cage(k, id) {
  const b = byId[id], g = new THREE.Group(); k.scene.add(g); const o = local(k, g, b.cx, 0, b.cz, Math.PI, b.neon), below = id === 'hq', moving = [], W = 4.4, H = 4.1;
  const body = k.zone((z) => {
    const q = local(k, z, b.cx, 0, b.cz, Math.PI, b.neon), plate = q.p(0x4a4f5a, 0.45, 0.75), rail = q.p(0x23262e, 0.4, 0.8), wall = q.m('chapa', 0x7a808c, 0.55, 0.4);
    q.b(W * 2, 0.06, LIFT - 0.5, plate, 0, 0.03, -(LIFT + 0.5) / 2); for (let i = 0; i < 11; i++) for (let j = 0; j < 10; j++) q.b(0.2, 0.008, 0.035, q.p(0x666c78, 0.4, 0.8), -3.9 + i * 0.78, 0.064, -1 - j * 0.82, (i + j) % 2 ? 0.78 : -0.78);
    for (const s of [-1, 1]) { stripes(q, LIFT - 0.9, s * (W - 0.3), 0.066, -(LIFT + 0.5) / 2, { along: 'z', tall: 0.012, out: 0.34 }); q.b(0.06, H, LIFT - 0.5, wall, s * (W - 0.03), H / 2, -(LIFT + 0.5) / 2); q.b(0.12, 0.5, LIFT - 0.5, q.p(0x2a2d36, 0.5, 0.6), s * (W - 0.08), 0.25, -(LIFT + 0.5) / 2); for (const d of [1, 3.1, 5.2, 7.3, 8.9]) { q.b(0.2, H, 0.22, rail, s * (W - 0.12), H / 2, -d); q.b(0.06, 0.36, 0.1, q.g(0xffc870, 1.5), s * (W - 0.26), 2.9, -d); } stripes(q, LIFT - 0.9, s * (W - 0.15), 0.62, -(LIFT + 0.5) / 2, { along: 'z', tall: 0.16 }); }
    q.b(W * 2, 0.12, LIFT - 0.5, q.p(0x1b1d24, 0.7, 0.4), 0, H + 0.06, -(LIFT + 0.5) / 2); for (const d of [2, 4.85, 7.7]) { q.b(W * 2, 0.2, 0.16, rail, 0, H - 0.1, -d); for (const x of [-2, 2]) { q.b(1.5, 0.05, 0.18, q.g(0xe8f0ff, 1.5), x, H - 0.24, -d); } }
    for (const s of [-1, 1]) for (const d of [0.42, LIFT - 0.1]) q.b(0.75, H, 0.12, rail, s * (W - 0.36), H / 2, -d);
    // mandos
    q.r(0.34, 0.5, 0.12, q.p(0x2a2d36, 0.5, 0.5), -W + 0.34, 1.35, -5.9, Math.PI / 2); q.c(0.05, 0.05, 0.03, q.g(0x3ddc84, 1.6), -W + 0.41, 1.45, -5.9, 12, 0, Math.PI / 2); q.c(0.05, 0.05, 0.03, q.g(0xff3b4e, 1.4), -W + 0.41, 1.28, -5.9, 12, 0, Math.PI / 2);
  }, g); body.userData.merged = true;
  for (const d of [3, 6.6]) { const p = o.at(0, 3.4, -d), v = new THREE.Vector3().setFromMatrixPosition(p); k.light(v.x, v.y, v.z, 0xdfe8ff, 9); }
  // luces del hueco: pasan hacia arriba o hacia abajo mientras se mueve
  const strip = new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }), bar = new THREE.BoxGeometry(0.03, 0.09, 1.5);
  for (const s of [-1, 1]) for (const d of [2.05, 4.15, 6.25, 8.1]) for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(bar, strip); o.add(m, s * (W - 0.07), 0, -d); m.userData.at = i * 2 + (d % 1); g.add(m); moving.push(m); }
  /** Persiana de la calle (abre hacia arriba) y compuerta blindada (abre a los lados). Solo una de las dos funciona en cada extremo. */
  const shutter = k.zone((z) => { const q = local(k, z, 0, 0, 0, 0), c = q.m('chapa', 0x8a5a3a, 0.7, 0.35); for (let i = 0; i < 15; i++) { q.b(7.5, 0.25, 0.07, i % 5 === 4 ? q.p(RUST, 0.8, 0.3) : c, 0, 0.14 + i * 0.28, 0); q.b(7.5, 0.03, 0.1, q.p(0x2a2420, 0.7, 0.4), 0, 0.28 + i * 0.28, 0); } q.b(7.5, 0.14, 0.14, q.p(0x1c1c22, 0.5, 0.6), 0, 0.07, 0); stripes(q, 7.4, 0, 0.3, 0.06); stripes(q, 7.4, 0, 0.3, -0.06); }); shutter.userData.merged = true; o.add(shutter, 0, 0, -0.34); g.add(shutter);
  const leaves = [-1, 1].map((s) => {
    const m = k.zone((z) => {
      const q = local(k, z, 0, 0, 0, 0), c = q.p(0x59606e, 0.42, 0.75), e = q.p(0x2b2f39, 0.45, 0.8), w = 3.66; q.b(w, H, 0.3, c, (s * w) / 2, H / 2, 0);
      for (const f of [-1, 1]) { for (const y of [0.5, 1.5, 2.6, 3.6]) q.b(w - 0.2, 0.16, 0.06, e, (s * w) / 2, y, f * 0.17); for (let i = 0; i < 4; i++) q.b(0.14, H - 0.3, 0.05, e, s * (0.3 + i * 1.02), H / 2, f * 0.165); for (let i = 0; i < 18; i++) q.c(0.035, 0.035, 0.03, q.p(0x8a92a2, 0.3, 0.9), s * (0.16 + (i % 9) * 0.42), i < 9 ? 0.5 : 3.6, f * 0.2, 8, Math.PI / 2); q.b(0.3, H, 0.02, q.p(HAZARD, 0.6), s * 0.16, H / 2, f * 0.19); for (let i = 0; i < 12; i++) q.b(0.3, 0.12, 0.022, q.p(0x15151b, 0.6), s * 0.16, 0.2 + i * 0.34, f * 0.19, 0, 0, 0.5); q.t(0.42, 0.045, q.p(0xb8242a, 0.4, 0.5), s * 1.7, 2.06, f * 0.3); for (let i = 0; i < 3; i++) q.b(0.84, 0.05, 0.04, q.p(0xb8242a, 0.4, 0.5), s * 1.7, 2.06, f * 0.3, 0, 0, (i * Math.PI) / 3); q.c(0.09, 0.09, 0.16, e, s * 1.7, 2.06, f * 0.26, 14, Math.PI / 2); }
    }); m.userData.merged = true; o.add(m, 0, 0, -(LIFT + 0.02)); g.add(m); m.userData.home = m.position.x; return { m, s };
  });
  let open = 0;
  const set = (v) => { open = v; if (below) for (const { m, s } of leaves) m.position.x = m.userData.home - s * 3.55 * v; else shutter.position.y = 3.95 * v; }; set(0);
  return { g, get open() { return open; }, set, go: (y) => { for (const m of moving) m.position.y = 0.2 + ((((m.userData.at + y) % 4) + 4) % 4) * 0.97; }, run: (on) => strip.color.set(on ? 0xffb040 : 0x5a3c12) };
}

/** Nave central: bóveda, costillas, tuberías, ventilador y señales. */
function nave(k) {
  const b = byId.hq, spin = [], g = k.zone((z) => {
    const o = local(k, z, b.cx, 0, b.cz, Math.PI, b.neon), [d0, d1] = LONG, len = d1 - d0, mid = (d0 + d1) / 2, conc = o.m('concreto', 0x8e8e9a, 0.9), rib = o.p(0x2c3039, 0.45, 0.75), N = 14;
    // bóveda por dovelas y costillas de acero atornilladas
    for (let i = 0; i < N; i++) { const [x0, y0] = arch(-1 + (2 * i) / N), [x1, y1] = arch(-1 + (2 * (i + 1)) / N), w = Math.hypot(x1 - x0, y1 - y0), r = Math.atan2(y1 - y0, x1 - x0), m = new THREE.BoxGeometry(w + 0.04, 0.16, len); o.put(m, conc, o.at((x0 + x1) / 2, (y0 + y1) / 2 + 0.08, -mid, 0, 0, r)); for (let d = d0 + 0.5; d < d1; d += 2.75) { o.put(new THREE.BoxGeometry(w + 0.06, 0.3, 0.1), rib, o.at((x0 + x1) / 2, (y0 + y1) / 2 - 0.14, -d, 0, 0, r)); o.put(new THREE.BoxGeometry(w + 0.06, 0.05, 0.34), rib, o.at((x0 + x1) / 2, (y0 + y1) / 2 - 0.3, -d, 0, 0, r)); } }
    for (let d = d0 + 0.5; d < d1; d += 2.75) for (const s of [-1, 1]) { o.b(0.34, SPRING, 0.34, rib, s * (SPAN - 0.2), SPRING / 2, -d); o.b(0.5, 0.16, 0.5, rib, s * (SPAN - 0.2), 0.08, -d); o.b(0.05, 1.5, 0.06, o.g(s < 0 ? 0x4a7bff : 0xff3b56, 1.7), s * (SPAN - 0.39), 2.9, -d); }
    // testeros por encima de las paredes
    for (const [d, q] of [[d0 - 0.02, 1], [d1 + 0.02, -1]]) { o.b(SPAN * 2, 3.4, 0.16, conc, 0, SPRING + 1.55, -d - q * -0.1); }
    // tubos de luz colgados, a lo largo
    for (const x of [-5.4, 0, 5.4]) for (let d = d0 + 1.9; d < d1 - 1; d += 5.5) { const y = x ? 5.35 : 6.35; o.b(0.34, 0.1, 3.4, o.p(0x22252d, 0.5, 0.6), x, y, -d - 1); for (const a of [-0.08, 0.08]) o.b(0.05, 0.04, 3.2, o.g(0xe8f0ff, 1.55), x + a, y - 0.07, -d - 1); for (const a of [-1.3, 1.3]) o.b(0.02, 1.2, 0.02, o.p(0x15161b), x, y + 0.62, -d - 1 + a); }
    for (const x of [-5.6, 5.6]) for (let d = d0 + 3; d < d1; d += 5.4) { const p = new THREE.Vector3().setFromMatrixPosition(o.at(x, 4.5, -d)); k.light(p.x, p.y, p.z, 0xe4ebff, 24); }
    // tuberías y bandejas de cables
    [[0xa8323a, 0.11, 4.05], [0x3f6fa8, 0.08, 3.78], [0x8a8f9a, 0.15, 4.42]].forEach(([c, r, y], i) => { for (const s of [-1, 1]) { o.put(new THREE.CylinderGeometry(r, r, len, 12).rotateX(Math.PI / 2), o.p(c, 0.45, 0.55), o.at(s * (SPAN - 0.55 - i * 0.12), y, -mid)); for (let d = d0 + 1.8; d < d1; d += 2.75) o.put(new THREE.TorusGeometry(r + 0.03, 0.025, 6, 14), o.p(0x23262e, 0.5, 0.7), o.at(s * (SPAN - 0.55 - i * 0.12), y, -d)); } });
    for (const [s, d] of [[-1, 13], [1, 19], [-1, 24.4]]) { o.t(0.17, 0.03, o.p(0xc8242c, 0.45, 0.4), s * (SPAN - 0.95), 4.05, -d); o.c(0.025, 0.025, 0.3, o.p(0x8a8f9a, 0.4, 0.8), s * (SPAN - 0.75), 4.05, -d, 8, 0, Math.PI / 2); }
    // conducto grande de ventilación con rejillas
    o.put(new THREE.CylinderGeometry(0.42, 0.42, len - 1, 20).rotateX(Math.PI / 2), o.m('chapa', 0xa4a8b2, 0.45, 0.6), o.at(-8.2, 5.25, -mid)); for (let d = d0 + 1.5; d < d1 - 1; d += 2.2) { o.put(new THREE.TorusGeometry(0.43, 0.03, 6, 20), o.p(0x6a707c, 0.4, 0.7), o.at(-8.2, 5.25, -d)); if (Math.round(d) % 2) o.b(0.5, 0.03, 0.7, o.p(0x15161b, 0.8), -8.2, 4.82, -d - 0.9); }
    // marcas en el suelo: plazas, flechas y zona de maniobra
    const line = o.p(0xd8d4c8, 0.7), y = 0.03; for (const s of [-1, 1]) for (const d of [11.3, 17.5]) o.b(5.4, 0.006, 0.09, line, s * 7.6, y, -d); for (const s of [-1, 1]) o.b(0.09, 0.006, 6.3, line, s * 10.3, y, -14.4); stripes(o, 7.4, 0, y, -(LIFT + 0.75), { tall: 0.006, out: 0.9 });
    for (const d of [11.4, 12.8]) for (const s of [-1, 1]) o.b(0.9, 0.006, 0.2, o.p(HAZARD, 0.6), s * 0.3, y, -d, s * 0.8);
    // marco de la compuerta con su semáforo y la salida bien indicada
    for (const s of [-1, 1]) { o.b(0.8, 4.5, 0.5, rib, s * 4, 2.25, -(LIFT + 0.3)); o.b(0.2, 4.2, 0.03, o.p(HAZARD, 0.6), s * 3.74, 2.1, -(LIFT + 0.56)); for (let i = 0; i < 12; i++) o.b(0.2, 0.12, 0.034, o.p(0x15151b, 0.6), s * 3.74, 0.2 + i * 0.35, -(LIFT + 0.56), 0, 0, 0.5); }
    o.b(8.8, 0.6, 0.6, rib, 0, 4.42, -(LIFT + 0.3)); o.b(3.2, 0.5, 0.1, o.p(0x0c0d12, 0.5), 0, 4.42, -(LIFT + 0.64));
    const sign = (mat, w, h, x, yy, d, r = Math.PI) => o.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), x, yy, -d, r);
    sign(stencil('SALIDA ↑ CALLE', 768, 120, { color: '#6dffa8', size: 76 }), 3.1, 0.48, 0, 4.42, LIFT + 0.7); sign(stencil('−4', 512, 400, { size: 300, sub: 'NIVEL' }), 2.3, 1.8, -7.3, 3.1, LIFT + 0.2); sign(stencil('NSOUND HQ', 900, 200, { size: 120, sub: 'REFUGIO PRIVADO · ACCESO RESTRINGIDO' }), 4.2, 0.93, 8, 3.5, LIFT + 0.2);
    const logo = o.add(new THREE.Mesh(new THREE.CircleGeometry(0.86, 40), flat({ map: tex(images.get('logo-n')) })), 0, 5.95, -(LIFT + 0.22), Math.PI); logo.userData.merged = true;
    // ventiladores que giran en los testeros
    for (const [x, d, r] of [[-4.6, LIFT + 0.3, Math.PI], [4.6, LIFT + 0.3, Math.PI]]) { o.put(new THREE.TorusGeometry(0.85, 0.1, 8, 30), rib, o.at(x, 5.7, -d)); o.put(new THREE.CircleGeometry(0.85, 28), o.p(0x0b0c10, 1), o.at(x, 5.7, -d + 0.02, r)); const fan = new THREE.Group(), blade = o.p(0x5a606c, 0.45, 0.7); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.74, 0.03), blade); m.position.set(Math.sin(i * 1.2566) * 0.4, Math.cos(i * 1.2566) * 0.4, 0); m.rotation.set(0.35, 0, -i * 1.2566); fan.add(m); } fan.userData.merged = true; o.add(fan, x, 5.7, -d - 0.06, r); spin.push(fan); }
  }, k.scene); g.userData.merged = true;
  k.spin.push((t) => { if (g.visible) for (const f of spin) f.rotation.z = t * 2.4; });
  return g;
}

export function buildBunker(k) {
  const shell = nave(k), up = cage(k, 'acceso'), down = cage(k, 'hq'); k.light(...(() => { const b = byId.hq, a = k.mtx(b.cx, 4.6, b.cz + 29.6); return [a.elements[12], a.elements[13], a.elements[14]]; })(), 0x9fb0ff, 14);
  for (const [x, d] of [[15.3, 7.7], [17.5, 7.3]]) { const b = byId.hq, a = k.mtx(b.cx - x, 2.9, b.cz + d); k.light(a.elements[12], 2.9, a.elements[14], 0xf2f5ff, 30); }
  return { shell, up, down };
}
