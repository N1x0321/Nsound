# Atrapa la letra (prototipo)

Juego para móvil: suena una canción de YouTube y falta una palabra de la letra sincronizada (de [LRCLIB](https://lrclib.net)).

Las canciones del menú salen de YouTube Music: `node scripts/ytmusic.mjs` (también al publicar).

```bash
npm install
npm run dev    # en el PC
npm test
```

Está publicado en https://n1x0321.github.io/Nsound/juegos/ (se actualiza solo al llegar cambios a `main`).

## Publicar en Vercel (opcional)

1. En vercel.com: **Add New → Project** y elige el repositorio `Nsound`.
2. En **Root Directory**, elige `juegos`. Vercel detecta Vite solo.
3. **Deploy**. Cada `git push` a una rama crea una versión de prueba.

# El Golpe

Juego de atracos en tercera persona (2.5D) en la ciudad de los fondos de Nsound. Con `npm run dev`, en `/golpe/`.

Código en `src/golpe/`, cada cosa en su apartado:

| Carpeta | Qué hay |
|---|---|
| `pantallas/` | Todo lo que se ve encima del juego, en React: `inicio/` (contratos, tienda, vestuario y ajustes), marcador, mapa, controles, pausa y final |
| `estilos/` | Un CSS por pantalla |
| `motor/` | Las reglas: partida, tiros, guardias, policía, perros, acciones, cámara, teclado y sonido |
| `mundo/` | La ciudad en 3D: locales, mansión, calle, suelo, cielo, muebles, coches y luces |
| `personajes/` | El chico: sus hojas (las del HQ), las posturas con armas, máscara y bolsos, y el relieve. `arte/gente` guarda a los vecinos y la policía ya vestidos |
| `datos/` | Lo que más se retoca: locales, botín, precios, armas, ropa, rutas y muebles |
| `arte/` | Imágenes y modelos por tipo; créditos en `arte/LEEME.md` |

Cómo se alarga y se piensa el juego:

- **Inicio** (`motor/vestibulo.js` y `pantallas/inicio/`): es el búnker de verdad, en 3D. Cada sección lleva la cámara a su sala: la mesa de planes, el arsenal con el expositor, el vestuario y la tarima de los coches.
- **Tienda** (`datos/tienda.js`): armas, equipo, acabados, pañuelos y vehículos, con su precio y su efecto. Cada pieza se modela en `mundo/escaparate.js` y gira en el expositor.
- **Contratos** (`datos/contratos.js`): once golpes encadenados con pasos, estrellas y objetos que hacen falta para el final.
- **Entorno** (`datos/seguridad.js` y `motor/entorno.js`): pistas con la clave de cada local, tarjetas, ordenadores, luz, música, uniformes y cerraduras. La clave cambia en cada partida.
- **Coches** (`motor/conducir.js`, `mundo/coches/` y `datos/coches.js`): todos los de la calle se conducen. Salir de la ciudad con el botín en el maletero es escapar.
- **Calle** (`datos/calle.js` y `mundo/calle/`): mobiliario, semáforos que regulan el tráfico y objetos sueltos que los coches mandan volando.
- **Ciudad** (`datos/ciudad.js`): los barrios, sus calles y las avenidas que los unen. `datos/distritos.js` llena cada manzana, `datos/lugares.js` tiene los sitios singulares y `datos/villas.js` las parcelas de las mansiones. Se dibuja en `mundo/ciudad/`: de lejos en tres dibujos, de cerca repitiendo moldes y solo lo que hay alrededor.
- **Aparato y memoria** (`motor/equipo.js`): detecta el dispositivo y fija el presupuesto de cada nivel (distancias, texturas, coches, gente). Lo que queda lejos se libera con `scrap()` y se reconstruye igual al volver. Si la página murió a mitad de partida, la siguiente vez arranca un nivel por debajo.
- **Calles** (`motor/calles.js`): carriles, giros y GPS. **Servicios, encargos y partida guardada:** `motor/servicios.js`, `motor/encargos.js` y `motor/memoria.js`, con sus datos en `datos/servicios.js`.
- **Plantas** (`datos/interiores.js`): cada sala es una receta de muebles; las pruebas comprueban que se llega a todo.

- **Personajes** (`motor/figuras.js`): cada persona es una lámina con relieve que sabe hacia dónde mira: enseña frente, perfil o espalda según la cámara, gira entre vista y vista, respira y coge la luz del neón. El chico se monta al vuelo con su ropa, su arma y su mochila Shark; los demás salen de `arte/gente`.
- **Más vecinos** (`herramientas/gente/`): `tipos.js` dice de qué conjunto sale cada uno y con qué ropa, piel, pelo y ojos. Con `npx vite` abierto, `herramientas/gente/index.html` prepara su hoja: `await bake('civ0')` en la consola la devuelve con su relieve y sus medidas.
- **Búnker** (`datos/refugio.js`, `mundo/bunker.js`, `motor/montacoches.js`): el HQ está bajo tierra. En la calle solo se ve el Almacén 82; su montacoches une las dos puntas, a pie o conduciendo, y prepara la ciudad mientras sube.
- **Interiores** (`datos/interiores.js` y `datos/grupos.js`): primero se colocan los conjuntos (cama con mesillas y tele enfrente, sofá con mesa y sillones, cocina seguida, puesto de barbero…) y después las piezas sueltas en el hueco más holgado. En los locales, lo de en medio va en filas. `test/interiores.test.js` vigila que no vuelvan las dos camas ni el baño en el dormitorio.
- **Autobús**: circula con el tráfico, para en las marquesinas (`BUS_STOPS` en `datos/servicios.js`) y desde cada parada se viaja a otro barrio.

`motor/avisos.js` es el puente: el motor publica lo que pasa y React lo pinta. Para cambiar un precio, un botín o un conjunto basta con tocar `datos/`.
