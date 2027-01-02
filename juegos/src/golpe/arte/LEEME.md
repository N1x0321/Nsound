# Arte de «El Golpe»

- **Personaje, perros, fachadas, interiores, cielo y plantas:** recortados de los fondos de Nsound (`fondos-realistas-1`), creados por Nico (N1x0321).
  Cada pieza guarda su color (`.webp`) y su distancia real en metros (`piezas.json` de su carpeta) para montarla en 3D.
- **Mochila y bolso tiburón:** dibujos aportados por Nico.
- **`coches/`** (los del HQ 3D, con sus materiales y texturas; cada uno tiene versión ligera, versión `-cerca` y atlas `.webp`). Modificados para el juego:
  simplificados, ruedas separadas, materiales retocados, matrícula inventada y lluvia.
  - `m2` y `puro` (BMW M2 G87 y Ferrari Purosangue): Ddiaz Design, https://sketchfab.com/ddiaz-design, CC BY-NC-SA 4.0
    (http://creativecommons.org/licenses/by-nc-sa/4.0/). Estas versiones mantienen la misma licencia: **sin uso comercial**.
  - `rolls` (Rolls-Royce Phantom): ig.ghazigfx, https://sketchfab.com/ig.ghazigfx, CC BY 4.0.
  - `huida` (Purosangue negro «edición juego» del HQ): parte del Purosangue de Ddiaz Design, con kit ancho de carbono; conserva CC BY-NC-SA 4.0.
  - `patrulla` (GT-R de policía «edición juego» del HQ) y `ferrari` (Ferrari 458): parten de modelos de terceros, autor y licencia por confirmar (ver `NOTICE`).
  - Para estrenar un coche: añadirlo aquí y en `mundo/coches/modelos.js`, y asignarle papel en `datos/coches.js` (`PATROL` y `ESCAPE`).
  - `calle/` (SWAT, taxi, sedanes, compactos, furgoneta, camioneta, motos…): modelos de Mint (https://mint.gg), licencia CC0 1.0, retocados para el HQ y
    preparados aquí: versión ligera con color por vértice, `-cerca` con textura y ruedas separadas.
  - `sonido/`: bucles sacados de las grabaciones del HQ (paquetes «GDC Game Audio Bundle» de Sonniss.com, libres de pagos para juegos; no se pueden
    revender sueltas ni usar para entrenar inteligencia artificial). Detalle en `site/hq/sonidos/CREDITOS.txt`.
  - Sonido de motor: `coches/sonido/<modelo>.json` con `{ "bucles": [{ "rev": 0…1, "audio": base64 }], "arranque": base64 }`.
    Se funden según las vueltas; el coche que no lo tenga suena sintetizado.
- **`objetos/`** (del HQ 3D de Nsound, simplificados; CC BY 4.0 según los metadatos de cada archivo, http://creativecommons.org/licenses/by/4.0/):
  Air Jordan 1 J Balvin, de Vincent Page; Dunk High Syracuse, Jordan 4 Lightning y Air Force 1 Off-White, de SRUSH651; Snkrs Luivi, de Roberto Domínguez;
  Nitro V 15, de fabfancy6; Galaxy S23 Ultra, de Imagigoo. Modelos no oficiales; las marcas son de sus dueños.
- **Fachadas nuevas, muebles y ventanas con vida:** hechos por código (`mundo/fachadas.js`, `mundo/objetos.js` y `mundo/ventanas.js`).
- **Mobiliario urbano, plantas, semáforos, motos y palomas:** hechos por código (`mundo/calle/`).
