/** Sin tildes ni mayúsculas. */
export const fold = (text) => String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Canciones que tienen todas las palabras buscadas en el título o el artista, sin repetir vídeo. */
export function search(songs, query) {
  const words = fold(query).split(/\s+/);
  const seen = new Set();
  return songs.filter((s) => {
    const text = fold(s.artist + ' ' + s.title);
    return words.every((w) => text.includes(w)) && !seen.has(s.id) && seen.add(s.id);
  });
}
