import { useEffect, useRef } from 'react';

/** Teclado físico: `handlers` asocia cada tecla (en minúscula) con lo que hace. */
export default function useKeys(handlers) {
  const current = useRef(handlers);
  current.current = handlers;
  useEffect(() => {
    const down = (e) => {
      // Sin repetición al mantener pulsada, sin atajos del navegador y sin robar lo que se escribe
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
      const action = current.current[e.key.toLowerCase()];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);
}
