import { useEffect, useRef } from 'react';

/** Teclado físico: `handlers` asocia cada tecla (en minúscula) con lo que hace al pulsarla; `ups`, al soltarla. */
export default function useKeys(handlers, ups = {}) {
  const current = useRef(handlers);
  current.current = handlers;
  const released = useRef(ups);
  released.current = ups;
  useEffect(() => {
    const down = (e) => {
      // Sin repetición al mantener pulsada, sin atajos del navegador y sin robar lo que se escribe
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input:not(.ink), textarea')) return;
      const action = current.current[e.key.toLowerCase()];
      if (!action) return;
      e.preventDefault();
      action();
    };
    const up = (e) => released.current[e.key.toLowerCase()]?.();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}
