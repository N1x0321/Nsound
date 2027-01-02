// Los locales: muros, techos, fachadas, pared protagonista y puertas.
import * as THREE from 'three';
import { S, TALL } from '../datos/ciudad.js';
import { BUILDINGS, byId } from '../datos/edificios.js';
import { buildWalls } from '../datos/muros.js';
import { tex, flat, TILE, sign } from './texturas.js';
import { images } from './imagenes.js';

export function buildShops(k) {
  const { scene, light, halo, lam, plain, glow, put, mtx, box, cyl, piece, M } = k;
  const doors = [];
  const walls = buildWalls();
  for (const w of walls) {
    const cx = w.x + w.w / 2, cz = w.z + w.d / 2, b = byId[w.b];
    if (w.fill || w.garage || w.bar) continue;
    if (w.fence) { box(w.w, 1, w.d, lam('piedra'), mtx(cx, 0.5, cz), TILE.piedra); const long = Math.max(w.w, w.d), alongX = w.w > w.d; for (let t = 0.3; t < long; t += 0.34) cyl(0.035, 0.035, 1.3, plain(0x14141c, 0.4, 0.7), mtx(alongX ? w.x + t : cx, 1.6, alongX ? cz : w.z + t), 5); box(alongX ? w.w : 0.08, 0.07, alongX ? 0.08 : w.d, plain(0x14141c, 0.4, 0.7), mtx(cx, 2.2, cz)); for (let t = 0; t <= long; t += 6) { const px = alongX ? w.x + Math.min(t, long - 0.3) : cx, pz = alongX ? cz : w.z + Math.min(t, long - 0.3); box(0.8, 2.4, 0.8, lam('piedra'), mtx(px, 1.2, pz), TILE.piedra); box(0.44, 0.34, 0.44, glow(0xffcf80, 0.95), mtx(px, 2.57, pz)); if (t % 12 === 0) light(px, 2.9, pz, 0xffc98a, 6); } continue; }
    if (w.glass) { const m = (M.glass ||= new THREE.MeshStandardMaterial({ color: 0x9fb8e0, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.16, depthWrite: false })); const p = new THREE.Mesh(new THREE.BoxGeometry(w.w, TALL, w.d), m); p.position.set(cx, TALL / 2, cz); scene.add(p); for (let t = 0; t <= w.w + 0.01; t += w.w / 3) box(0.12, TALL, 0.2, plain(0x1a1a22, 0.4, 0.6), mtx(w.x + t, TALL / 2, cz)); continue; }
    if (b.skin && w.l[2] === 0 && w.l[3] === 0.5) { box(w.w, w.h, Math.max(0.1, w.d - 0.2), plain(0x0d0d16, 0.9), mtx(...[cx, w.h / 2, cz + (b.f === 's' ? -0.15 : 0.15)])); continue; }
    if (w.part && ['medallo-local', 'tokyo-local'].includes(b.feature)) { box(w.w, w.h, w.d, lam(b.wall), mtx(cx, w.h / 2, cz + (b.f === 's' ? -0.32 : 0.32)), TILE[b.wall]); continue; }
    const cut = w.l[2] === 0.1 && b.skin ? 0.5 : 0; box(w.w, w.h, w.d - cut, lam(b.wall), mtx(cx, w.h / 2, cz + (b.f === 's' ? -cut : cut) / 2), TILE[b.wall]);
  }
  for (const b of BUILDINGS) {
    const g = new THREE.Group(); g.position.set(b.cx, 0, b.cz); g.rotation.y = b.f === 's' ? 0 : Math.PI; scene.add(g);
    const L = (x, d) => { const s = b.f === 's' ? 1 : -1; return [b.cx + x * s, b.cz - d * s]; }, ry = g.rotation.y, tall = b.tall || TALL, neon = glow(b.neon, 1.6);
    const at3 = (x, y, d, r = 0) => { const [X, Z] = L(x, d); return mtx(X, y, Z, ry + r); };
    // techo con tubos de luz
    const roof = (d0, d1, y) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(b.hw * 2, d1 - d0).rotateX(Math.PI / 2), plain(0x17161f, 0.9)); c.position.set(0, y, -(d0 + d1) / 2); g.add(c); };
    const high = b.id === 'hq' ? 8.7 : 0;
    roof(0, high || b.d, tall);
    if (high) { roof(high, b.d, 6.3); const hh = 6.3 - tall, y = tall + hh / 2; for (const x of [-b.in - 0.2, b.in + 0.2]) box(0.4, hh, b.d - high, lam(b.wall), at3(x, y, (b.d + high) / 2), TILE[b.wall]); box(b.in * 2, hh, 0.3, lam(b.wall), at3(0, y, high), TILE[b.wall]); for (const x of [-4.4, 0, 4.4]) for (const r of [-0.45, 0.45]) box(3.2, 0.07, 0.14, glow(0xffffff, 1.2), at3(x, 6.15, 11.8, r)); for (const d of [10, 12, 14]) box(b.in * 2, 0.16, 0.16, plain(0x22222c, 0.5, 0.6), at3(0, 5.9, d)); }
    for (const [d0, d1] of [[0.9, high || b.part || b.d], ...(b.door ? [[b.part + 0.6, b.d]] : [])]) for (const x of [-b.in * 0.55, 0, b.in * 0.55]) { const d = (d0 + d1) / 2; box(2.6, 0.06, 0.12, glow(0xffffff, 1.15), at3(x, tall - 0.06, d, x ? 0.5 * Math.sign(x) : 0)); if (x === 0 || b.hw > 12) { const [X, Z] = L(x, d); light(X, tall - 0.6, Z, new THREE.Color(0xffe6d0).lerp(new THREE.Color(b.neon), 0.3), b.hw > 12 ? 60 : 26); } }
    // tiras de neón en el encuentro con el techo y el suelo
    for (const x of [-b.in + 0.03, b.in - 0.03]) { box(0.05, 0.07, b.d - 1, neon, at3(x, tall - 0.2, b.d / 2)); box(0.05, 0.05, b.d - 1, neon, at3(x, 0.08, b.d / 2)); }
    if (b.part && !high) box(b.in * 2, 0.06, 0.05, neon, at3(0, tall - 0.2, b.part - 0.03));
    box(b.in * 2, 0.06, 0.05, neon, at3(0, tall - 0.2, b.d - 0.44));
    // pared protagonista
    const feat = (name, x, y, d, hue) => { const m = piece(name, hue); m.position.set(x, y, -d); g.add(m); return m; };
    const mural = (name, x, d, w, u0, u1, v0, v1) => { const t = tex(images.get(name)); t.repeat.set(u1 - u0, v1 - v0); t.offset.set(u0, v0); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, TALL - 0.25), flat({ map: t })); p.position.set(x, (TALL - 0.25) / 2, -d); g.add(p); };
    if (/-local$/.test(b.feature || '')) { feat(b.feature, 0, 0, b.part); box(18.4, tall - 3.36, 0.3, lam('concreto'), at3(0, (tall + 3.36) / 2, b.part - 0.1), 4); box(18.4, 0.08, 0.1, glow(0xffffff, 1.3), at3(0, 3.4, b.part - 0.3)); }
    if (b.feature === 'hq-pared') { const m = feat(b.feature, 0, 0.02, b.part - 0.2); m.scale.x = 1.06; }
    if (b.feature === 'cuarto-pared') { const m = feat(b.feature, -1.4, 0, b.part - 0.42); m.scale.y = 1.04; }
    if (/club-fondo$/.test(b.feature || '')) { mural(b.feature, -1.2, b.part - 0.06, 16, 0.07, 0.9, 0.02, 0.82); }
    if (b.feature === 'ventanal') { mural('cielo', 1.2, b.part - 0.06, 16, 0.02, 0.98, 0, 0.56); for (let i = 0; i <= 6; i++) box(0.12, TALL - 0.2, 0.14, plain(0x15151d, 0.4, 0.6), at3(-6.8 + i * 2.667, (TALL - 0.2) / 2, b.part - 0.1)); for (const y of [0.12, 2.9]) box(16, 0.14, 0.14, plain(0x15151d, 0.4, 0.6), at3(1.2, y, b.part - 0.1)); }
    const picture = (name, x, y, d, w, h, r = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat({ map: tex(images.get(name)) })); p.position.set(x, y, -d); p.rotation.y = r; g.add(p); };
    if (b.feature === 'tenis') for (const x of [-7.4, -4.5, -1.6, 1.3]) picture('tenis', x, 1.95, b.part - 0.04, 2.8, 3.3);
    if (b.feature === 'logo-esmeralda') for (const x of [-3, ]) picture('logo-esmeralda', x, 1.95, b.part - 0.04, 3.6, 3.6);
    for (const x of [-1, 1]) if (b.skin && b.part > 6) picture(b.id === 'joyeria' ? 'logo-esmeralda' : 'logo-n', x * (b.in - 0.04), 2.1, 4.4, 2, 2, (-x * Math.PI) / 2);
    // puerta del ascensor de los fondos: se abre al acercarse
    if (b.door && b.door[1] < 1) { const t = tex(images.get('puerta')); for (const s of [-1, 1]) { const q = t.clone(); q.repeat.x = 0.5; q.offset.x = s < 0 ? 0 : 0.5; q.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 2.7), flat({ map: q, side: THREE.DoubleSide })); p.position.set(b.door[0] + s * 0.48, 1.35, -b.part - 0.14); g.add(p); const [X, Z] = L(b.door[0], b.part); doors.push({ p, s, x0: p.position.x, x: X, z: Z }); } if (!/-local$/.test(b.feature || '')) { for (const s of [-1, 1]) box(0.16, 2.8, 0.5, plain(0xb98a45, 0.35, 0.8), at3(b.door[0] + s * 1.02, 1.4, b.part + 0.15)); } box(2.2, tall - 2.72, 0.42, lam(b.wall), at3(b.door[0], (tall + 2.72) / 2, b.part + 0.2), TILE[b.wall]); }
    // volumen de arriba y fachada
    if (b.skin) {
      let y = 0; const hue = b.hue || 0; const bands = { base: 0, medio: 5.28, club: 8.42, rotulo: 12.62 }, tops = { base: 5.28, medio: 3.14, club: 4.2, rotulo: 1.5 };
      const total = b.stack.filter((s) => s !== 'rotulo').reduce((a, s) => a + tops[s], 0) * S;
      for (const s of b.stack) { const names2 = s === 'base' || s === 'rotulo' ? [`${b.skin}-${s}`] : [`${b.skin}-${s}`, `${b.skin}-${s}-fondo`]; for (const n of names2) { const m = piece(n, hue); m.position.set(0, y - bands[s] * S, 0.0); g.add(m); } y += tops[s] * S; }
      if (b.sign) { const m = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 2.24), flat({ map: sign(b.sign, b.neon) })); m.position.set(0, 5.2, 0.34); g.add(m); }
      box(0.3, total - tall, b.d, lam('ventanas'), at3(-b.hw + 0.15, (total + tall) / 2, b.d / 2), TILE.ventanas); box(0.3, total - tall, b.d, lam('ventanas'), at3(b.hw - 0.15, (total + tall) / 2, b.d / 2), TILE.ventanas); box(b.hw * 2, total, 0.3, lam('ventanas'), at3(0, total / 2, b.d + 0.1), TILE.ventanas); box(b.hw * 2, 0.3, b.d, plain(0x1a1924, 0.9), at3(0, total, b.d / 2)); if (!high) box(b.hw * 2 - 0.6, 0.2, b.d - 0.6, plain(0x15141d, 0.95), at3(0, tall + 0.14, b.d / 2)); else box(b.hw * 2 - 0.6, 0.2, high - 0.5, plain(0x15141d, 0.95), at3(0, tall + 0.14, high / 2));
      box(b.hw * 2 - 0.8, total - tall, 0.2, plain(0x100f18, 0.95), at3(0, (total + tall) / 2, 8.5));
      for (const x of [-5, 5]) { const [X, Z] = L(x, -2.4); light(X, 3.4, Z, new THREE.Color(0xffffff).lerp(new THREE.Color(b.neon), 0.6), 19); }
      halo(0, 5.2, 1.2, b.neon, 15, g, 0.16);
      // alfombra con postes dorados
      const gold = plain(0xd9a84a, 0.25, 0.9), rope = plain(0x9c1a26, 0.7);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const d = -1 - i * 1.5; cyl(0.05, 0.05, 1, gold, at3(s * 1.75, 0.5, d), 10); cyl(0.2, 0.22, 0.06, gold, at3(s * 1.75, 0.03, d), 16); put(new THREE.SphereGeometry(0.09, 12, 8), gold, at3(s * 1.75, 1.05, d)); if (i < 2) put(new THREE.TorusGeometry(0.9, 0.03, 6, 12, 1.97).rotateZ(Math.PI + 0.585).rotateY(Math.PI / 2), rope, at3(s * 1.75, 1.62, d - 0.75)); }
    }
  }
  return { walls, doors };
}
