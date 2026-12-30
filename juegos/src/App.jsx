import { useState } from 'react';
import { videoId } from './lyrics.js';
import Game from './Game.jsx';
import { loadRecent } from './storage.js';

export default function App() {
  const [id, setId] = useState(null);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  if (id) return <Game key={id} id={id} onExit={() => setId(null)} />;

  const start = (e) => {
    e.preventDefault();
    const found = videoId(link);
    if (!found) return setError('Eso no parece un enlace de YouTube.');
    setError('');
    setLink('');
    setId(found);
  };
  const recent = loadRecent();

  return (
    <main>
      <h1>Atrapa la letra</h1>
      <p>Suena tu canción y falta una palabra. Tócala antes de que se acabe la frase.</p>
      <form onSubmit={start}>
        <label htmlFor="link">Enlace de YouTube</label>
        <input id="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" inputMode="url" autoComplete="off" />
        <button className="primary">Jugar</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="hint">En YouTube: Compartir → Copiar enlace, y pégalo aquí.</p>
      {recent.length > 0 && (
        <section>
          <h2>Tus canciones</h2>
          {recent.map((r) => (
            <button key={r.id} className="song" onClick={() => setId(r.id)}>
              <span>{r.name}</span>
              <b>{r.best}</b>
            </button>
          ))}
        </section>
      )}
    </main>
  );
}
