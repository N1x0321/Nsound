import { beat, fit, laneX, project } from '../src/track.js';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { search } from '../src/search.js';
import { recordKey } from '../src/levels.js';
import { rank, stars } from '../src/brand.js';
import { loadRecent, saveScore } from '../src/storage.js';
import { halve } from '../src/boost.js';
import { ARTISTS, artistsIn, isColombian } from '../src/artists.js';
import { boost, buildNotes, expire, keep, release, start, tap } from '../src/rhythm.js';
import { buildQuestions, points, LEAD } from '../src/game.js';
import { ROWS, buildSpelling, matches, reveal } from '../src/write.js';
import { LEVELS } from '../src/levels.js';
import { fail } from '../src/penalty.js';
import { guessTrack, parseLrc, pickSynced, shift, showsLyrics, skipIntro, videoId } from '../src/lyrics.js';

const LRC = ['[00:05.00] caminando bajo la lluvia', '[00:09.00] buscando tu mirada', '[00:13.00] la noche trae silencio',
  '[00:17.00] y el viento canta despacio', '[00:21.00] mañana sale dorado', '[00:25.00] volvemos juntos a casa'].join('\n');

test('preguntas: 4 opciones distintas, con la buena dentro y sin solaparse', () => {
  const qs = buildQuestions(parseLrc(LRC), () => 0.4);
  assert.ok(qs.length >= 2);
  let previous = 0;
  for (const q of qs) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.answer));
    assert.ok(q.open >= previous && q.time - q.open >= Math.min(LEAD, q.time));
    previous = q.close;
  }
});

test('sin letra suficiente no hay preguntas', () => {
  assert.deepEqual(buildQuestions([]), []);
  assert.deepEqual(buildQuestions(parseLrc('[00:01.00] la la')), []);
});

test('puntos: antes de oírla vale más y la racha multiplica hasta ×4', () => {
  const q = { open: 0, time: 4, close: 8 };
  assert.ok(points(q, 1, 0).total > points(q, 5, 0).total);
  assert.equal(points(q, 1, 3).multiplier, 2);
  assert.equal(points(q, 1, 99).multiplier, 4);
});

test('letra: elige la de duración más parecida y solo sincronizada', () => {
  const r = [{ duration: 300, syncedLyrics: '[00:01.00] a' }, { duration: 201, syncedLyrics: '[00:01.00] b' }, { duration: 200 }];
  assert.equal(pickSynced(r, 200)[0].text, 'b');
  assert.equal(pickSynced([{ plainLyrics: 'x' }], 200), null);
  // otra versión (diferencia de más de 2 s) o duración desconocida: no vale
  assert.equal(pickSynced(r, 250), null);
  assert.equal(pickSynced(r, 0), null);
});

test('enlaces y títulos de YouTube', () => {
  for (const u of ['https://youtu.be/abcdefghijk?si=x', 'https://www.youtube.com/watch?v=abcdefghijk&t=2',
    'music.youtube.com/watch?v=abcdefghijk', 'https://youtube.com/shorts/abcdefghijk']) assert.equal(videoId(u), 'abcdefghijk');
  assert.equal(videoId('https://vimeo.com/123'), null);
  assert.equal(videoId(''), null);
  assert.deepEqual(guessTrack('Artista - Canción (Official Video)', 'x'), { artist: 'Artista', title: 'Canción' });
  assert.deepEqual(guessTrack('Canción', 'Artista - Topic'), { artist: 'Artista', title: 'Canción' });
});

test('buscador: sin tildes, por artista y título, sin repetir', () => {
  const songs = [{ id: '1', artist: 'Rosalía', title: 'Despechá' }, { id: '1', artist: 'Rosalía', title: 'Despechá' }, { id: '2', artist: 'Juanes', title: 'La camisa negra' }];
  assert.deepEqual(search(songs, 'rosalia despecha').map((s) => s.id), ['1']);
  assert.deepEqual(search(songs, 'CAMISA').map((s) => s.id), ['2']);
  assert.deepEqual(search(songs, 'zzz'), []);
});

