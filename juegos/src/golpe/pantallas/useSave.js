import { useSyncExternalStore } from 'react';
import { getSave, onSave } from '../motor/guardado.js';

/** Dinero, compras, conjunto y calidad, siempre al día. */
export const useSave = () => useSyncExternalStore(onSave, getSave);

/** Deja a la vista lo elegido cuando la lista se desliza. */
export const inView = (on) => (li) => {
  if (!on || !li) return; const list = li.parentElement, a = li.getBoundingClientRect(), b = list.getBoundingClientRect();
  if (a.left < b.left || a.right > b.right) list.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
  if (a.top < b.top || a.bottom > b.bottom) list.scrollTop += a.top + a.height / 2 - b.top - b.height / 2;
};
