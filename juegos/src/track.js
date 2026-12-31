// Geometría de la pista en perspectiva y pulso del fondo. Sin pantalla.
const FAR = 0.3; // tamaño de una nota al aparecer al fondo (1 = en la línea de toque)

/** Centro de cada carril en la línea de toque, en % del ancho. Con cuatro, queda el hueco del boost en medio. */
export const laneX = (lane, lanes) => (lanes === 3 ? [18, 50, 82] : [10.5, 30, 70, 89.5])[lane];

/** d = distancia en el tiempo: 1 al fondo, 0 en la línea de toque, negativa al pasarla. */
export function project(x, d, hitY, vanishY) {
  const scale = 1 / (1 + d * (1 / FAR - 1));
  const round = (v) => Math.round(v * 100) / 100;
  return { x: round(50 + (x - 50) * scale), y: round(vanishY + (hitY - vanishY) * scale), scale };
}

/** La página no puede oír el vídeo de YouTube: el pulso sale de los tiempos de las notas (los de la letra). */
export function beat(notes, now) {
  let kick = 0;
  let near = 0;
  for (const n of notes) {
    if (n.time > now + 1) break;
    if (n.time < now - 1) continue;
    near++;
    if (n.time <= now) kick = Math.max(kick, Math.exp(-(now - n.time) / 0.16));
  }
  return { kick, energy: Math.min(1, near / 7) };
}
