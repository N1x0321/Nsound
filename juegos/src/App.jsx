import { useEffect, useRef, useState } from 'react';
import tested from './songs.json';
import ytmusic from './ytmusic.json';
import logo from './logo.png';
import { ARTISTS, NSOUND as HOUSE, artistsIn, isColombian } from './artists.js';
import { arte } from './Track.jsx';
import { videoId } from './lyrics.js';
import { fold, search } from './search.js';
import { LEVELS, recordKey } from './levels.js';
import Game from './Game.jsx';
import Stars from './Stars.jsx';
import { loadArt, loadCatalog, loadRecent, saveArt, saveCatalog } from './storage.js';

const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
// Primero las comprobadas (letra a tiempo); después las listas de YouTube Music, sin filtrar
const songs = [...tested, ...ytmusic.filter((y) => !tested.some((s) => s.id === y.id))];
// Una canción puede estar en varias pestañas
const TABS = {
  'Colombia 🇨🇴': songs.filter((s) => isColombian(s.artist)),
  Probadas: tested.filter((s) => !isColombian(s.artist)),
  ...Object.fromEntries([...new Set(ytmusic.map((s) => s.genre))].map((g) => [g, songs.filter((s) => s.genre === g)])),
};
const CATALOGS = [HOUSE, ...ARTISTS];
const PIECES = ['modo', 'nivel', 'dado', 'chip', 'buscar', 'fila'];
// Imágenes del menú de un artista: se piden antes de llegar a él, para que no aparezca a medias
const preload = ({ id, menu }) => [...(id === HOUSE.id ? [] : ['menu-' + id, id + '-banner', id + '-logo']), ...PIECES.map((p) => `${menu.art ?? id}-${p}`)]
  .forEach((name) => { new Image().src = arte(name); });
const px = (n) => `calc(${n} * var(--u))`; // medidas de las maquetas
export const NSOUND = 'https://n1x0321.github.io/Nsound/';

