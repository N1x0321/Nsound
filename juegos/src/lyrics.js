// Funciones de letras. Copiadas (y simplificadas) de app/src/js/00-core.js para que esta web se despliegue sola.

/** "[01:02.50] línea" → líneas ordenadas por tiempo. */
export function parseLrc(lrc) {
  const lines = [];
  const tag = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  for (const raw of String(lrc || '').split('\n')) {
    const tags = [...raw.matchAll(tag)];
    const text = raw.replace(tag, '').trim();
    for (const t of tags) {
      const frac = t[3] ? parseFloat('0.' + t[3]) : 0;
      lines.push({ time: Number(t[1]) * 60 + Number(t[2]) + frac, text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

/** Índice de la línea que suena en `position` (−1 si aún no ha empezado). */
export function lineIndexAt(lines, position) {
  let index = -1;
  for (let i = 0; i < lines.length && lines[i].time <= position; i++) index = i;
  return index;
}

export const MAX_DIFF = 2; // segundos: con más diferencia es otra versión y la letra iría desajustada

/** Letra sincronizada de LRCLIB cuya duración coincide con la del vídeo. */
export function pickSynced(results, durationSec) {
  const entry = pickEntry(results, durationSec);
  return entry ? parseLrc(entry.syncedLyrics) : null;
}

export function pickEntry(results, durationSec) {
  if (!Array.isArray(results) || !(durationSec > 0)) return null;
  let best = null;
  let bestDiff = MAX_DIFF;
  for (const e of results) {
    if (!parseLrc(e?.syncedLyrics).length) continue;
    const diff = Math.abs(e.duration - durationSec);
    if (diff <= bestDiff) {
      best = e;
      bestDiff = diff;
    }
  }
  return best;
}

const NOISE = /\s*[([{][^)\]}]*?\b(official|oficial|video|vídeo|audio|lyrics?|letra|visualizer|hd|hq|4k|remaster(?:ed)?|mv)\b[^)\]}]*[)\]}]/gi;

/** Deduce artista y canción del título y el canal de YouTube. */
export function guessTrack(videoTitle, channel) {
  const clean = String(videoTitle || '')
    .replace(NOISE, '')
    .replace(/\s*[([]?\b(feat|ft)\.?\s[^)\]]*[)\]]?/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (const sep of [' - ', ' – ', ' — ']) {
    const i = clean.indexOf(sep);
    if (i > 0) return { artist: clean.slice(0, i).trim(), title: clean.slice(i + sep.length).trim() };
  }
  const artist = String(channel || '').replace(/\s*(-\s*Topic|VEVO|Official|Oficial)\s*$/i, '').trim();
  return { artist, title: clean };
}

/** Id de vídeo a partir de un enlace de YouTube (o del propio id). */
export function videoId(input) {
  const s = String(input || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const found = s.match(/https?:\/\/\S+/);
  let url;
  try {
    url = new URL(found ? found[0] : 'https://' + s);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = url.pathname.slice(1);
  else if (host === 'youtube.com') id = url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
