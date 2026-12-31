import { useCallback, useRef } from 'react';

/** Segundo exacto del vídeo: YouTube lo actualiza a saltos y entre uno y otro se calcula con el reloj del móvil. */
export default function useClock(player) {
  const clock = useRef({ time: -1, stamp: 0 });
  return useCallback(() => {
    const time = player.current?.time() ?? 0;
    const stamp = performance.now();
    if (time !== clock.current.time) clock.current = { time, stamp };
    return clock.current.time + Math.min(0.3, (stamp - clock.current.stamp) / 1000);
  }, [player]);
}
