// El contrato en curso: pasos, objetos necesarios y estrellas.
import { CONTRACTS } from '../datos/contratos.js';
import { byId, rectOf } from '../datos/edificios.js';
import { inside } from './reglas.js';
import { G } from './estado.js';
import { dark, say } from './gente.js';
import { items, save } from './guardado.js';

export const contract = (id) => CONTRACTS.find((c) => c.id === id);
/** Se puede jugar si el anterior está hecho y tienes lo que pide. */
export const unlocked = (c) => { const i = CONTRACTS.indexOf(c); return (i === 0 || (save.done[CONTRACTS[i - 1].id] || 0) > 0) && (c.needs || []).every((n) => items().includes(n)); };
const taken = (ids) => ids.every((id) => G.loot.find((l) => l.id === id)?.done);
const CHECK = {
  entrar: (b) => G.p.b === b || inside(rectOf(byId[b], -byId[b].hw, byId[b].hw, 0, byId[b].d), G.p.x, G.p.z),
  clave: (b) => G.hints.has(b) || G.solved.has(b), tarjeta: (b) => G.cards.has(b) || !!G.open[b], camaras: (b) => !!G.hacked[b] || dark(b),
  planta: (lv) => G.p.lv >= lv && G.p.b === G.job.b, coger: taken, asegurar: (ids) => ids.every((id) => G.safe.has(id)),
};
let wait = 0;
/** Marca los pasos cumplidos; una vez hechos, quedan hechos. */
export function updateJob(dt) {
  if (!G.job || (wait -= dt) > 0) return;
  wait = 0.25;
  G.job.steps.forEach(([kind, arg, text], i) => { if (!G.steps.has(i) && CHECK[kind](arg)) { G.steps.add(i); if (i) say(`✓ ${text}`, 3); } });
}
export const jobDone = () => !G.job || G.job.goals.every((id) => G.safe.has(id));
/** Una estrella por cumplir, otra sin alarma y otra sin muertos. */
export const stars = () => 1 + (G.phase === 'sigilo') + (G.kills === 0 && G.penalty === 0);
