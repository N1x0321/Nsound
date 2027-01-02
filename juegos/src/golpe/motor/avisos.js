// Puente con React: el motor publica lo que pasa y las pantallas lo pintan.
let snap = { screen: 'load', progress: 0, error: '', hud: null, panel: null, result: null };
const listeners = new Set();
export const getSnap = () => snap;
export const onSnap = (f) => { listeners.add(f); return () => listeners.delete(f); };
export function publish(patch) { snap = { ...snap, ...patch }; for (const f of listeners) f(); }
