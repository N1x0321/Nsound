import { useEffect, useState } from 'react';

const query = (q) => window.matchMedia(q).matches;

// Ordenador o tableta en horizontal: caben el vídeo en medio y los marcadores a los lados
const BIG = '(orientation: landscape) and (min-width: 1000px) and (min-height: 560px)';

/** Si se juega con el dedo y si la pantalla está en horizontal (ahí el teclado del móvil no deja sitio al vídeo). */
export function useScreen() {
  const read = () => ({ touch: query('(pointer: coarse)'), wide: query('(orientation: landscape)'), big: query(BIG) });
  const [screen, setScreen] = useState(read);
  useEffect(() => {
    const change = () => setScreen(read());
    const queries = ['(pointer: coarse)', '(orientation: landscape)', BIG].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener('change', change));
    return () => queries.forEach((q) => q.removeEventListener('change', change));
  }, []);
  return screen;
}

/** Hueco que deja libre el teclado del móvil: { top, height }, o null si está cerrado. */
export function useRoom(on) {
  const [room, setRoom] = useState(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return undefined;
    const measure = () => setRoom(window.innerHeight - view.height > 120 ? { top: Math.round(view.offsetTop), height: Math.round(view.height) } : null);
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => {
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
      setRoom(null);
    };
  }, [on]);
  return room;
}
