import logo from '../arte/marca/logo.webp';
import '../estilos/carga.css';

export default function Carga({ progress, error }) {
  return (
    <div className="screen load">
      <img className="logo" src={logo} alt="Nsound" />
      <h1>EL GOLPE</h1>
      {error ? (
        <>
          <p className="load-error">{error}</p>
          <button onClick={() => location.reload()}>Reintentar</button>
        </>
      ) : (
        <>
          <p>Montando la ciudad…</p>
          <div className="bar"><i style={{ width: `${progress * 100}%` }} /></div>
        </>
      )}
    </div>
  );
}
