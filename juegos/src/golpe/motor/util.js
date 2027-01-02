// Utilidades cortas.
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const money = (n) => '$' + Math.round(n).toLocaleString('es-CO');
export const touch = matchMedia('(pointer: coarse)').matches;
