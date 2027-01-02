// Resumen de la partida para el marcador de React.
import { WEAPONS } from '../datos/armas.js';
import { money, touch } from './util.js';
import { G, mouse } from './estado.js';
import { publish } from './avisos.js';
import { gunOf } from './tiros.js';
import { packMax } from './acciones.js';
import { alive, enemy } from './gente.js';

let wait = 0;
const root = document.documentElement.style;
export function updateHud(dt) {
  const p = G.p;
  // lo que cambia en cada fotograma va directo al estilo; el resto, diez veces por segundo
  root.setProperty('--mx', (mouse.x + 1) * 50 + '%'); root.setProperty('--my', (1 - mouse.y) * 50 + '%');
  root.setProperty('--flash', Math.max(0, 0.55 - p.hurt));
  root.setProperty('--act', G.act && !G.act.blocked ? G.hold / G.act.time : G.drill ? 1 - G.drill.t / G.drill.total : 0);
  if ((wait -= dt) > 0) return;
  wait = 0.09;
  const w = WEAPONS[gunOf(p)], a = p.ammo[p.gun], act = G.act, drill = G.drill;
  publish({ hud: {
    hp: Math.max(0, p.hp), armor: (p.armor / p.maxArmor) * 100, secured: G.secured, place: G.place, mask: p.mask, phase: G.phase,
    status: G.phase === 'sigilo' ? (p.mask ? 'Sigilo' : 'Reconocimiento') : G.phase === 'alarma' ? `Patrullas en ${Math.ceil(G.waveT)} s` : `Asalto · oleada ${G.wave}`,
    detect: G.phase === 'sigilo' ? Math.max(0, ...G.npcs.filter((n) => alive(n) && enemy(n)).map((n) => (n.state === 'combat' ? 1 : n.detect)), ...G.cams.filter((c) => c.alive).map((c) => c.see)) : 0,
    gun: w.name, ammo: p.reload > 0 ? 'recargando…' : `${a.mag} / ${a.res}`,
    bag: p.duffel ? { type: 'bolso', text: `${p.duffel.loot} · ${money(p.duffel.value)}` } : p.pack.length ? { type: 'mochila', text: `${p.pack.length}/${packMax()} · ${money(p.pack.reduce((s, o) => s + o.value, 0))}` } : null,
    msgs: G.msgs.map((m) => m.text),
    act: act ? (act.blocked ? act.text : `${touch ? 'Mantén ✋' : 'Mantén E'} · ${act.text}`) : drill ? (drill.jammed ? 'Taladro atascado' : `Taladrando… ${Math.ceil(drill.t)} s`) : '',
  } });
}
