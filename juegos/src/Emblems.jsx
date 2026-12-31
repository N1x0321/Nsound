import { useState } from 'react';

/** Zapatilla de bota alta, dibujo propio. */
function Sneaker() {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true">
      <path d="M4 30V8l14-4 6 10 12 8 18 5c5 1 7 4 7 8H4z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M4 40h57M18 4l-2 12M26 17l-4 5M33 21l-4 5M10 30c12 0 24-2 30-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Emblem({ artist }) {
  const [file, setFile] = useState(true); // primero se prueba con el archivo, si lo hay
  return (
    <span className="emblem" style={{ '--c': artist.color }}>
      {file ? <img src={`./artistas/${artist.id}.png`} alt="" onError={() => setFile(false)} /> : <b>{artist.sneakers ? <Sneaker /> : artist.mark}</b>}
      <small>{artist.name}{artist.sneakers && ' 🏀'}</small>
    </span>
  );
}

export default function Emblems({ artists }) {
  if (!artists.length) return null;
  return <div className="emblems" aria-hidden="true">{artists.map((a) => <Emblem key={a.id} artist={a} />)}</div>;
}
