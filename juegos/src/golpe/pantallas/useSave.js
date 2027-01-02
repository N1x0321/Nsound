import { useSyncExternalStore } from 'react';
import { getSave, onSave } from '../motor/guardado.js';

/** Dinero, compras, conjunto y calidad, siempre al día. */
export const useSave = () => useSyncExternalStore(onSave, getSave);