test('al ritmo: notas en orden y separadas', () => {
  const notes = buildNotes(parseLrc(LRC));
  assert.ok(notes.length > 10);
  // o van a la vez en carriles distintos (doble) o separadas, también después de una larga
  for (let i = 1; i < notes.length; i++) {
    const [a, b] = [notes[i - 1], notes[i]];
    assert.ok(a.time === b.time ? a.lane !== b.lane : b.time - a.time - (a.hold ?? 0) >= 0.31);
  }
  assert.ok(notes.every((n) => n.lane >= 0 && n.lane < 4));
});

test('al ritmo: fallar silencia y acertar devuelve el sonido', () => {
  const notes = [{ time: 1, lane: 0 }, { time: 2, lane: 1 }, { time: 3, lane: 2 }];
  let s = tap(notes, start(), 0, 1.05);
  assert.deepEqual([s.hits, s.muted, s.score], [1, false, 100]);
  s = expire(notes, s, 2.5); // la segunda se escapa
  assert.deepEqual([s.muted, s.streak], [true, 0]);
  s = tap(notes, s, 2, 3.15);
  assert.deepEqual([s.muted, s.hits, s.score], [false, 2, 160]);
  s = tap(notes, s, 3, 3.2); // tocar sin nota también es fallo
  assert.equal(s.muted, true);
});

test('niveles: opciones, tiempo, densidad de notas y margen', () => {
  const lines = parseLrc(LRC);
  for (const [level, n] of [['facil', 2], ['medio', 4], ['dificil', 6]]) {
    const qs = buildQuestions(lines, () => 0.4, level);
    assert.ok(qs.length > 0, level);
    assert.ok(qs.every((q) => new Set(q.options).size === n && q.options.includes(q.answer)), level);
  }
  const [easy, mid, hard] = ['facil', 'medio', 'dificil'].map((l) => buildNotes(lines, l));
  assert.ok(easy.length < mid.length && mid.length < hard.length);
  assert.deepEqual([easy, mid, hard].map((list) => new Set(list.map((n) => n.lane)).size), [3, 4, 5]);
  const doubles = (list) => list.filter((n, i) => n.time === list[i - 1]?.time).length;
  assert.ok(doubles(easy) === 0 && doubles(mid) > 0 && doubles(hard) > doubles(mid));
  const one = [{ time: 1, lane: 0 }];
  assert.equal(tap(one, start(), 0, 1.25, 'facil').hits, 1);
  assert.equal(tap(one, start(), 0, 1.25, 'dificil').hits, 0);
  assert.equal(recordKey('letra', 'medio', 'x'), 'x');
  assert.equal(recordKey('ritmo', 'dificil', 'x'), 'ritmo:dificil:x');
});

test('rangos según los aciertos', () => {
  assert.equal(rank(1).icon, '👑');
  assert.equal(rank(0).name, 'Calentando altavoces');
});

test('rayo: se carga con aciertos, dobla puntos y no deja que se calle', () => {
  const notes = Array.from({ length: 30 }, (_, i) => ({ time: i + 1, lane: 0 }));
  let s = start();
  assert.equal(boost(s, 0), s); // vacío no hace nada
  for (let i = 0; i < 20; i++) s = tap(notes, s, 0, i + 1);
  assert.equal(s.charge, 20);
  s = boost(s, 20.5);
  const before = s.score;
  s = tap(notes, s, 0, 21);
  assert.equal(s.score - before, 100 * 3 * 2); // racha ×3, rayo ×2
  s = tap(notes, s, 1, 21.5); // fallo con rayo: sigue sonando
  assert.deepEqual([s.muted, s.streak], [false, 0]);
  assert.equal(tap(notes, s, 1, 40).muted, true); // ya sin rayo
});

