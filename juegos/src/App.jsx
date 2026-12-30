import { useState } from 'react';
import tested from './songs.json';
import ytmusic from './ytmusic.json';
import logo from './logo.png';
import { videoId } from './lyrics.js';
import Game from './Game.jsx';
import { loadRecent } from './storage.js';

const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
// Primero las comprobadas (letra a tiempo); después las listas de YouTube Music, sin filtrar
const songs = [...tested.map((s) => ({ ...s, genre: 'Probadas' })), ...ytmusic.filter((y) => !tested.some((s) => s.id === y.id))];
const GENRES = [...new Set(songs.map((s) => s.genre))];

export default function App() {
  const [id, setId] = useState(null);
  const [genre, setGenre] = useState(GENRES[0]);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  if (id) return <Game key={id} id={id} song={songs.find((s) => s.id === id)} onExit={() => setId(null)} />;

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
  const shown = songs.filter((s) => s.genre === genre);
  const random = () => setId(shown[Math.floor(Math.random() * shown.length)].id);

  return (
    <main>
      <div className="brand"><img src={logo} alt="" width="34" height="34" />Nsound</div>
      <h1>Atrapa la letra</h1>
      <div className="chips">
        {GENRES.map((g) => (
          <button key={g} className={g === genre ? 'chip on' : 'chip'} aria-pressed={g === genre} onClick={() => setGenre(g)}>{g}</button>
        ))}
      </div>
      <div className="hero">
        <span>Falta una palabra</span>
        <b>¿Te la sabes?</b>
        <button className="primary" onClick={random}>▶ Al azar</button>
      </div>
      <h2>{genre}</h2>
      <div className="grid">
        {shown.map((s) => (
          <button key={s.id} className="card" onClick={() => setId(s.id)}>
            <img src={thumb(s.id)} alt="" loading="lazy" />
            <b>{s.title}</b>
            <span>{s.artist}{best[s.id] > 0 && ` · ★ ${best[s.id]}`}</span>
          </button>
        ))}
      </div>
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
