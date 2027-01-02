// Teclado y ratón. Los botones táctiles son de React y llaman a press().
import { audio, radio, radioNow } from './sonido.js';
import { clamp } from './util.js';
import { G, mode, yaw, keys, mouse, stick, setView, turn, pitch, zoom } from './estado.js';
import { reload, swap } from './tiros.js';
import { shout, toggleMask, crouch } from './acciones.js';
import { closePanel, notebook, openPanel } from './entorno.js';
import { say } from './gente.js';

/** Acciones con nombre, para teclas y botones por igual. */
export const ACTIONS = {
  fire: (on) => { mouse.down = on; }, use: (on) => { keys.KeyE = on; },
  alt: (on) => { keys.KeyT = on; }, low: (on) => on && crouch(), notes: (on) => on && notebook(), map: (on) => on && openPanel({ type: 'plano' }),
  mask: (on) => on && toggleMask(), reload: (on) => on && (G.p.car ? tune() : reload()), shout: (on) => on && shout(), swap: (on) => on && (G.p.car ? tune() : swap(G.p.gun + 1)), mute: (on) => { if (on) audio.muted = !audio.muted; },
};
const tune = () => { const n = radio(radioNow() + 1); say(n ? `📻 ${n}` : 'Radio apagada', 2); };
export const press = (name, on) => { if (mode === 'play' || !on) ACTIONS[name](on); };
const KEYS = { KeyG: 'mask', KeyR: 'reload', KeyF: 'shout', KeyM: 'map', KeyK: 'mute', KeyX: 'low', KeyN: 'notes' };

export function listen(view, pause) {
  addEventListener('keydown', (e) => {
    if (e.code.startsWith('Arrow') || e.code === 'Space') { if (mode === 'play') e.preventDefault(); }
    if (G?.panel) { if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'KeyN' || e.code === 'KeyM') { if (!e.repeat) closePanel(); } return; }
    if (e.code === 'Escape' || e.code === 'KeyP') return pause(mode === 'play');
    if (mode !== 'play') return;
    keys[e.code] = true;
    if (e.repeat) return;
    if (KEYS[e.code]) press(KEYS[e.code], true);
    if (/^Digit[1-6]$/.test(e.code) && +e.code[5] <= G.p.guns.length) swap(+e.code[5] - 1);
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => pause(true));

  const locked = () => document.pointerLockElement === view;
  let dragging = false, wasLocked = false;
  document.addEventListener('pointerlockchange', () => { if (!locked() && wasLocked && !G?.panel) pause(true); wasLocked = locked(); if (wasLocked) mouse.x = mouse.y = 0; });
  view.addEventListener('contextmenu', (e) => e.preventDefault());
  view.addEventListener('wheel', (e) => { if (mode === 'play') setView(yaw, pitch, zoom + Math.sign(e.deltaY) * 0.1); }, { passive: true });

  // táctil: palanca a la izquierda, girar arrastrando a la derecha
  const drags = new Map();
  view.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || G.panel) return;
    if (e.pointerType === 'touch') { drags.set(e.pointerId, { x: e.clientX, y: e.clientY, move: e.clientX < innerWidth * 0.45 }); return; }
    if (e.button === 2) { dragging = true; return; }
    if (!locked()) { try { view.requestPointerLock()?.catch?.(() => {}); } catch { /* sin bloqueo de ratón */ } }
    mouse.down = true;
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      const d = drags.get(e.pointerId);
      if (!d) return;
      if (d.move) { stick.x = clamp((e.clientX - d.x) / 55, -1, 1); stick.y = clamp((e.clientY - d.y) / 55, -1, 1); } else { turn(e.clientX - d.x, e.clientY - d.y, 0.007); d.x = e.clientX; d.y = e.clientY; }
      return;
    }
    if (locked()) { turn(e.movementX, e.movementY, 0.0026); return; }
    if (dragging) turn(e.movementX, e.movementY, 0.005);
    mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = 1 - (e.clientY / innerHeight) * 2;
  });
  const drop = (e) => {
    if (e.pointerType === 'touch') { if (drags.get(e.pointerId)?.move) stick.x = stick.y = 0; drags.delete(e.pointerId); return; }
    if (e.button === 2) dragging = false; else mouse.down = false;
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
}
