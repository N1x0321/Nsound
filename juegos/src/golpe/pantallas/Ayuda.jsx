const KEYS = [
  ['WASD', 'mover'], ['Mayús', 'correr'], ['Ratón', 'apuntar y disparar'], ['Q / C', 'girar'], ['G', 'máscara'], ['E', 'usar (mantener)'],
  ['F', '«¡al suelo!»'], ['R', 'recargar'], ['1-4', 'armas'], ['Rueda', 'acercar'], ['P', 'pausa'], ['M', 'silencio'],
];

export default function Ayuda() {
  return (
    <section className="help">
      <h2>Cómo se juega</h2>
      <ul className="keys">{KEYS.map(([k, v]) => <li key={k}><kbd>{k}</kbd> {v}</li>)}</ul>
      <p><b>Móvil:</b> arrastra a la izquierda para moverte y a la derecha para girar.</p>
      <p><b>Mochila:</b> lo pequeño, hasta 3 botines. <b>Bolso:</b> lo grande, de uno en uno; vas más lento y solo con pistola.</p>
      <p>Lleva el botín a un coche de escape (Purosangue negro, aro verde) y huye. Sin alarma cobras un 25 % más. Tus perros te esperan a salvo en el HQ.</p>
      <p><small>Modelos BMW M2 y Ferrari Purosangue: Ddiaz Design, CC BY-NC-SA 4.0, simplificados. GT-R: modelo de terceros, autoría por confirmar.</small></p>
    </section>
  );
}
