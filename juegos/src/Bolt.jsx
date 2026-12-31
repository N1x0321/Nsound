/** El rayo del logo: se rellena con los aciertos y, lleno, se puede tocar. */
export default function Bolt({ fill, active, onUse }) {
  const ready = fill >= 1 && !active;
  return (
    <button className={active ? 'bolt active' : ready ? 'bolt ready' : 'bolt'} disabled={!ready} onClick={onUse} onPointerDown={ready ? onUse : undefined}
      style={{ '--fill': `${Math.round(Math.min(1, fill) * 100)}%` }} aria-label={ready ? 'Activar el rayo' : 'Rayo cargando'}>
      <svg viewBox="0 0 24 32" aria-hidden="true"><path d="M15 0 3 18h7l-2 14 13-20h-7z" /></svg>
    </button>
  );
}
