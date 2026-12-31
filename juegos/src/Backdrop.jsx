import { memo, useCallback, useMemo, useRef } from 'react';
import Track from './Track.jsx';
import { buildNotes } from './rhythm.js';
import { beat } from './track.js';
import useClock from './useClock.js';

const COLORS = ['#ff2d4b', '#1f9bff', '#2fe06a', '#ffb91f'];
const REST = { kick: 0, since: 9, side: 1, energy: 0.25 };

/** El escenario del artista, latiendo con la canción, detrás de la letra. */
export default memo(function Backdrop({ theme, lines, player, playing, boost }) {
  const notes = useMemo(() => buildNotes(lines), [lines]);
  const read = useClock(player);
  const state = useRef({});
  state.current = { notes, playing, boost };
  const live = useCallback(() => {
    const { notes: list, ...rest } = state.current;
    const song = read();
    return { ...rest, song, pulse: rest.playing ? beat(list, song) : REST };
  }, [read]);
  return <div className="backdrop"><Track theme={theme} lanes={0} colors={COLORS} live={live} /></div>;
});
