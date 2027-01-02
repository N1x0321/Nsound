// Índice por cuadros de 12 m: con miles de paredes, cada consulta mira solo las de alrededor.
const SIDE = 12;
let turn = 0;
export class Hash {
  constructor(list = []) { this.cells = new Map(); for (const s of list) this.add(s); }
  each(x0, z0, x1, z1, f) { for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) for (let j = Math.floor(z0 / SIDE); j <= Math.floor(z1 / SIDE); j++) f(i * 8192 + j); }
  add(s) { this.each(s.x, s.z, s.x + (s.w || 0), s.z + (s.d || 0), (k) => { const c = this.cells.get(k); if (c) c.push(s); else this.cells.set(k, [s]); }); }
  /** Lo que toca un rectángulo, sin repetir. */
  in(x0, z0, x1, z1) {
    const out = [], t = ++turn;
    this.each(x0, z0, x1, z1, (k) => { const c = this.cells.get(k); if (c) for (const s of c) if (s.seen !== t && s.x <= x1 && s.x + (s.w || 0) >= x0 && s.z <= z1 && s.z + (s.d || 0) >= z0) { s.seen = t; out.push(s); } });
    return out;
  }
  around(o, r) { return this.in(o.x - r, o.z - r, o.x + r, o.z + r); }
}