test('rayo en la letra: quita la mitad y conserva la buena', () => {
  assert.equal(halve(['a', 'b', 'c', 'd'], 'c').length, 2);
  assert.ok(halve(['a', 'b', 'c', 'd', 'e', 'f'], 'f').includes('f'));
});

test('artistas con estilo propio, también en colaboraciones', () => {
  assert.deepEqual(artistsIn('Feid · LUNA').map((a) => a.id), ['feid']);
  assert.deepEqual(artistsIn('Bad Bunny · X (con J Balvin)').map((a) => a.id), ['j-balvin']);
  assert.deepEqual(artistsIn('Carlos Vives y Shakira · La Bicicleta').map((a) => a.id), ['carlos-vives', 'shakira']);
  assert.deepEqual(artistsIn('Shakira y Alejandro Sanz · La Tortura').map((a) => a.id), ['shakira']);
  assert.deepEqual(artistsIn('Bad Bunny · DtMF'), []);
});

test('pista en perspectiva: en la línea de toque la nota está en su carril y al fondo es pequeña y centrada', () => {
  const hit = project(laneX(0, 4), 0, 0.88, 0.1);
  assert.deepEqual([hit.x, hit.y, hit.scale], [laneX(0, 4), 0.88, 1]);
  const far = project(laneX(0, 4), 1, 0.88, 0.1);
  assert.ok(far.scale < 0.3 && far.x > 0.35 && far.y < 0.35);
});

test('el fondo encaja en móviles bajos y altos: la línea de toque queda siempre dentro', () => {
  for (const height of [280, 360, 520]) {
    const { hit, vanish } = fit(390, height, ARTISTS[0]);
    assert.ok(hit > 0.8 && hit < 0.95 && vanish < 0.4, `${height}: ${hit} ${vanish}`);
  }
});

test('la pestaña Colombia sale del artista, colaboraciones incluidas', () => {
  for (const name of ['Karol G', 'KAROL G y Tiësto', 'Beéle', 'Shakira', 'Sebastián Yatra', 'J Balvin']) assert.ok(isColombian(name), name);
  for (const name of ['Bad Bunny', 'Camilosexto', 'Oasis', 'Natalia']) assert.ok(!isColombian(name), name);
});

test('pulso del fondo: salta al sonar una nota y se apaga en los silencios', () => {
  const notes = [{ time: 10, lane: 0 }];
  assert.equal(beat(notes, 10).kick, 1);
  assert.ok(beat(notes, 10.5).kick < 0.1);
  assert.equal(beat(notes, 20).energy, 0);
});

test('estrellas: mismos cortes que el rango', () => {
  assert.deepEqual([0, 0.29, 0.3, 0.6, 0.85, 1].map(stars), [0, 0, 1, 2, 3, 3]);
});

test('se guarda lo mejor de cada nivel: una partida peor no quita estrellas y los récords antiguos siguen', () => {
  const store = { 'atrapa.recent': JSON.stringify([{ id: 'vieja', name: 'v', best: 900 }]) };
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  saveScore('a', 'A', 500, 0.9);
  saveScore('a', 'A', 700, 0.4);
  saveScore('dificil:a', 'A', 100, 0.35);
  saveScore('vieja', 'v', 300, 0.7);
  const get = (id) => loadRecent().find((r) => r.id === id);
  assert.deepEqual([get('a').best, get('a').ratio, get('dificil:a').ratio], [700, 0.9, 0.35]);
  assert.deepEqual([get('vieja').best, get('vieja').ratio], [900, 0.7]);
  delete globalThis.localStorage;
});

