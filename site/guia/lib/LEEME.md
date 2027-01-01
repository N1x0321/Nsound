# three.js para la guía

`three.js` es [three.js](https://threejs.org) 0.160.0 (licencia MIT, el aviso va dentro del archivo), con solo lo que usa la guía y servido desde esta web para no depender de otro servidor.

Para rehacerlo: `npm i esbuild three@0.160.0`, un `entrada.js` que exporte lo que importa `../escena.js` (más `GLTFLoader`, `MeshoptDecoder`, `RoundedBoxGeometry` y `OrbitControls` de `three/examples/jsm`) y:

```
npx esbuild entrada.js --bundle --minify --format=esm --target=es2020 --legal-comments=inline --outfile=three.js
```
