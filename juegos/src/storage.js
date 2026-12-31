// Récords en el propio móvil. Si el navegador no deja guardar, el juego sigue igual.
const KEY = 'atrapa.recent';

export function loadRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveScore(id, name, score) {
  const list = loadRecent();
  const best = Math.max(score, list.find((r) => r.id === id)?.best ?? 0);
  try {
    localStorage.setItem(KEY, JSON.stringify([{ id, name, best }, ...list.filter((r) => r.id !== id)].slice(0, 8)));
  } catch { /* sin almacenamiento */ }
  return best;
}

// Ajuste de letra de cada canción
const SYNC = 'atrapa.sync.';

export function loadOffset(id) {
  try {
    return Number(localStorage.getItem(SYNC + id)) || 0;
  } catch {
    return 0;
  }
}

export function saveOffset(id, seconds) {
  try {
    localStorage.setItem(SYNC + id, String(seconds));
  } catch { /* sin almacenamiento */ }
}
