import { useCallback, useEffect, useRef, useState } from 'react';
import YouTubePlayer from './YouTubePlayer.jsx';
import { guessTrack, lineIndexAt, parseLrc, pickSynced } from './lyrics.js';
import { buildQuestions, offsetFromTap, points } from './game.js';
import { loadOffset, saveOffset, saveScore } from './storage.js';

const EMPTY = { score: 0, streak: 0, hits: 0, done: {} };

export default function Game({ id, song, onExit }) {
  const player = useRef(null);
  const [video, setVideo] = useState(null);
  const [track, setTrack] = useState({ artist: song?.artist ?? '', title: song?.title ?? '' });
  const [lyrics, setLyrics] = useState({ status: 'loading' });
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [now, setNow] = useState(0);
  const [offset, setOffset] = useState(() => loadOffset(id)); // + si la letra llega antes de tiempo
  const [syncing, setSyncing] = useState(false);
  const [play, setPlay] = useState(EMPTY);
  const [error, setError] = useState('');
  const request = useRef(0);

  const search = useCallback(async (t, duration) => {
    const mine = ++request.current;
    setLyrics({ status: 'loading' });
    try {
      const params = new URLSearchParams({ track_name: t.title, artist_name: t.artist });
      let res = await fetch('https://lrclib.net/api/search?' + params);
      if (!res.ok) throw new Error();
      let lines = pickSynced(await res.json(), duration);
      if (!lines) {
        res = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ q: `${t.artist} ${t.title}` }));
        if (!res.ok) throw new Error();
        lines = pickSynced(await res.json(), duration);
      }
      if (mine !== request.current) return;
      const questions = lines ? buildQuestions(lines) : [];
      setPlay(EMPTY);
      setLyrics(questions.length ? { status: 'ok', lines, questions } : { status: 'none' });
    } catch {
      if (mine === request.current) setLyrics({ status: 'offline' });
    }
  }, []);

  // Canciones del menú: letra ya elegida para esa versión, así llega a tiempo
  const load = async (t, duration) => {
    // Sin letra elegida: se busca sin los añadidos entre paréntesis del título
    if (!song?.lrc) return search({ artist: t.artist, title: t.title.replace(/\s*[([].*?[)\]]/g, '').trim() || t.title }, duration);
    try {
      const res = await fetch('https://lrclib.net/api/get/' + song.lrc);
      const lines = res.ok ? parseLrc((await res.json()).syncedLyrics) : [];
      const questions = buildQuestions(lines);
      if (!questions.length) return search(t, duration);
      setLyrics({ status: 'ok', lines, questions });
    } catch {
      setLyrics({ status: 'offline' });
    }
    return undefined;
  };

  const onReady = (data) => {
    const t = song ?? guessTrack(data.title, data.author);
    setVideo(data);
    setTrack(t);
    load(t, data.duration);
  };

  const onState = (state) => {
    setPlaying(state === 1);
    if (state === 0) setFinished(true);
  };

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => setNow(player.current?.time() ?? 0), 100);
    return () => clearInterval(timer);
  }, [playing]);

  const { status, lines = [], questions = [] } = lyrics;
  const at = now - offset;
  const index = questions.findIndex((q) => at >= q.open && at < q.close);
  const question = questions[index];
  const answered = question ? play.done[index] : undefined;
  const line = lines[lineIndexAt(lines, at)]?.text;
  const name = [track.artist, track.title].filter(Boolean).join(' · ');
  const over = finished || (status === 'ok' && at >= questions[questions.length - 1].close + 2);

  // Una pregunta que se cierra sin respuesta corta la racha
  const last = useRef(-1);
  useEffect(() => {
    const previous = last.current;
    if (previous === index) return;
    last.current = index;
    if (previous >= 0) setPlay((p) => (p.done[previous] ? p : { ...p, streak: 0 }));
  }, [index]);

  const [best, setBest] = useState(0);
  useEffect(() => {
    if (over && status === 'ok') setBest(saveScore(id, name, play.score));
  }, [over, status, id, name, play.score]);

  const answer = (word) => {
    if (!question || answered || !playing) return;
    const moment = player.current.time() - offset;
    setPlay((p) => {
      if (p.done[index]) return p;
      if (word !== question.answer) return { ...p, streak: 0, done: { ...p.done, [index]: { word, ok: false } } };
      const won = points(question, moment, p.streak);
      return { score: p.score + won.total, streak: p.streak + 1, hits: p.hits + 1, done: { ...p.done, [index]: { word, ok: true, ...won } } };
    });
  };

  const adjust = (seconds) => {
    const next = Math.round(seconds * 10) / 10;
    setOffset(next);
    saveOffset(id, next);
  };

  const firstLine = lines.find((l) => l.text && l.text !== '♪');
  const startSync = () => {
    setSyncing(true);
    restart();
  };
  const tapSync = () => {
    adjust(offsetFromTap(firstLine, player.current.time()));
    setPlay(EMPTY);
    last.current = -1;
    setSyncing(false);
  };

  const restart = () => {
    setPlay(EMPTY);
    setFinished(false);
    last.current = -1;
    setNow(0);
    player.current.restart();
  };

  return (
    <main className="playing">
      <header>
        <button className="round" onClick={onExit} aria-label="Volver">‹</button>
        <span className="score" aria-label="Puntos">{play.score}</span>
        <span className="streak">Racha {play.streak}</span>
      </header>
      <YouTubePlayer ref={player} id={id} onReady={onReady} onState={onState} onError={setError} />
      {name && <p className="track"><b>{track.title}</b><span>{track.artist}</span></p>}

      {error && <p className="error" role="alert">{error}</p>}
      {error && <button className="primary" onClick={onExit}>Elegir otra canción</button>}
      {!error && status === 'loading' && <p className="hint">{video ? 'Buscando la letra…' : 'Cargando el vídeo…'}</p>}

      {!error && (status === 'none' || status === 'offline') && (
        <form onSubmit={(e) => { e.preventDefault(); search(track, video.duration); }}>
          <p role="alert">{status === 'none' ? 'No encuentro letra sincronizada. Corrige los nombres o prueba otra canción.' : 'No se pudo consultar la letra. Revisa la conexión.'}</p>
          <label htmlFor="artist">Artista</label>
          <input id="artist" value={track.artist} onChange={(e) => setTrack({ ...track, artist: e.target.value })} />
          <label htmlFor="title">Canción</label>
          <input id="title" value={track.title} onChange={(e) => setTrack({ ...track, title: e.target.value })} />
          <button className="primary">Buscar letra</button>
        </form>
      )}

      {!error && status === 'ok' && over && !syncing && (
        <section className="result">
          <h2>{play.score} puntos</h2>
          <p>{play.hits} de {questions.length} palabras · récord {best}</p>
          <button className="primary" onClick={restart}>Otra vez</button>
          <button onClick={onExit}>Otra canción</button>
        </section>
      )}

      {!error && status === 'ok' && syncing && (
        <section className="result">
          <p className="hint">Toca el botón justo cuando oigas cantar:</p>
          <p className="question">{firstLine.text}</p>
          {playing
            ? <button className="primary tap" onClick={tapSync}>¡Ahora!</button>
            : <button className="primary" onClick={() => player.current.play()}>Poner la canción</button>}
          <button onClick={() => setSyncing(false)}>Cancelar</button>
        </section>
      )}

      {!error && status === 'ok' && !over && !syncing && (
        <>
          {!playing && <button className="primary" onClick={() => player.current.play()}>{now > 0 ? 'Seguir' : 'Empezar'}</button>}
          <p className="now">{question && at >= question.time ? '♪ Sonando' : line || '♪'}</p>
          {question ? (
            <>
              <p className="question">
                {question.before}
                <mark className={answered ? (answered.ok ? 'ok' : 'bad') : ''}>{answered ? question.answer : '_____'}</mark>
                {question.after}
              </p>
              <div className="bar"><i style={{ width: `${Math.max(0, (question.close - at) / (question.close - question.open)) * 100}%` }} /></div>
              <div className="options">
                {question.options.map((word) => (
                  <button key={word} disabled={Boolean(answered) || !playing} onClick={() => answer(word)}
                    className={answered ? (word === question.answer ? 'ok' : word === answered.word ? 'bad' : '') : ''}>
                    {word}
                  </button>
                ))}
              </div>
              <p className="feedback" role="status">
                {answered && (answered.ok ? `+${answered.total}${answered.early ? ' · ¡antes de oírla!' : ''}${answered.multiplier > 1 ? ` · ×${answered.multiplier}` : ''}` : 'Fallaste')}
              </p>
            </>
          ) : (
            <p className="question waiting">Atento a la siguiente…</p>
          )}
          <button onClick={startSync}>⏱ Probar y sincronizar</button>
          <div className="sync">
            <span>Ajuste fino</span>
            <button onClick={() => adjust(offset - 0.5)}>Va tarde</button>
            <button onClick={() => adjust(offset + 0.5)}>Va pronto</button>
            <span>{offset > 0 ? '+' : ''}{offset} s</span>
          </div>
        </>
      )}
    </main>
  );
}