test('notas largas: suman mientras se mantienen, soltar antes no es fallo', () => {
  const notes = [{ time: 1, lane: 0, hold: 2 }];
  const held = tap(notes, start(), 0, 1);
  assert.equal(held.score, 100);
  assert.equal(keep(held, 2).score, 200);
  const done = keep(keep(held, 2), 5);
  assert.deepEqual([done.score, done.holds], [300, {}]);
  const early = release(keep(held, 1.5), 0, 2);
  assert.deepEqual([early.score, early.holds, early.muted, early.streak], [200, {}, false, 1]);
  assert.equal(keep(early, 3).score, 200);
  assert.equal(release(start(), 0, 1).score, 0);
});

test('la última sílaba de una frase con silencio detrás es larga', () => {
  const notes = buildNotes([{ time: 1, text: 'uno dos' }, { time: 6, text: 'tres' }, { time: 7, text: 'cuatro cinco' }], 'facil');
  assert.ok(notes.some((n) => n.hold > 1) && notes.every((n) => !n.hold || n.hold <= 1.8));
});

test('escribir: cada nivel da menos pistas, con huecos que dan tiempo y no se solapan', () => {
  const lines = parseLrc(LRC);
  for (const level of ['facil', 'medio', 'dificil']) {
    const qs = buildSpelling(lines, () => 0.4, level);
    const { min, max, pace } = LEVELS[level].escribir;
    assert.ok(qs.length > 0, level);
    qs.forEach((q, i) => {
      const text = q.before + q.answer + q.after;
      assert.ok(lines.some((l) => l.text.toLowerCase() === text.toLowerCase()), text);
      assert.ok(q.answer.length >= min && q.answer.length <= max);
      assert.ok(q.close - q.open > (q.answer.length - q.given.length) * pace);
      assert.ok(i === 0 || q.open >= qs[i - 1].close);
      if (q.keys) assert.ok([...q.answer].every((l) => q.keys.some((k) => matches(l, k))));
    });
  }
  const [easy, mid, hard] = ['facil', 'medio', 'dificil'].map((l) => buildSpelling(lines, () => 0.4, l)[0]);
  assert.ok(easy.given.length > 1 && easy.keys.length < 20);
  assert.deepEqual([mid.given, mid.keys, hard.given], [[0], null, []]);
});

test('escribir: tildes y ñ no hacen falta, y lo que no cabe en el teclado se descarta', () => {
  assert.ok(matches('ñ', 'n') && matches('ñ', 'ñ') && matches('á', 'a') && !matches('a', 'e'));
  assert.equal(new Set(ROWS.join('')).size, 27);
  assert.deepEqual(buildSpelling([{ time: 5, text: '안녕하세요 반갑습니다 여러분' }, { time: 12, text: '사랑해요 정말로 고마워요' }]), []);
  assert.deepEqual(reveal([1, 2, 3, 4]), [2, 4]);
  assert.deepEqual(reveal([3]), []); // siempre queda algo por escribir
});

test('escribir: los fallos restan puntos, sin bajar de 50', () => {
  const q = { open: 0, time: 5, close: 10 };
  assert.equal(points(q, 6, 0).total - points(q, 6, 0, 2).total, 50);
  assert.equal(points(q, 10, 0, 9).total, 50);
  assert.equal(recordKey('escribir', 'medio', 'x'), 'escribir:x');
});

test('cada tres fallos se restan puntos, sin bajar de cero', () => {
  let s = { score: 400, fails: 0 };
  const seen = [];
  for (let i = 0; i < 9; i++) seen.push((s = fail(s, 'letra')).score);
  assert.deepEqual(seen, [400, 400, 250, 250, 250, 100, 100, 100, 0]);
  assert.equal(s.lost, 100); // solo lo que quedaba
});

test('al ritmo: los fallos restan al tercero, y con el boost no cuentan', () => {
  let s = { ...start(), score: 2000 };
  for (let i = 0; i < 2; i++) s = tap([], s, 0, i);
  assert.deepEqual([s.score, s.fails, s.last], [2000, 2, 'Fallo']);
  s = tap([], { ...s, boostUntil: 10 }, 0, 5);
  assert.deepEqual([s.score, s.fails], [2000, 2]);
  s = tap([], s, 0, 20);
  assert.deepEqual([s.score, s.fails, s.last], [1500, 3, '−500']);
});

