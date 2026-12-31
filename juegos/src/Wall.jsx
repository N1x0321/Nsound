import { arte } from './Track.jsx';

/** Fondo de los lados en pantallas anchas: la imagen del artista, desenfocada. En el móvil no se ve ni se descarga. near: su pista, reconocible y con focos. */
export default function Wall({ theme, near = false }) {
  return (
    <div className={near ? 'wall near' : 'wall'} aria-hidden="true" style={{ '--c': theme.color, '--c2': theme.color2, '--page': theme.page, '--pared': `url(${arte((near || theme.id === 'nsound' ? 'pista-' : 'menu-') + theme.id)})`, backgroundColor: theme.page }}>
      <b />{near && <i />}
    </div>
  );
}
