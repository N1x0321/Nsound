import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestions, offsetFromTap, points, LEAD } from '../src/game.js';
import { guessTrack, parseLrc, pickSynced, videoId } from '../src/lyrics.js';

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
});

test('enlaces y títulos de YouTube', () => {
  for (const u of ['https://youtu.be/abcdefghijk?si=x', 'https://www.youtube.com/watch?v=abcdefghijk&t=2',
    'music.youtube.com/watch?v=abcdefghijk', 'https://youtube.com/shorts/abcdefghijk']) assert.equal(videoId(u), 'abcdefghijk');
  assert.equal(videoId('https://vimeo.com/123'), null);
  assert.equal(videoId(''), null);
  assert.deepEqual(guessTrack('Artista - Canción (Official Video)', 'x'), { artist: 'Artista', title: 'Canción' });
  assert.deepEqual(guessTrack('Canción', 'Artista - Topic'), { artist: 'Artista', title: 'Canción' });
});

test('sincronizar con un toque: intro más larga o más corta que la de la letra', () => {
  assert.equal(offsetFromTap({ time: 5 }, 12.25), 7);
  assert.equal(offsetFromTap({ time: 20 }, 14.25), -6);
});
