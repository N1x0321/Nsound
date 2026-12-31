import { arte } from './Track.jsx';

/** Fondo de los lados en pantallas anchas: la imagen del artista, desenfocada. En el móvil no se ve ni se descarga. */
export default function Wall({ theme }) {
  return <div className="wall" aria-hidden="true" style={{ '--pared': `url(${arte((theme.id === 'nsound' ? 'pista-' : 'menu-') + theme.id)})`, backgroundColor: theme.page }} />;
}
