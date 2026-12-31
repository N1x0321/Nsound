import { lazy, memo, Suspense, useState } from 'react';
import Doodle from './Doodles.jsx';
import { artistsIn } from './artists.js';

// El 3D solo se descarga en las canciones que lo usan
const Shoe3D = lazy(() => import('./Shoe3D.jsx'));

/** El escenario del artista: su nombre en grande, focos, peana de neón, la zapatilla y sus dibujos flotando. */
function Stage({ name, hits, boost, compact }) {
  const artist = artistsIn(name)[0];
  const [logo, setLogo] = useState(true); // public/artistas/<id>.png, si alguien lo pone
  if (!artist) return null;
  return (
    <div className={`scene${compact ? ' compact' : ''}${boost ? ' boosted' : ''}`} style={{ '--c': artist.color, '--len': artist.name.length }} aria-hidden="true">
      <span className="wordmark">{artist.name}</span>
      <i className="beam left" />
      <i className="beam right" />
      <i key={hits} className="ring" />
      <div className={artist.shoe ? 'centre' : 'centre drawn'}>
        {artist.shoe ? (
          <Suspense fallback={null}>
            <Shoe3D model={artist.shoe} color={artist.color} hits={hits} boost={boost} />
          </Suspense>
        ) : artist.doodles.map((d) => <Doodle key={d} name={d} />)}
      </div>
      {artist.shoe && <div className="orbit">{artist.doodles.map((d) => <Doodle key={d} name={d} />)}</div>}
      {logo && <img className="logo" src={`./artistas/${artist.id}.png`} alt="" onError={() => setLogo(false)} />}
    </div>
  );
}

export default memo(Stage);
