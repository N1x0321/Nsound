// Qué aparato es y cuánto puede: decide los gráficos solo y recuerda si la última vez se quedó sin memoria.
const nav = typeof navigator === 'undefined' ? {} : navigator, scr = typeof screen === 'undefined' ? { width: 1920, height: 1080 } : screen, LIFE = 'nsound-golpe-vivo', FELL = 'nsound-golpe-caidas';
const store = (f, d) => { try { return f(); } catch { return d; } };
export const TIERS = ['minima', 'baja', 'alta'];
export const TIER_NAME = { minima: 'ligeros', baja: 'medios', alta: 'altos' };
const ipad = /Mac/.test(nav.platform || '') && nav.maxTouchPoints > 1, apple = /iPhone|iPod|iPad/.test(nav.userAgent || '') || ipad;
/** Móvil o tableta, aunque lleve teclado o se haga pasar por ordenador. */
export const mobile = apple || /Android|Mobile|Tablet/i.test(nav.userAgent || '') || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && Math.min(scr.width, scr.height) < 1000);
/** La última partida se cortó sin cerrar la página: casi siempre, falta de memoria. */
export const crashed = store(() => { const t = +localStorage.getItem(LIFE); localStorage.removeItem(LIFE); return !!t && Date.now() - t < 6 * 3600e3; }, false);
export const falls = store(() => { const n = (+localStorage.getItem(FELL) || 0) + (crashed ? 1 : 0); localStorage.setItem(FELL, n); return n; }, 0);
/** Nivel que le toca a este aparato, según lo que cuenta de sí mismo. */
export function guess() {
  // el iPhone no dice su memoria ni sus núcleos de verdad: se mira el tamaño de pantalla
  const mem = nav.deviceMemory || 0, cores = nav.hardwareConcurrency || 4, short = Math.min(scr.width, scr.height), old = apple && !ipad && short < 390; let n = mobile ? 1 : 2;
  if (mobile && (old || (mem && mem <= 3) || (!apple && cores <= 4))) n = 0; if (!mobile && mem && mem <= 4 && cores <= 4) n = 1;
  return TIERS[Math.max(0, n - Math.min(2, falls))];
}
/** Latido mientras se juega: si desaparece la página sin despedirse, la próxima vez se sabrá. */
export const beat = (on) => store(() => { if (on) localStorage.setItem(LIFE, Date.now()); else localStorage.removeItem(LIFE); });
if (typeof addEventListener !== 'undefined') { addEventListener('pagehide', () => beat(false)); if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) beat(false); }); }
/** Presupuesto de cada nivel. Distancias en metros; `keep` es hasta dónde se conserva lo ya construido. */
const BUDGET = {
  alta: { ratio: 1.5, range: 1, rooms: 95, roomsKeep: 190, homes: 205, homesKeep: 300, uppers: 4, cars: 5, models: 8, traffic: 15, walkers: 26, crowd: 1, surface: 512, sign: 1, floor: 20, city: 2, plan: 2, atlas: 1, idle: 120, paths: 70, hero: 2, frames: 44, faces: 1, kinds: 12 },
  baja: { ratio: 1.25, range: 0.62, rooms: 42, roomsKeep: 70, homes: 130, homesKeep: 165, uppers: 1, cars: 1, models: 2, traffic: 9, walkers: 16, crowd: 0.6, surface: 256, sign: 0.5, floor: 8, city: 1, plan: 1, atlas: 0.5, idle: 15, paths: 24, hero: 1.25, frames: 24, faces: 0.55, kinds: 6 },
  minima: { ratio: 1, range: 0.48, rooms: 30, roomsKeep: 48, homes: 95, homesKeep: 125, uppers: 1, cars: 0, models: 0, traffic: 6, walkers: 10, crowd: 0.35, surface: 128, sign: 0.5, floor: 6, city: 1, plan: 1, atlas: 0.5, idle: 10, paths: 14, hero: 1, frames: 24, faces: 0.5, kinds: 5 },
};
export let tier = 'alta';
export const fit = { ...BUDGET.alta };
export function setTier(t) { tier = BUDGET[t] ? t : 'alta'; Object.assign(fit, BUDGET[tier]); }
