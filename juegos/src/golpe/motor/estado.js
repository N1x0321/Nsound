// Estado compartido del motor. Se lee directamente y solo se cambia con estas funciones.
import { clamp } from './util.js';

export let G = null; // la partida en curso
export let mode = 'load'; // load, menu, play, pause, over
export let yaw = Math.PI, pitch = 0.16, zoom = 1;
export const keys = {};
export const mouse = { x: 0, y: 0, down: false };
export const stick = { x: 0, y: 0 };
/** Con un panel abierto el mundo sigue, pero el jugador no se mueve. */
export const setGame = (g) => { G = g; };
export const setMode = (m) => { mode = m; };
export const setView = (y, p = pitch, z = zoom) => { yaw = y; pitch = clamp(p, -0.22, 0.75); zoom = clamp(z, 0.6, 1.9); };
/** Última vez que alguien movió la cámara a mano. */
export const view = { turned: 0 };
export const turn = (dx, dy, k) => { view.turned = performance.now() / 1000; setView(yaw - dx * k, pitch + dy * k * 0.7); };
/** Cámara de escena (garaje): { pos, look } o nada para seguir al jugador. */
export const stage = { shot: null };
