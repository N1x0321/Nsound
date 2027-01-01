import { useEffect, useRef, useState } from 'react';
import tested from './songs.json';
import catalogo from './catalogo.json';
import ytmusic from './ytmusic.json';
import { ARTISTS, NSOUND as HOUSE, artistsIn, isColombian } from './artists.js';
import { arte } from './Track.jsx';
import { PIECES, skin } from './skin.js';
import { videoId, showsLyrics } from './lyrics.js';
import { fold, search } from './search.js';
import { LEVELS, MODES, recordKey } from './levels.js';
import Game from './Game.jsx';
import Stars from './Stars.jsx';
import { stars } from './brand.js';
import Wall from './Wall.jsx';
import Label from './Label.jsx';
import { closeTip, loadArt, loadCatalog, loadRecent, loadTip, saveArt, saveCatalog } from './storage.js';

const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
// Primero las comprobadas (letra a tiempo): las sueltas y el catálogo de los artistas con estilo propio.
// Después, las listas de YouTube Music, sin filtrar y sin repetir las de arriba
const checked = [...tested, ...catalogo];
const plain = (s) => fold(s.title.replace(/\s*[([].*?[)\]]/g, '')) + '|' + (artistsIn(s.artist)[0]?.id ?? fold(s.artist));
const known = new Set(checked.flatMap((s) => [s.id, plain(s)]));
const songs = [...checked, ...ytmusic.filter((y) => !showsLyrics(y.title) && !known.has(y.id) && !known.has(plain(y)))];
// Una canción puede estar en varias pestañas
const TABS = {
  'Colombia 🇨🇴': songs.filter((s) => isColombian(s.artist)),
  Probadas: tested.filter((s) => !isColombian(s.artist)),
  ...Object.fromEntries([...new Set(ytmusic.map((s) => s.genre))].map((g) => [g, songs.filter((s) => s.genre === g)])),
};
const OF = new Map(ARTISTS.map((a) => [a, songs.filter((s) => a.match.test(s.artist + ' ' + s.title))]));
const PAGE = 40; // filas que se añaden cada vez al bajar por la lista
/** Carga las imágenes del menú de un artista antes de entrar en él, para que no aparezca a medias. Como mucho espera un segundo. */
function preload({ id, menu }) {
  const names = ['menu-' + id, id + '-banner', id + '-logo', ...PIECES.map((p) => `${menu.art ?? id}-${p}`)];
  const all = names.map((name) => new Promise((done) => {
    const image = new Image();
    image.onload = done;
    image.onerror = done;
    image.src = arte(name);
  }));
  return Promise.race([Promise.all(all), new Promise((done) => setTimeout(done, 1000))]);
}
const px = (n) => `calc(${n} * var(--u))`; // medidas de las maquetas
export const NSOUND = 'https://n1x0321.github.io/Nsound/';