export default function App() {
  const [id, setId] = useState(null);
  const [catalog, setCatalog] = useState(loadCatalog);
  const swipe = useRef(0);
  const [genre, setGenre] = useState(null); // null: la primera pestaña
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('letra');
  const [level, setLevel] = useState('medio');
  const [art, setArt] = useState(loadArt);

  const theme = (art && ARTISTS.find((a) => a.id === catalog)) || HOUSE;
  useEffect(() => {
    if (id || !art) return;
    const at = CATALOGS.indexOf(theme);
    [1, CATALOGS.length - 1].forEach((step) => preload(CATALOGS[(at + step) % CATALOGS.length]));
  }, [theme, art, id]);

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
  const saved = Object.fromEntries(recent.map((r) => [r.id, r]));
  const record = (songId) => saved[recordKey(mode, level, songId)];
  // Buscar mira en todas las pestañas a la vez
  const searching = fold(query) !== '';
  const tabs = theme === HOUSE ? TABS : { [theme.tab]: songs.filter((s) => artistsIn(s.artist + ' ' + s.title).includes(theme)), ...TABS };
  const tab = tabs[genre] ? genre : Object.keys(tabs)[0];
  const shown = searching ? search(songs, query) : tabs[tab];
  const turn = (step) => {
    const next = CATALOGS[(CATALOGS.indexOf(theme) + step + CATALOGS.length) % CATALOGS.length].id;
    setCatalog(next);
    saveCatalog(next);
    setGenre(null);
    setQuery('');
  };
  const look = theme.menu;
  const kit = look.art ?? theme.id;
  const css = {
    '--c': theme.color, '--c2': theme.color2, '--page': theme.page,
    '--fondo': theme === HOUSE ? 'none' : `url(${arte('menu-' + theme.id)})`,
    ...Object.fromEntries(PIECES.map((p) => ['--' + p, `url(${arte(kit + '-' + p)})`])),
    ...Object.fromEntries(['modo', 'nivel', 'dado', 'chip'].map((p) => [`--${p}-in`, look[p]])),
    '--fila-alto': look.row[1], '--modo-alto': look.tabs,
  };
  const random = () => shown.length && setId(shown[Math.floor(Math.random() * shown.length)].id);

  return (
    <main className={`menu t-${theme.id}`} style={css}>
      <div className="top">
        <img className="logo" src={theme === HOUSE ? logo : arte(kit + '-logo')} alt="" style={{ width: px(look.logo[0]) }} />
        <div className="brand">
          <h1>{mode === 'ritmo' ? 'Al ritmo' : 'Atrapa la letra'}</h1>
          <small>Nsound Arcade</small>
          <span className="lines" aria-hidden="true">{look.lines.map((l, i) => <i key={i} style={{ background: l }} />)}</span>
        </div>
        <a className="button small" href={NSOUND}>Nsound ↗</a>
      </div>
      {art && (
        <div className="catalog" role="group" aria-label="Catálogo" onTouchStart={(e) => { swipe.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => { const moved = e.changedTouches[0].clientX - swipe.current; if (Math.abs(moved) > 50) turn(moved < 0 ? 1 : -1); }}>
          <button onClick={() => turn(-1)} aria-label="Artista anterior">‹</button>
          <div className="banner" aria-live="polite">
            {theme === HOUSE ? <b>Todas las canciones</b> : <img src={arte(theme.id + '-banner')} alt={'Catálogo de ' + theme.name} style={{ width: px(look.banner[0]) }} />}
            {look.sub && <span style={{ top: look.subY }}>{look.sub}</span>}
          </div>
          <button onClick={() => turn(1)} aria-label="Artista siguiente">›</button>
        </div>
      )}
      <div className="segment" role="group" aria-label="Modo de juego">
        {[['letra', '🎤 Atrapa la letra'], ['ritmo', '🎸 Al ritmo']].map(([key, label]) => (
          <button key={key} className={mode === key ? 'on' : ''} aria-pressed={mode === key} onClick={() => setMode(key)}><span>{label}</span></button>
        ))}
      </div>
      <div className="segment thin" role="group" aria-label="Dificultad">
        {Object.entries(LEVELS).map(([key, l]) => (
          <button key={key} className={level === key ? 'on' : ''} aria-pressed={level === key} onClick={() => setLevel(key)}><span>{l.label}</span></button>
        ))}
      </div>
      <p className="help"><span className="eq" aria-hidden="true"><i /><i /><i /></span>{LEVELS[level][mode].help}</p>
      <div className="searchrow">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar canción o artista" aria-label="Buscar canción o artista" enterKeyHint="search" />
        <button className="dice" onClick={random} aria-label="Canción al azar" />
      </div>
      {!searching && (
        <div className="chips">
          {Object.keys(tabs).map((g, i) => (
            <button key={g} className={g === tab ? 'chip on' : 'chip'} style={{ '--b': look.chips[i % look.chips.length] }} aria-pressed={g === tab} onClick={() => setGenre(g)}><span>{g}</span></button>
          ))}
        </div>
      )}
      {searching && <h2>Resultados ({shown.length})</h2>}
      {searching && shown.length === 0 && <p className="hint">No está en el menú. Búscala en YouTube Music, copia el enlace y pégalo abajo.</p>}
      {searching && <a className="button" href={'https://music.youtube.com/search?q=' + encodeURIComponent(query)} target="_blank" rel="noreferrer">Buscar en YouTube Music ↗</a>}
      <div className="list">
        {shown.map((s) => (
          <button key={s.id} className="card" onClick={() => setId(s.id)}>
            <img src={thumb(s.id)} alt="" loading="lazy" />
            <span className="info">
              <b>{s.title}</b>
              <span className="line"><span>{s.artist}</span><Stars ratio={record(s.id)?.ratio ?? 0} level={level} />{record(s.id) && <em>{record(s.id).best}</em>}</span>
            </span>
          </button>
        ))}
      </div>
      <label className="switch">
        <input type="checkbox" checked={art} onChange={(e) => { setArt(e.target.checked); saveArt(e.target.checked); }} />
        Estilo de cada artista en el menú y la pista
      </label>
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
