// Geometría de la pista en perspectiva y pulso del fondo. Sin pantalla.
export const FAR = 0.24; // tamaño de una nota al aparecer al fondo (1 = en la línea de toque)
export const HIT = 0.86; // altura de la línea de toque dentro del fondo
const ART = 1004 / 1080; // alto del fondo respecto a su ancho

/** Centro de cada carril en la línea de toque (0-1 del ancho). Con cuatro, queda el hueco del boost en medio. */
export const laneX = (lane, lanes) => ({ 3: [0.18, 0.5, 0.82], 4: [0.132, 0.311, 0.689, 0.868], 5: [0.1, 0.3, 0.5, 0.7, 0.9] })[lanes]?.[lane];
export const LANE_COLORS = ['#ff2d4b', '#1f9bff', '#2fe06a', '#ffb91f', '#b04dff'];

/** Encaja el fondo en el hueco que haya sin deformarlo apenas. Lo que sobre o falte va por arriba, o por abajo si interesa el título. */
export function fit(width, height, theme, fromTop = false) {
  const natural = width * ART;
  if (height / natural < 0.62) { // hueco apaisado, bajo el vídeo: solo la carretera, desde donde nacen las notas
    const top = theme.fuga + FAR * (HIT - theme.fuga) - 0.02;
    const stretch = fromTop ? Math.min(1 - top, height / natural / 0.72) : 1 - top;
    return { top, stretch, hit: (HIT - top) / stretch, vanish: (theme.fuga - top) / stretch };
  }
  const stretch = height / (natural * Math.min(1.16, Math.max(0.84, height / natural)));
  const top = fromTop ? 0 : 1 - stretch;
  return { top, stretch, hit: (HIT - top) / stretch, vanish: (theme.fuga - top) / stretch };
}

/** d = distancia en el tiempo: 1 al fondo, 0 en la línea de toque, negativa al pasarla. */
export function project(x, d, hit, vanish) {
  const scale = 1 / (1 + d * (1 / FAR - 1));
  return { x: 0.5 + (x - 0.5) * scale, y: vanish + (hit - vanish) * scale, scale };
}

/** La página no puede oír el vídeo de YouTube: el pulso sale de los tiempos de las notas (los de la letra). */
export function beat(notes, now) {
  let last = null;
  let near = 0;
  for (const n of notes) {
    if (n.time > now + 1) break;
    if (n.time <= now) last = n;
    if (n.time >= now - 1) near++;
  }
  const since = last ? now - last.time : 9;
  return { since, kick: Math.exp(-since / 0.16), side: last ? (last.lane % 2 ? 1 : -1) : 1, energy: Math.min(1, near / 7) };
}
