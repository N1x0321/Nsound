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
    localStorage.setItem(KEY, JSON.stringify([{ id, name, best }, ...list.filter((r) => r.id !== id)].slice(0, 60)));
  } catch { /* sin almacenamiento */ }
  return best;
}

// Catálogo (artista) elegido en el menú
const CATALOG = 'atrapa.catalogo';

export function loadCatalog() {
  try {
    return localStorage.getItem(CATALOG) ?? 'nsound';
  } catch {
    return 'nsound';
  }
}

export function saveCatalog(id) {
  try {
    localStorage.setItem(CATALOG, id);
  } catch { /* sin almacenamiento */ }
}

// Interruptor del estilo de artista
const ART = 'atrapa.emblemas';

export function loadArt() {
  try {
    return localStorage.getItem(ART) !== 'no';
  } catch {
    return true;
  }
}

export function saveArt(on) {
  try {
    localStorage.setItem(ART, on ? 'si' : 'no');
  } catch { /* sin almacenamiento */ }
}