test('catálogo: más de 20 canciones por artista con estilo propio, completas y sin repetir', () => {
  const read = (name) => JSON.parse(readFileSync(new URL(`../src/${name}.json`, import.meta.url)));
  const all = [...read('songs'), ...read('catalogo')];
  for (const a of ARTISTS) assert.ok(all.filter((s) => a.match.test(s.artist)).length > 20, a.name) // solo vídeos oficiales sin letra y con la sincronización comprobada;
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
  for (const s of all) assert.ok(/^[\w-]{11}$/.test(s.id) && s.title && s.artist && s.lrc > 0, s.title);
});

test('desfase: mueve la letra con el vídeo y descarta lo que quede antes de empezar', () => {
  const lines = parseLrc('[00:02.00] uno\n[00:10.00] dos');
  assert.deepEqual(shift(lines, 15.5).map((l) => l.time), [17.5, 25.5]);
  assert.deepEqual(shift(lines, -5).map((l) => l.text), ['dos']);
  assert.equal(shift(lines, undefined), lines);
});

test('intro: no se juega con saludos sueltos, pero una estrofa de verdad se respeta', () => {
  const song = (head) => parseLrc([...head, ...Array.from({ length: 10 }, (_, i) => `[00:${30 + i * 3}.00] esta parte ya es la canción ${i}`)].join('\n'));
  const starts = (head) => skipIntro(song(head))[0].time;
  assert.equal(starts(['[00:00.04] Rudeboyz']), 30); // sello y silencio
  assert.equal(starts(['[00:04.00] La vida es buena', '[00:06.00] Te lo dice Carlos']), 30);
  assert.equal(starts(['[00:20.00] (Capital music)']), 30); // entre paréntesis
  assert.equal(starts(['[00:05.00] perteneciste a una raza antigua', '[00:08.00] de pies descalzos y de sueños blancos', '[00:11.00] fuiste polvo polvo eres piénsalo']), 5); // estrofa
  assert.equal(starts(['[00:01.00] arranca cantando sin avisar', '[00:04.00] y sigue con la primera estrofa', '[00:08.00] que no para hasta el estribillo entero', '[00:13.00] y todavía queda un poco más de letra']), 4); // da tiempo a prepararse
  assert.equal(skipIntro(song([])).length, 10);
});

test('la pregunta no sale en la intro ni a mitad de un solo: pocos segundos antes de su frase', () => {
  const song = parseLrc(['[00:20.00] caminando bajo la lluvia intensa', '[00:25.00] despierto cantando otra mañana', '[01:10.00] corazones buscando nuevas estrellas', '[01:15.00] volvemos juntos hasta la montaña'].join('\n'));
  for (const level of Object.keys(LEVELS)) {
    for (const [mode, build] of [['letra', buildQuestions], ['escribir', buildSpelling]]) {
      const made = build(song, () => 0.3, level);
      assert.ok(made.length, mode + level);
      for (const q of made) assert.ok(q.open >= q.time - LEVELS[level][mode].lead - 3.01 && q.open <= q.time, `${mode} ${level}: sale a ${q.open} y se canta a ${q.time}`);
    }
  }
});

test('los vídeos que enseñan la letra no valen', () => {
  for (const t of ['TQG (Letra/Lyrics)', 'Flowers (Official Lyric Video)', 'Gypsy [Sub. Español]', 'Normal (Versión Karaoke)', 'LETRA - Jordan']) assert.ok(showsLyrics(t), t);
  for (const t of ['Provenza (Official Video)', 'Mi Gente', 'SENDÉ (Visualizer)', 'Deletreando', 'Submarino']) assert.ok(!showsLyrics(t), t);
});
