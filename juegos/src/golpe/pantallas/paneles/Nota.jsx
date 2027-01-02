import { useEffect, useRef, useState } from 'react';
import { drawClue } from '../../mundo/aparatos.js';

/** Una pista de cerca. Con varias, se pasa de una a otra. */
export default function Nota({ notes, i: first }) {
  const [i, setI] = useState(first), ref = useRef(null), n = notes[i];
  useEffect(() => { drawClue(ref.current, n.clue, n.code, n.order); }, [n]);
  return (
    <>
      <h3>{n.name}</h3>
      <canvas ref={ref} width="256" height="256" />
      <p className="hint">{n.help}</p>
      {notes.length > 1 && <div className="options"><button onClick={() => setI((i + notes.length - 1) % notes.length)}>‹</button><span>{i + 1} / {notes.length}</span><button onClick={() => setI((i + 1) % notes.length)}>›</button></div>}
    </>
  );
}
