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

/** Guarda lo mejor de cada canción, modo y nivel: puntos y parte acertada (0-1), de la que salen las estrellas. */
export function saveScore(id, name, score, hit = 0) {
  const list = loadRecent();
  const before = list.find((r) => r.id === id);
  const best = Math.max(score, before?.best ?? 0);
  const ratio = Math.max(hit, before?.ratio ?? 0);
  try {
    localStorage.setItem(KEY, JSON.stringify([{ id, name, best, ratio }, ...list.filter((r) => r.id !== id)].slice(0, 1500)));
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

// «Escribe la letra»: con el teclado propio o con el del juego
const KEYS = 'atrapa.teclado';

export function loadOwnKeys() {
  try {
    return localStorage.getItem(KEYS) !== 'juego';
  } catch {
    return true;
  }
}

export function saveOwnKeys(own) {
  try {
    localStorage.setItem(KEYS, own ? 'mio' : 'juego');
  } catch { /* sin almacenamiento */ }
}

// Aviso del inicio sobre los anuncios: cerrado, no vuelve a salir
const TIP = 'atrapa.aviso';

export function loadTip() {
  try {
    return localStorage.getItem(TIP) !== 'visto';
  } catch {
    return true;
  }
}

export function closeTip() {
  try {
    localStorage.setItem(TIP, 'visto');
  } catch { /* sin almacenamiento */ }
}
