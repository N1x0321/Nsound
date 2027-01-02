// Los locales: muros, techos, fachadas, pared protagonista y puertas.
import * as THREE from 'three';
import { S, TALL } from '../datos/ciudad.js';
import { BUILDINGS, byId, CLASSIC } from '../datos/edificios.js';
import { buildWalls } from '../datos/muros.js';
import { TILE, pane } from './texturas.js';

export function buildShops(k) {
  const { scene, light, halo, lam, plain, glow, put, mtx, box, cyl, piece, M } = k;
  const inner = Object.fromEntries(BUILDINGS.map((b) => [b.id, []])); // inner: lo que se oculta al estar dentro, arriba
  const walls = buildWalls(); let into = scene;
  /** Escaparate: zócalo, montantes, travesaño y cristal. En la bodega, chapa fija a los lados del portón. */
  const shopfront = (w, cx, cz, b) => {
    if (w.gate) { box(w.w, 4.4, 0.16, lam('chapa'), mtx(cx, 2.2, cz), 2); return; }
    const fr = plain(0x1a1a22, 0.35, 0.7), n = Math.max(1, Math.round(w.w / 1.7)); box(w.w, 0.32, 0.2, fr, mtx(cx, 0.16, cz)); box(w.w, 0.1, 0.16, fr, mtx(cx, 2.78, cz)); box(w.w, 0.14, 0.2, fr, mtx(cx, TALL - 0.07, cz)); box(w.w, 0.03, 0.05, glow(b.neon, 1.5), mtx(cx, 0.34, cz + (b.f === 's' ? 0.1 : -0.1)));
    for (let i = 0; i <= n; i++) box(0.07, TALL, 0.16, fr, mtx(w.x + (i * w.w) / n, TALL / 2, cz));
    const p = new THREE.Mesh(new THREE.BoxGeometry(w.w, TALL - 0.4, 0.02), (M.shopglass ||= pane({ color: 0xa8c0d8, roughness: 0.03, metalness: 0.6, opacity: 0.13 }))); p.position.set(cx, TALL / 2 + 0.15, cz); into.add(p);
  };
  const wall = (w) => {
    const cx = w.x + w.w / 2, cz = w.z + w.d / 2, b = byId[w.b];
    if (w.fill || w.garage || w.bar || w.lv || w.thin) return;
    if (w.shop || w.gate) { shopfront(w, cx, cz, b); return; }
    if (w.fence) { box(w.w, 1, w.d, lam('piedra'), mtx(cx, 0.5, cz), TILE.piedra); const long = Math.max(w.w, w.d), alongX = w.w > w.d; for (let t = 0.3; t < long; t += 0.34) cyl(0.035, 0.035, 1.3, plain(0x14141c, 0.4, 0.7), mtx(alongX ? w.x + t : cx, 1.6, alongX ? cz : w.z + t), 5); box(alongX ? w.w : 0.08, 0.07, alongX ? 0.08 : w.d, plain(0x14141c, 0.4, 0.7), mtx(cx, 2.2, cz)); for (let t = 0; t <= long; t += 6) { const px = alongX ? w.x + Math.min(t, long - 0.3) : cx, pz = alongX ? cz : w.z + Math.min(t, long - 0.3); box(0.8, 2.4, 0.8, lam('piedra'), mtx(px, 1.2, pz), TILE.piedra); box(0.44, 0.34, 0.44, glow(0xffcf80, 0.95), mtx(px, 2.57, pz)); if (t % 12 === 0) light(px, 2.9, pz, 0xffc98a, 6); } return; }
    if (w.glass) { const m = (M.glass ||= new THREE.MeshStandardMaterial({ color: 0x9fb8e0, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.16, depthWrite: false })); const p = new THREE.Mesh(new THREE.BoxGeometry(w.w, TALL, w.d), m); p.position.set(cx, TALL / 2, cz); into.add(p); for (let t = 0; t <= w.w + 0.01; t += w.w / 3) box(0.12, TALL, 0.2, plain(0x1a1a22, 0.4, 0.6), mtx(w.x + t, TALL / 2, cz)); return; }
    if (b.open && b.id !== 'bodega' && w.l[2] === 0 && w.l[3] === 0.5) { box(w.w, w.h, Math.max(0.1, w.d - 0.2), plain(0x0d0d16, 0.9), mtx(...[cx, w.h / 2, cz + (b.f === 's' ? -0.15 : 0.15)])); return; }
    const cut = w.l[2] === 0.1 && b.open && b.id !== 'bodega' ? 0.5 : 0; box(w.w, w.h, w.d - cut, lam(b.wall), mtx(cx, w.h / 2, cz + (b.f === 's' ? -cut : cut) / 2), TILE[b.wall]);
  };
  const shop = (b) => {
    const g = new THREE.Group(); g.position.set(b.cx, 0, b.cz); g.rotation.y = b.f === 's' ? 0 : Math.PI; into.add(g);
    const L = (x, d) => { const s = b.f === 's' ? 1 : -1; return [b.cx + x * s, b.cz - d * s]; }, ry = g.rotation.y, tall = b.tall || TALL, neon = glow(b.neon, 1.6);
    const at3 = (x, y, d, r = 0) => { const [X, Z] = L(x, d); return mtx(X, y, Z, ry + r); };
    // techo con tubos de luz
    const roof = (d0, d1, y) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(b.hw * 2, d1 - d0).rotateX(Math.PI / 2), plain(0x17161f, 0.9)); c.position.set(0, y, -(d0 + d1) / 2); g.add(c); };
    const high = b.id === 'hq' ? 8.7 : 0;
    roof(0, high || b.d, tall);
    if (high) { roof(high, b.d, 6.3); const hh = 6.3 - tall, y = tall + hh / 2; for (const x of [-b.in - 0.2, b.in + 0.2]) box(0.4, hh, b.d - high, lam(b.wall), at3(x, y, (b.d + high) / 2), TILE[b.wall]); box(b.in * 2, hh, 0.3, lam(b.wall), at3(0, y, high), TILE[b.wall]); for (const x of [-4.4, 0, 4.4]) for (const r of [-0.45, 0.45]) box(3.2, 0.07, 0.14, glow(0xffffff, 1.2), at3(x, 6.15, 11.8, r)); for (const d of [10, 12, 14]) box(b.in * 2, 0.16, 0.16, plain(0x22222c, 0.5, 0.6), at3(0, 5.9, d)); }
    if (b.id === 'bodega') for (const x of [-b.in * 0.55, 0, b.in * 0.55]) for (const d of [6, 14, 22]) { box(2.6, 0.06, 0.12, glow(0xffffff, 1.15), at3(x, tall - 0.06, d)); const [X, Z] = L(x, d); light(X, tall - 1, Z, 0xffe6d0, 44); }
    // fachada de los fondos: planta baja, media y club en relieve (las demás están en fachadas.js)
    if (b.style === 'relieve') {
      let y = 0; const bands = { base: 0, medio: 5.28, club: 8.42, rotulo: 12.62 }, tops = { base: 5.28, medio: 3.14, club: 4.2, rotulo: 1.5 };
      const total = b.stack.filter((s) => s !== 'rotulo').reduce((a, s) => a + tops[s], 0) * S;
      for (const s of b.stack) { for (const n of s === 'base' || s === 'rotulo' ? [`${b.skin}-${s}`] : [`${b.skin}-${s}`, `${b.skin}-${s}-fondo`]) { const m = piece(n); m.position.set(0, y - bands[s] * S, 0); g.add(m); if (s !== 'base') inner[b.id].push(m); } y += tops[s] * S; }
      for (const x of [-b.hw + 0.15, b.hw - 0.15]) box(0.3, total - tall, b.d, lam('ventanas'), at3(x, (total + tall) / 2, b.d / 2), TILE.ventanas);
      box(b.hw * 2, total, 0.3, lam('ventanas'), at3(0, total / 2, b.d + 0.1), TILE.ventanas); box(b.hw * 2, 0.3, b.d, plain(0x1a1924, 0.9), at3(0, total, b.d / 2));
      const back = new THREE.Mesh(new THREE.PlaneGeometry(b.hw * 2 - 0.8, total - tall), plain(0x100f18, 0.95)); back.position.set(0, (total + tall) / 2, -8.5); g.add(back); inner[b.id].push(back);
      for (const x of [-5, 5]) { const [X, Z] = L(x, -2.4); light(X, 3.4, Z, new THREE.Color(0xffffff).lerp(new THREE.Color(b.neon), 0.6), 19); }
      halo(0, 5.2, 1.2, b.neon, 15, g, 0.16);
    }
    if (b.open && b.id !== 'bodega') { const fr = plain(0x1a1a22, 0.35, 0.7); box(2.5, TALL - 2.75, 0.05, M.shoplintel ||= plain(0x23303c, 0.08, 0.5), at3(0, (TALL + 2.8) / 2, 0.21)); box(2.5, 0.1, 0.2, fr, at3(0, TALL - 0.05, 0.21)); box(2.1, 0.05, 0.08, neon, at3(0, 2.86, 0.1)); }
    if (b.open && b.id !== 'bodega') {
      // alfombra con postes dorados
      const gold = plain(0xd9a84a, 0.25, 0.9), rope = plain(0x9c1a26, 0.7);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const d = -1 - i * 1.5; cyl(0.05, 0.05, 1, gold, at3(s * 1.75, 0.5, d), 10); cyl(0.2, 0.22, 0.06, gold, at3(s * 1.75, 0.03, d), 16); put(new THREE.SphereGeometry(0.09, 12, 8), gold, at3(s * 1.75, 1.05, d)); if (i < 2) put(new THREE.TorusGeometry(0.9, 0.03, 6, 12, 1.97).rotateZ(Math.PI + 0.585).rotateY(Math.PI / 2), rope, at3(s * 1.75, 1.62, d - 0.75)); }
    }
  };
  for (const w of walls) if (!w.b || !byId[w.b].far) wall(w);
  for (const b of CLASSIC) shop(b);
  /** Un local de la ciudad nueva, en su propio grupo. */
  const raise = (b, parent) => k.zone((g) => { into = g; for (const w of walls) if (w.b === b.id) wall(w); shop(b); into = scene; }, parent);
  return { walls, inner, raise };
}
