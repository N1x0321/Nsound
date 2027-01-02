// Lo único que React necesita del motor: arrancar, jugar, pausar y volver al menú.
import { detail, loadArt, loadOutfit } from '../personajes/index.js';
import { startSound, stopSound, sfx } from './sonido.js';
import { G, mode, yaw, keys, mouse, setMode, setView, stage } from './estado.js';
import { save, change, has } from './guardado.js';
import { publish } from './avisos.js';
import { onLost, renderer, createScene, resetWatch, watch, world } from './escena.js';
import { newGame, update, end } from './partida.js';
import { draw } from './dibujo.js';
import { updateHud } from './marcador.js';
import { listen } from './entrada.js';
import { floorY } from './mapa.js';
import { DEVICES, LOCKS } from '../datos/seguridad.js';
import { byId } from '../datos/edificios.js';
import { patrol } from './policia.js';
import { keep, restore, stored } from './memoria.js';
import { beat, fit } from './equipo.js';
import { dropHero, heroRoom } from './figuras.js';
import { enterLobby, leaveLobby, lobbyFrame } from './vestibulo.js';
import { tagOf } from '../datos/tienda.js';
import { hurt } from './tiros.js';

let last = 0, pulse = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000 || 0, dt = Math.min(0.05, real);
  last = now;
  if (mode === 'play') { update(dt); watch(real); if (now - pulse > 4000) { pulse = now; beat(true); } }
  if (mode === 'menu' && G?.lobby) { lobbyFrame(dt); draw(dt); }
  if (G && (mode === 'play' || mode === 'pause')) { draw(mode === 'play' ? dt : 0); if (mode === 'play') updateHud(dt); }
}
export async function boot(canvas) {
  try {
    Object.assign(detail, { hero: fit.hero, half: fit.hero < 1.5, crowd: fit.faces, kinds: fit.kinds }); heroRoom(fit.frames); await loadArt(save.outfit); publish({ progress: 0.25 });
    await createScene(canvas, (k) => publish({ progress: 0.25 + k * 0.6 }));
    listen(canvas, pause); onLost(() => keep(false));
    toMenu(); requestAnimationFrame(frame);
    window.__golpe = { world, hurt, get shotNow() { return stage.shot; }, patrol, set shot(v) { stage.shot = v; }, get G() { return G; }, get mode() { return mode; }, set yaw(v) { setView(v); }, set pitch(v) { setView(yaw, v); }, keys, mouse, floorY, DEVICES, LOCKS, byId, get save() { return save; }, renderer, end, step(secs) { for (let t = 0; t < secs && mode === 'play'; t += 1 / 30) update(1 / 30); } };
  } catch (e) {
    console.error(e);
    publish({ error: /webgl/i.test(e?.message || '') ? 'Este navegador no puede mostrar gráficos 3D (WebGL).' : `No se pudo cargar: ${e?.message || 'falta un archivo'}` });
  }
}
/** job: contrato, null para el modo libre o nada para repetir el último. */
let lastJob = null;
export function play(job, fresh = true) { if (job !== undefined) lastJob = job; startSound(); leaveLobby(); newGame(lastJob, { fresh }); resetWatch(); setMode('play'); publish({ screen: 'play', hud: null, panel: null, result: null }); }
/** Sigue la partida guardada donde la dejaste. */
export function resume() { const s = stored(); if (!s) return; play(s.job, false); restore(s); }
export function toMenu() { beat(false); enterLobby(); setMode('menu'); stopSound(); publish({ screen: 'menu', panel: null }); }
export function pause(on) {
  if (mode !== (on ? 'play' : 'pause')) return;
  setMode(on ? 'pause' : 'play'); publish({ screen: on ? 'pause' : 'play' });
  mouse.down = false; for (const k in keys) keys[k] = false;
  if (on) { beat(false); keep(false); stopSound(); document.exitPointerLock?.(); } else startSound();
}
/** Cambia de conjunto: primero carga su hoja y después lo pone. */
export async function wear(outfit) { await loadOutfit(outfit); dropHero(); change({ outfit }); }
/** Compra una pieza de la tienda y, si es de elegir una, se la pone. */
export function buy(shop, id) {
  const it = shop.items[id], tag = tagOf(shop, id), mine = !it.price || has(tag); if (!mine && save.cash < it.price) return false;
  change({ ...(mine ? {} : { cash: save.cash - it.price, owned: [...save.owned, tag] }), ...(shop.pick ? { [shop.pick]: shop.pick === 'ride' && save.ride === id ? '' : id } : {}) }); if (shop.pick === 'finish' || shop.pick === 'maskStyle') dropHero(); sfx(mine ? 'recargar' : 'botin'); return true;
}
