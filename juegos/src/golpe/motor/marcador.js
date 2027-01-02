// Resumen de la partida para el marcador de React.
import { WEAPONS } from '../datos/armas.js';
import { money, touch } from './util.js';
import { G, mouse } from './estado.js';
import { publish } from './avisos.js';
import { gunOf } from './tiros.js';
import { packMax } from './acciones.js';
import { alive, enemy } from './gente.js';
import { byId } from '../datos/edificios.js';
import { sameLv } from './mapa.js';
import { STATIONS, radioNow } from './sonido.js';
import { carName } from './conducir.js';

let wait = 0;
const root = document.documentElement.style;
export function updateHud(dt) {
  const p = G.p;
  // lo que cambia en cada fotograma va directo al estilo; el resto, diez veces por segundo
  root.setProperty('--mx', (mouse.x + 1) * 50 + '%'); root.setProperty('--my', (1 - mouse.y) * 50 + '%');
  root.setProperty('--flash', Math.max(0, 0.55 - p.hurt));
  const busy = G.force || G.drill;
  root.setProperty('--act', G.act && !G.act.blocked && G.hold > 0 ? G.hold / G.act.time : busy ? 1 - busy.t / busy.total : 0); root.setProperty('--alt', G.act?.alt ? G.holdAlt / G.act.alt.time : 0); root.setProperty('--fade', Math.min(1, G.fade * 1.4));
  if ((wait -= dt) > 0) return;
  wait = 0.09;
  const w = WEAPONS[gunOf(p)], a = p.ammo[p.gun], act = G.act, drill = G.drill;
  publish({ hud: {
    hp: Math.max(0, p.hp), armor: (p.armor / p.maxArmor) * 100, secured: G.secured, place: G.place, mask: p.mask, phase: G.phase,
    status: G.phase === 'sigilo' ? (p.car ? 'Al volante' : p.uniform ? 'De uniforme' : p.mask ? 'Sigilo' : 'Reconocimiento') : G.phase === 'alarma' ? `Patrullas en ${Math.ceil(G.waveT)} s` : `Asalto · oleada ${G.wave}`,
    detect: G.phase === 'sigilo' ? Math.max(0, ...G.npcs.filter((n) => alive(n) && enemy(n) && sameLv(n, p)).map((n) => (n.state === 'combat' ? 1 : n.detect)), ...G.cams.filter((c) => c.alive).map((c) => c.see)) : 0,
    car: p.car ? { name: carName(p.car.car.model), kmh: Math.round(p.car.kmh || 0), gear: p.car.gear || 'N', hp: p.car.hp, radio: STATIONS[radioNow()]?.name || '', on: p.car.on } : null,
    gun: w.name, ammo: p.reload > 0 ? 'recargando…' : `${a.mag} / ${a.res}`,
    bag: p.duffel ? { type: 'bolso', text: `${p.duffel.loot} · ${money(p.duffel.value)}` } : p.pack.length ? { type: 'mochila', text: `${p.pack.length}/${packMax()} · ${money(p.pack.reduce((s, o) => s + o.value, 0))}` } : null,
    msgs: G.msgs.map((m) => m.text), zone: G.zoneT > 0 ? { name: G.zone.name, note: G.zone.note } : null, errand: G.errand ? { text: G.errand.text, t: Math.ceil(G.errand.t) } : null,
    low: p.low, alt: act?.alt ? `${touch ? '🤏' : 'T'} · ${act.alt.text}` : '',
    job: G.job ? { name: G.job.name, steps: G.job.steps.map(([, , text, opt], i) => ({ text, opt: !!opt, ok: G.steps.has(i) })) } : null,
    inv: [...[...G.cards].map((b) => `🔑 ${byId[b].name}`), ...(G.notes.length ? [`📓 ${G.notes.length} ${G.notes.length > 1 ? 'pistas' : 'pista'} (N)`] : []), ...Object.keys(G.cut).filter((b) => G.cut[b] > 0).map((b) => `🌑 ${Math.ceil(G.cut[b])} s`), ...Object.keys(G.music).filter((b) => G.music[b] > 0).map((b) => `🔊 ${Math.ceil(G.music[b])} s`)],
    act: act?.quiet ? '' : G.force ? `Forzando… ${Math.ceil(G.force.t)} s` : act ? (act.blocked ? act.text : `${touch ? 'Mantén ✋' : 'Mantén E'} · ${act.text}`) : drill ? (drill.jammed ? 'Taladro atascado' : `Taladrando… ${Math.ceil(drill.t)} s`) : '',
  } });
}
