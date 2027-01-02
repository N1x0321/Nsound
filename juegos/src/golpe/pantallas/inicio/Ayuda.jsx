const KEYS = [
  ['WASD', 'mover'], ['Mayús', 'correr'], ['Ratón', 'apuntar y disparar'], ['Q / C', 'girar'], ['G', 'máscara'], ['E', 'usar (mantener)'],
  ['T', 'robar tarjeta'], ['X', 'agacharse'], ['N', 'cuaderno'], ['F', '«¡al suelo!»'], ['R', 'recargar'], ['1-6', 'armas'], ['Rueda', 'acercar'], ['P', 'pausa'], ['M', 'mapa y GPS'], ['K', 'silencio'],
];

export default function Ayuda() {
  return (
    <section className="help">
      <h2>Cómo se juega</h2>
      <ul className="keys">{KEYS.map(([k, v]) => <li key={k}><kbd>{k}</kbd> {v}</li>)}</ul>
      <p><b>Piensa antes de disparar.</b> Cada local esconde su clave en algo que se ve: un reloj parado, un calendario, un disco, unas cajas pintadas… Escucha a la gente, lee el correo de los ordenadores o regístrale el móvil a un guardia.</p>
      <p><b>Usa el entorno:</b> corta la luz, sube la música para tapar el ruido, ponte un uniforme, haz saltar la alarma de un coche para atraer guardias o duérmelos por la espalda y róbales la tarjeta. Forzar siempre se puede, pero se oye.</p>
      <p><b>La ciudad:</b> diez barrios unidos por avenidas. Con M (o tocando el minimapa) abres el mapa: toca un sitio y el GPS te marca la ruta. En cada negocio acércate al mostrador y mantén E: hay hoteles donde dormir, clínica, gimnasio, barbería, recreativos, concesionario, taller con pintura y nitro… Los taxis te llevan al destino marcado. La Comuna y El Puerto son zonas peligrosas: por allí ronda el SWAT. Las marquesinas 🚌 te llevan a otro barrio por $10. En el vestuario del inicio eliges entre once conjuntos y si llevas siempre la mochila o la bolsa Shark.</p>
      <p><b>Tienda:</b> con lo que ganas compras armas, equipo, acabados, pañuelos y vehículos. El equipo se queda para siempre; el vehículo que elijas te espera en la puerta del Almacén 82. Arrastra para girar cada pieza.</p>
      <p><b>Dinero extra:</b> repartos desde el restaurante, el supermercado, la clínica o la boutique; cuatro carreras (columnas amarillas) y 30 discos de oro escondidos.</p>
      <p><b>Gráficos:</b> se ajustan solos a tu aparato. Si el navegador se queda corto de memoria, la próxima vez bajan un nivel; también puedes elegirlos tú aquí arriba.</p>
      <p><b>Guardar:</b> se guarda solo cada medio minuto si estás tranquilo, al pausar y al dormir en el búnker o en tu habitación de hotel. En el inicio, «Continuar» te deja donde estabas.</p>
      <p><b>Al volante:</b> cualquier coche de la calle se puede llevar. W y S acelerar y frenar, A y D girar, Espacio freno de mano para derrapar, F claxon, R radio, X luces, Mayús nitro (si lo instalas) y E bajar. Lo que subas al coche queda en el maletero, y con el botín dentro basta con salir de la ciudad por cualquier calle.</p>
      <p><b>Móvil:</b> arrastra a la izquierda para moverte y a la derecha para girar.</p>
      <p><b>Mochila:</b> lo pequeño, hasta 3 botines. <b>Bolso:</b> lo grande, de uno en uno; vas más lento y solo con pistola.</p>
      <p>Lleva el botín a un coche de escape (Purosangue negro, aro verde) y huye. Sin alarma cobras un 25 % más. Tus perros te esperan a salvo en el búnker.</p>
      <p><small>Tenis: Vincent Page, SRUSH651 y Roberto Domínguez; Rolls: ig.ghazigfx; portátil: fabfancy6; móvil: Imagigoo (Sketchfab, CC BY 4.0), simplificados. Coches de calle y SWAT: Mint (CC0). Motores: grabaciones de Sonniss.com (GDC). Modelos BMW M2 y Ferrari Purosangue: Ddiaz Design, CC BY-NC-SA 4.0, simplificados. Patrulla (GT-R) y Ferrari 458: modelos de terceros, autoría por confirmar.</small></p>
    </section>
  );
}
