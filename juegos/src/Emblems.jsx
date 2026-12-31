import { useState } from 'react';
import Doodle from './Doodles.jsx';

function Emblem({ artist }) {
  const [file, setFile] = useState(true); // primero se prueba con el archivo, si lo hay
  return (
    <span className="emblem" style={{ '--c': artist.color }}>
      <span className="art">
        {file ? <img src={`./artistas/${artist.id}.png`} alt="" onError={() => setFile(false)} />
          : artist.doodles ? artist.doodles.map((d) => <Doodle key={d} name={d} />)
          : <b>{artist.mark}</b>}
      </span>
      {artist.shoe && <img className="shoe" src={`./artistas/${artist.shoe}.png`} alt="" />}
      <small>{artist.name}</small>
    </span>
  );
}

export default function Emblems({ artists }) {
  if (!artists.length) return null;
  return <div className="emblems" aria-hidden="true">{artists.map((a) => <Emblem key={a.id} artist={a} />)}</div>;
}
