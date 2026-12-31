import { useState } from 'react';
import tested from './songs.json';
import ytmusic from './ytmusic.json';
import logo from './logo.png';
import { videoId } from './lyrics.js';
import { fold, search } from './search.js';
import { LEVELS, recordKey } from './levels.js';
import Game from './Game.jsx';
import { loadArt, loadRecent, saveArt } from './storage.js';

const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
// Primero las comprobadas (letra a tiempo); después las listas de YouTube Music, sin filtrar
const songs = [...tested.map((s) => ({ ...s, genre: s.genre === 'Medallo' ? 'Medallo' : 'Probadas' })), ...ytmusic.filter((y) => !tested.some((s) => s.id === y.id))];
const GENRES = [...new Set(songs.map((s) => s.genre))];
export const NSOUND = 'https://n1x0321.github.io/Nsound/';

export default function App() {
  const [id, setId] = useState(null);
  const [genre, setGenre] = useState(GENRES[0]);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('letra');
  const [level, setLevel] = useState('medio');
  const [art, setArt] = useState(loadArt);

  if (id) return <Game key={id} id={id} mode={mode} level={level} song={songs.find((s) => s.id === id)} onExit={() => setId(null)} />;

  const start = (e) => {
    e.preventDefault();
    const found = videoId(link);
    if (!found) return setError('Eso no parece un enlace de YouTube.');
    setError('');
    setLink('');
    setId(found);
  };
  const recent = loadRecent();
  const best = Object.fromEntries(recent.map((r) => [r.id, r.best]));
  const record = (songId) => best[recordKey(mode, level, songId)];
  // Buscar mira en todas las pestañas a la vez
  const searching = fold(query) !== '';
  const shown = searching ? search(songs, query) : songs.filter((s) => s.genre === genre);
  const random = () => shown.length && setId(shown[Math.floor(Math.random() * shown.length)].id);

  return (
    <main className="menu">
      <div className="top">
        <div className="brand">
          <img src={logo} alt="" width="52" height="52" />
          <span><h1>{mode === 'ritmo' ? 'Al ritmo' : 'Atrapa la letra'}</h1><small>N<b>sound</b> Arcade</small><i className="split" /></span>
        </div>
        <a className="button small" href={NSOUND}>Nsound ↗</a>
      </div>
      <div className="segment" role="group" aria-label="Modo de juego">
        {[['letra', '🎤 Atrapa la letra'], ['ritmo', '🎸 Al ritmo']].map(([key, label]) => (
          <button key={key} className={mode === key ? 'on' : ''} aria-pressed={mode === key} onClick={() => setMode(key)}>{label}</button>
        ))}
      </div>
      <div className="segment thin" role="group" aria-label="Dificultad">
        {Object.entries(LEVELS).map(([key, l]) => (
          <button key={key} className={level === key ? 'on' : ''} aria-pressed={level === key} onClick={() => setLevel(key)}>{l.label}</button>
        ))}
      </div>
      <p className="hint">{LEVELS[level][mode].help}</p>
      <div className="sticky">
        <div className="searchrow">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar canción o artista" aria-label="Buscar canción o artista" enterKeyHint="search" />
          <button className="primary" onClick={random} aria-label="Canción al azar">🎲</button>
        </div>
        {!searching && (
          <div className="chips">
            {GENRES.map((g) => (
              <button key={g} className={g === genre ? 'chip on' : 'chip'} aria-pressed={g === genre} onClick={() => setGenre(g)}>{g}</button>
            ))}
          </div>
        )}
      </div>
      {searching && <h2>Resultados ({shown.length})</h2>}
      {searching && shown.length === 0 && <p className="hint">No está en el menú. Búscala en YouTube Music, copia el enlace y pégalo abajo.</p>}
      {searching && <a className="button" href={'https://music.youtube.com/search?q=' + encodeURIComponent(query)} target="_blank" rel="noreferrer">Buscar en YouTube Music ↗</a>}
      <div className="list">
        {shown.map((s) => (
          <button key={s.id} className="card" onClick={() => setId(s.id)}>
            <img src={thumb(s.id)} alt="" loading="lazy" />
            <span className="info">
              <b>{s.title}</b>
              <span>{s.artist}{record(s.id) > 0 && ` · ★ ${record(s.id)}`}</span>
            </span>
            <i aria-hidden="true">▶</i>
          </button>
        ))}
      </div>
      <label className="switch">
        <input type="checkbox" checked={art} onChange={(e) => { setArt(e.target.checked); saveArt(e.target.checked); }} />
        Dibujos de artista en la pista
      </label>
      {art && <p className="hint">Zapatillas 3D: «Air Jordan 1 J Balvin» de Vincent Page y «Jordan 4 Lightning» de SRUSH651 (Sketchfab, CC BY 4.0), convertidas en imagen.</p>}
      <h2>Otra canción</h2>
      <form onSubmit={start}>
        <label htmlFor="link">Pega un enlace de YouTube o YouTube Music</label>
        <input id="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" inputMode="url" autoComplete="off" />
        <button className="primary">Jugar</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
