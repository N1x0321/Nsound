import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import YouTubePlayer from './YouTubePlayer.jsx';
import { guessTrack, lineIndexAt, parseLrc, pickSynced, shift, skipIntro } from './lyrics.js';
import { buildQuestions, points } from './game.js';
import { loadArt, loadOwnKeys, loadRecent, saveOwnKeys } from './storage.js';
import { useRoom, useScreen } from './useRoom.js';
import { LEVELS, recordKey } from './levels.js';
import Rhythm from './Rhythm.jsx';
import useKeys from './useKeys.js';
import Result from './Result.jsx';
import Bolt from './Bolt.jsx';
import Backdrop from './Backdrop.jsx';
import { themeFor } from './artists.js';
import { skin } from './skin.js';
import Wall from './Wall.jsx';
import Speller from './Speller.jsx';
import Pips from './Pips.jsx';
import Cabin from './Cabin.jsx';
import Intro from './Intro.jsx';
import { COST, EVERY, fail } from './penalty.js';
import { buildSpelling } from './write.js';
import { CHARGE, halve } from './boost.js';

const EMPTY = { fails: 0, lost: 0, score: 0, streak: 0, best: 0, hits: 0, done: {}, charge: 0, boosted: -1 };

export default function Game({ id, song, mode, level, onExit }) {
  const rhythm = mode === 'ritmo';
  const writing = mode === 'escribir';
  const build = (list) => (writing ? buildSpelling : buildQuestions)(list, Math.random, level);
  const [round, setRound] = useState(0);
  const [art] = useState(loadArt);
  const player = useRef(null);
  // Teclado propio al escribir. En un móvil en horizontal no quedaría sitio para el vídeo: ahí, el del juego
  const { touch, wide, big } = useScreen();
  const [mine, setMine] = useState(loadOwnKeys);
  const own = mine && !(touch && wide);
  const ink = useRef(null);
  const room = useRoom(writing && own && touch);
  const switchKeys = () => {
    setMine(!mine);
    saveOwnKeys(!mine);
  };
  const [video, setVideo] = useState(null);
  const [track, setTrack] = useState({ artist: song?.artist ?? '', title: song?.title ?? '' });
  const [lyrics, setLyrics] = useState({ status: 'loading' });
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [now, setNow] = useState(0);
  const [play, setPlay] = useState(EMPTY);
  const [error, setError] = useState('');
  const request = useRef(0);
  // YouTube no deja ver algunos vídeos a ratos o según el país: se reintenta y después se prueban otras versiones
  const first = { id, lrc: song?.lrc, desfase: song?.desfase }; // desfase: segundos que el vídeo va por detrás de la letra
  const sources = [first, first, ...(song?.otros ?? [])];
  const [turn, setTurn] = useState(0);
  const source = sources[turn];
  const onError = (message) => {
    if (turn + 1 >= sources.length || now > 0) return setError(message);
    request.current++;
    setVideo(null);
    setLyrics({ status: 'loading' });
    return setTurn(turn + 1);
  };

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
      lines &&= skipIntro(lines);
      const questions = lines ? build(lines) : [];
      setPlay(EMPTY);
      setLyrics(questions.length ? { status: 'ok', lines, questions } : { status: lines && writing ? 'teclado' : 'none' });
    } catch {
      if (mine === request.current) setLyrics({ status: 'offline' });
    }
  }, []);

  // Canciones del menú: letra ya elegida para esa versión, así llega a tiempo
  const load = async (t, duration) => {
    // Sin letra elegida: se busca sin los añadidos entre paréntesis del título
    if (!source.lrc) return search({ artist: t.artist, title: t.title.replace(/\s*[([].*?[)\]]/g, '').trim() || t.title }, duration);
    const mine = ++request.current;
    try {
      const res = await fetch('https://lrclib.net/api/get/' + source.lrc);
      const lines = res.ok ? skipIntro(shift(parseLrc((await res.json()).syncedLyrics), source.desfase)) : [];
      if (mine !== request.current) return undefined;
      const questions = build(lines);
      if (!questions.length) return search(t, duration);
      setLyrics({ status: 'ok', lines, questions });
    } catch {
      if (mine === request.current) setLyrics({ status: 'offline' });
    }
    return undefined;
  };

  const onReady = (data) => {
    const t = song ?? guessTrack(data.title, data.author);
    setVideo(data);
    setTrack(t);
    const wait = (tries) => {
      const duration = data.duration || player.current?.duration() || 0;
      if (duration || source.lrc || tries > 20) load(t, duration);
      else setTimeout(() => wait(tries + 1), 500);
    };
    wait(0);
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
  const at = now;
  const index = questions.findIndex((q) => at >= q.open && at < q.close);
  const question = questions[index];
  const answered = question ? play.done[index] : undefined;
  const line = lines[lineIndexAt(lines, at)]?.text;
  const name = [track.artist, track.title].filter(Boolean).join(' · ');
  const theme = themeFor(name, art);
  const [combo, setCombo] = useState(1);
  const over = finished || (status === 'ok' && at >= questions[questions.length - 1].close + 2);

  // En pantallas anchas los marcadores van en grande a los lados del vídeo, en vez de en la cabecera
  const best = useMemo(() => loadRecent().find((r) => r.id === recordKey(mode, level, id))?.best ?? 0, [mode, level, id, round]);
  const cabin = big ? (data) => <Cabin theme={theme} track={track} mode={mode} level={level} best={best} touch={touch} onExit={onExit} {...data} /> : null;
  const heat = rhythm ? combo : Math.min(4, 1 + Math.floor(play.streak / 3));

  // Una pregunta que se cierra sin respuesta corta la racha
  const last = useRef(-1);
  useEffect(() => {
    const previous = last.current;
    if (previous === index) return;
    last.current = index;
    if (previous >= 0) setPlay((p) => (p.done[previous] ? p : { ...fail(p, mode), streak: 0 }));
  }, [index]);

  const answer = (word, misses = 0) => {
    if (!question || answered || !playing) return;
    const moment = player.current.time();
    setPlay((p) => {
      if (p.done[index]) return p;
      if (word !== question.answer) return { ...fail(p, mode), streak: 0, done: { ...p.done, [index]: { word, ok: false } } };
      const won = points(question, moment, p.streak, misses);
      const boosted = p.boosted === index;
      if (boosted) won.total *= 2;
      return { ...p, charge: boosted ? p.charge : Math.min(CHARGE.letra, p.charge + 1), score: p.score + won.total, streak: p.streak + 1, best: Math.max(p.best, p.streak + 1), hits: p.hits + 1, done: { ...p.done, [index]: { word, ok: true, ...won } } };
    });
  };

  const boosted = play.boosted === index && index >= 0;
  const options = question && !writing ? (boosted ? halve(question.options, question.answer) : question.options) : [];
  const useBolt = () => {
    if (question && !answered && playing) setPlay((p) => (p.charge < CHARGE.letra ? p : { ...p, charge: 0, boosted: index }));
  };

  // Teclado: 1-6 eligen palabra, espacio o Intro empiezan y Escape sale
  const begin = () => {
    if (rhythm || status !== 'ok' || over || playing) return;
    ink.current?.focus({ preventScroll: true }); // abre el teclado del móvil: solo puede hacerse al tocar
    player.current.play();
  };
  useKeys({
    escape: onExit,
    ' ': begin,
    enter: begin,
    // al escribir, la «b» es una letra: el boost va con el 1
    ...(rhythm ? {} : { [writing ? '1' : 'b']: useBolt }),
    ...Object.fromEntries((!rhythm ? options : []).map((word, i) => [String(i + 1), () => answer(word)])),
  });

  const restart = () => {
    // Huecos nuevos: repetir no sirve para aprenderse las respuestas
    setLyrics((l) => ({ ...l, questions: build(l.lines) }));
    setPlay(EMPTY);
    setFinished(false);
    setRound((r) => r + 1);
    last.current = -1;
    setNow(0);
    player.current.restart();
  };

  return (
    <>
    <Wall theme={theme} near={big} />
    <main className={`playing${playing ? ' live' : ''}${rhythm ? ' rhythm' : ''}${writing ? ' writing' : ''}${big ? ` cabin heat${Math.min(4, heat)}` : ''}${big && status === 'ok' && !error ? ' set' : ''}${big && writing && !own ? ' keyed' : ''}${room && !over ? (room.height < 326 ? ' typing tight' : ' typing') : ''} t-${theme.id}`} style={{ ...skin(theme), ...(room && { '--libre': `${room.height}px`, '--desde': `${room.top}px` }) }}>
      <div className="side">
      {!big && <header>
        <button className="round" onClick={onExit} aria-label="Volver">‹</button>
        <p className="track">
          <b><span className="eq" aria-hidden="true"><i /><i /><i /></span>{track.title || 'Cargando…'}</b>
          <span>{track.artist}</span>
        </p>
        {rhythm ? <span className="hud"><span className="pill">{LEVELS[level].label}</span><span className="streak">Combo ×{combo}</span></span> : (
          <span className="hud">
            <b className="score" aria-label="Puntos">{play.score}</b>
            <span className={play.streak >= 3 ? 'streak hot' : 'streak'}><Pips fails={play.fails} /> {play.streak >= 3 ? '⚡ ' : ''}Racha {play.streak}</span>
            {play.lost > 0 && <em key={play.fails} className="lost" role="status">−{play.lost}</em>}
          </span>
        )}
      </header>}
      <div className="frame"><YouTubePlayer key={turn} ref={player} id={source.id} onReady={onReady} onState={onState} onError={onError} /></div>
      </div>

      {(!rhythm || status !== 'ok' || error) && cabin?.(status !== 'ok' || error || over ? {} : { total: questions.length, hits: play.hits, score: play.score, lost: play.lost, streak: play.streak, step: 3, times: heat * (boosted ? 2 : 1), fails: play.fails, charge: play.charge / CHARGE.letra, boosted, onBoost: useBolt })}
      {error && <p className="error" role="alert">{error}</p>}
      {error && <button className="primary" onClick={onExit}>Elegir otra canción</button>}
      {!error && status === 'loading' && <p className="hint">{video ? 'Buscando la letra…' : turn > 1 ? 'Ese vídeo no está disponible. Probando otra versión…' : 'Cargando el vídeo…'}</p>}

      {!error && status === 'teclado' && (
        <>
          <p role="alert">Esta letra no se puede escribir con este teclado. Prueba con otra canción o con otro modo.</p>
          <button className="primary" onClick={onExit}>Elegir otra canción</button>
        </>
      )}

      {!error && (status === 'none' || status === 'offline') && (
        <form onSubmit={(e) => { e.preventDefault(); search(track, video.duration); }}>
          <p role="alert">{status === 'none' ? 'No hay una letra que encaje con esta versión. Corrige los nombres o elige otra canción.' : 'No se pudo consultar la letra. Revisa la conexión.'}</p>
          <label htmlFor="artist">Artista</label>
          <input id="artist" value={track.artist} onChange={(e) => setTrack({ ...track, artist: e.target.value })} />
          <label htmlFor="title">Canción</label>
          <input id="title" value={track.title} onChange={(e) => setTrack({ ...track, title: e.target.value })} />
          <button className="primary">Buscar letra</button>
        </form>
      )}

      {!error && status === 'ok' && rhythm && (
        <Rhythm key={round} cabin={cabin} theme={theme} onStreak={setCombo} level={level} id={id} name={name} player={player} lines={lines} playing={playing} finished={finished} onRestart={restart} onExit={onExit} />
      )}

      {!error && status === 'ok' && !rhythm && over && (
        <Result theme={theme} level={level} record={recordKey(mode, level, id)} name={name} score={play.score} ratio={play.hits / questions.length}
          facts={[['Palabras', `${play.hits}/${questions.length}`], ['Racha máx.', play.best]]} onRestart={restart} onExit={onExit} />
      )}

      {!error && status === 'ok' && !rhythm && !over && (
        <>
          <div className="stage">
            <Backdrop theme={theme} lines={lines} player={player} playing={playing} boost={boosted} />
            {!question && <p className="now">{line || '♪'}</p>}
            {question ? (
              <p className={(question.before + question.after).length > 48 ? 'question long' : 'question'}>
                {question.before}
                <mark className={answered ? (answered.ok ? 'ok' : 'bad') : ''}>{answered ? question.answer : '_____'}</mark>
                {question.after}
              </p>
            ) : (
              <p className="question waiting">{playing && at < lines[0].time && questions[0].open - at > 1 ? <Intro left={questions[0].open - at} /> : 'Atento a la siguiente…'}</p>
            )}
          </div>
          <div className="timer">
            <Bolt fill={play.charge / CHARGE.letra} active={boosted} onUse={useBolt} />
            <div className="bar"><i style={{ width: question ? `${Math.max(0, (question.close - at) / (question.close - question.open)) * 100}%` : 0 }} /></div>
            <small role="status" className={answered ? (answered.ok ? 'good' : 'wrong') : ''}>
              {answered ? (answered.ok ? `+${answered.total}${answered.early ? ' · ¡antes de oírla!' : ''}${answered.multiplier > 1 ? ` · ×${answered.multiplier}` : ''}` : play.lost ? `Fallaste · −${play.lost}` : 'Fallaste')
                : boosted ? 'Boost ×2 activo' : play.charge >= CHARGE.letra ? '¡Boost listo! Tócalo' : 'Boost ×2'}
            </small>
            {writing && <b className="tally" aria-hidden="true">{play.score}</b>}
          </div>
          {!playing && <button className="primary wide" onClick={begin}>▶ {now > 0 ? 'Seguir' : 'Empezar'}</button>}
          {!playing && !now && <p className="rule">Cada {EVERY} fallos, −{COST[mode]} puntos</p>}
          {writing && (
            <Speller index={index} question={question} lives={LEVELS[level].escribir.lives} boosted={boosted} answered={answered} active={playing && Boolean(question)} started={playing}
              own={own} touch={touch} input={ink} onSwitch={touch && wide ? undefined : switchKeys} onDone={(ok, misses) => answer(ok ? question.answer : null, misses)} />
          )}
          {!writing && playing && question && (
            <div className={options.length > 4 ? 'options many' : 'options'}>
              {options.map((word, i) => (
                <button key={word} disabled={Boolean(answered)} onClick={() => answer(word)}
                  className={answered ? (word === question.answer ? 'ok' : word === answered.word ? 'bad' : '') : ''}>
                  <kbd>{i + 1}</kbd>{word}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </main>
    </>
  );
}
