export default function Pausa({ onResume, onQuit }) {
  return (
    <div className="screen dim">
      <h1>Pausa</h1>
      <button className="main" onClick={onResume}>Seguir</button>
      <button onClick={onQuit}>Abandonar el golpe</button>
    </div>
  );
}
