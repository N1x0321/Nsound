/** Aviso mientras suena la intro: cuántos segundos faltan para empezar a jugar. */
export default function Intro({ left }) {
  return <span className="intro"><small>Intro</small><b>{Math.ceil(left)}</b></span>;
}