export default function App() {
  const [id, setId] = useState(null);
  const [catalog, setCatalog] = useState(loadCatalog);
  const [section, setSection] = useState('canciones'); // o 'artistas'
  const [opening, setOpening] = useState(null);
  const [rows, setRows] = useState(PAGE);
  const end = useRef(null);
  const [genre, setGenre] = useState(null); // null: la primera pestaña
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('letra');
  const [level, setLevel] = useState('medio');
  const [art, setArt] = useState(loadArt);
  const [tip, setTip] = useState(loadTip);

  const theme = (art && ARTISTS.find((a) => a.id === catalog)) || HOUSE;

  // Al llegar al final de la lista se añaden más filas; al cambiar de lista se empieza de nuevo
  useEffect(() => setRows(PAGE), [catalog, section, genre, query]);
  useEffect(() => {
    if (!end.current) return undefined;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setRows((n) => n + PAGE), { rootMargin: '600px' });
    watch.observe(end.current);
    return () => watch.disconnect();
  });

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
  const tabs = theme === HOUSE ? TABS : { [theme.tab]: OF.get(theme), ...TABS };
  const tab = tabs[genre] ? genre : Object.keys(tabs)[0];
  const shown = searching ? search(songs, query) : tabs[tab];
  const enter = async (next) => {
    if (next !== HOUSE) {
      setOpening(next.id);
      await preload(next);
      setOpening(null);
    }
    setCatalog(next.id);
    saveCatalog(next.id);
    setGenre(null);
    setQuery('');
    setSection('artistas');
    window.scrollTo(0, 0);
  };
  const artists = art && theme === HOUSE && section === 'artistas' && !searching;
  const look = theme.menu;
  const kit = look.art ?? theme.id;
  const css = {
    ...skin(theme),
    '--fondo': theme === HOUSE ? 'none' : `url(${arte('menu-' + theme.id)})`,
    '--fila-alto': look.row[1], '--modo-alto': look.tabs,
  };
  const random = () => shown.length && setId(shown[Math.floor(Math.random() * shown.length)].id);

  return (
    <>
    <Wall theme={theme} />
    <main className={`menu t-${theme.id}`} style={css}>
      <div className="panel">
      <div className="first">
      <div className="top">
        <img className="logo" src={arte(theme.id + '-logo')} alt="" style={{ width: px(look.logo[0]) }} />
        <div className="brand">
          <h1>{MODES[mode].name}</h1>
          <small>Nsound Arcade</small>
          <span className="lines" aria-hidden="true">{look.lines.map((l, i) => <i key={i} style={{ background: l }} />)}</span>
        </div>
        <a className="button small" href={NSOUND}>Nsound ↗</a>
      </div>
      {art && (
        <div className="catalog">
          {theme !== HOUSE && <button className="back" onClick={() => enter(HOUSE)}>‹ Artistas</button>}
          <div className="banner">
            <img src={arte(theme.id + '-banner')} alt={theme === HOUSE ? 'Nsound Arcade' : 'Catálogo de ' + theme.name} style={{ width: px(look.banner[0]), aspectRatio: look.banner.join(' / ') }} />
            {look.sub && <span style={{ top: look.subY }}><Label text={look.sub} /></span>}
          </div>
        </div>
      )}
      <div className="segment modes" role="group" aria-label="Modo de juego">
        {Object.entries(MODES).map(([key, m]) => (
          <button key={key} className={mode === key ? 'on' : ''} aria-pressed={mode === key} aria-label={m.name} onClick={() => setMode(key)}><span>{m.tab}</span></button>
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
      </div>
      <div className="last">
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
      </div>
      </div>
      <div className="songs">
      {tip && theme === HOUSE && !artists && !searching && ( // solo al inicio: ni con un artista ni en su apartado
        <p className="tip-ads">
          <span>Al ser web, usa <a href="https://brave.com/" target="_blank" rel="noreferrer">Brave</a> o un bloqueador de anuncios</span>
          <button onClick={() => { setTip(false); closeTip(); }} aria-label="Cerrar el aviso">✕</button>
        </p>
      )}
      {art && theme === HOUSE && !searching && (
        <div className="sections" role="group" aria-label="Apartado">
          {[['canciones', 'Canciones'], ['artistas', 'Artistas']].map(([key, label]) => (
            <button key={key} className={section === key ? 'on' : ''} aria-pressed={section === key} onClick={() => setSection(key)}>{label}</button>
          ))}
        </div>
      )}
      {artists && (
        <div className="artists">
          {ARTISTS.map((a) => {
            const own = OF.get(a);
            const won = own.reduce((sum, s) => sum + stars(record(s.id)?.ratio ?? 0), 0);
            return (
              <button key={a.id} className={opening === a.id ? 'artist opening' : 'artist'} style={{ '--c': a.color, '--c2': a.color2 }} onClick={() => enter(a)} aria-label={`${a.name}: ${own.length} canciones, ${won} de ${own.length * 3} estrellas`}>
                <img src={arte('tarjeta-' + a.id)} alt="" width="520" height="250" loading="lazy" />
                <span>{own.length} canciones<em><img src={`./estrellas/${won ? 'estrella' : 'hueco'}-${level}.svg`} alt="" />{won}/{own.length * 3}</em></span>
              </button>
            );
          })}
        </div>
      )}
      {!searching && !artists && (
        <div className="chips">
          {Object.keys(tabs).map((g, i) => (
            <button key={g} className={g === tab ? 'chip on' : 'chip'} style={{ '--b': look.chips[i % look.chips.length] }} aria-pressed={g === tab} onClick={() => setGenre(g)}><span><Label text={g} /></span></button>
          ))}
        </div>
      )}
      {searching && <h2>Resultados ({shown.length})</h2>}
      {searching && shown.length === 0 && <p className="hint">No está en el menú. Búscala en YouTube Music, copia el enlace y pégalo en «Otra canción».</p>}
      {searching && <a className="button" href={'https://music.youtube.com/search?q=' + encodeURIComponent(query)} target="_blank" rel="noreferrer">Buscar en YouTube Music ↗</a>}
      <div className="list">
        {!artists && shown.slice(0, rows).map((s) => (
          <button key={s.id} className="card" onClick={() => setId(s.id)}>
            <img src={thumb(s.id)} alt="" loading="lazy" />
            <span className="info">
              <b>{s.title}</b>
              <span className="line"><span>{s.artist}</span><Stars ratio={record(s.id)?.ratio ?? 0} level={level} />{record(s.id) && <em>{record(s.id).best}</em>}</span>
            </span>
          </button>
        ))}
        {!artists && shown.length > rows && <i ref={end} className="end" />}
      </div>
      </div>
    </main>
    </>
  );
}
