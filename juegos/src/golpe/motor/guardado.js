// Dinero, compras, conjunto y calidad: se guardan en el navegador.
import { CONTRACTS } from '../datos/contratos.js';
import { OUTFITS } from '../datos/conjuntos.js';
import { guess, setTier, TIERS } from './equipo.js';

const KEY = 'nsound-golpe';
export let save = { cash: 0, best: 0, owned: ['pistola'], outfit: 'rayo', bag: true, finish: 'fabrica', maskStyle: 'rayo', ride: '', done: {}, quality: '' };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* sin guardado */ }
if (!save.manual || !TIERS.includes(save.quality)) save.quality = guess();
setTier(save.quality);
if (!OUTFITS[save.outfit]) save.outfit = 'rayo';
const listeners = new Set();
export const onSave = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const getSave = () => save;
export function change(patch) {
  save = { ...save, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* sin guardado */ }
  for (const f of listeners) f();
}
/** Objetos ganados en la campaña. */
export const items = () => CONTRACTS.filter((c) => c.gives && save.done[c.id]).map((c) => c.gives);
export const has = (k) => save.owned.includes(k);
