// Caja de herramientas para construir: piezas con relieve, materiales, luces y mallas agrupadas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S } from '../datos/ciudad.js';
import { PIEZAS, images } from './imagenes.js';
import { canvasOf, tex, flat, surface, TILE, glowTexture } from './texturas.js';

const mats = new Map(), geos = new Map();
/** Gira el tono de una pieza para dar a cada local su propio neón. */
function tint(img, hue) {
  const c = canvasOf(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, a = (hue * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
  const m = [0.213 + co * 0.787 - si * 0.213, 0.715 - co * 0.715 - si * 0.715, 0.072 - co * 0.072 + si * 0.928, 0.213 - co * 0.213 + si * 0.143, 0.715 + co * 0.285 + si * 0.14, 0.072 - co * 0.072 - si * 0.283, 0.213 - co * 0.213 - si * 0.787, 0.715 - co * 0.715 + si * 0.715, 0.072 + co * 0.928 + si * 0.072];
  for (let i = 0; i < p.length; i += 4) { const r = p[i], v = p[i + 1], b = p[i + 2]; p[i] = r * m[0] + v * m[1] + b * m[2]; p[i + 1] = r * m[3] + v * m[4] + b * m[5]; p[i + 2] = r * m[6] + v * m[7] + b * m[8]; }
  g.putImageData(d, 0, 0);
  return c;
}
function pieceMat(name, hue = 0) {
  const key = name + hue;
  if (!mats.has(key)) { const img = images.get(name); mats.set(key, flat({ map: tex(hue ? tint(img, hue) : img), alphaTest: 0.5, side: THREE.DoubleSide })); }
  return mats.get(key);
}
function pieceGeo(name) {
  if (geos.has(name)) return geos.get(name);
  const p = PIEZAS[name], raw = atob(p.z), n = p.nx * p.ny, q = new Uint16Array(n);
  for (let i = 0; i < n; i++) q[i] = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8);
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let j = 0; j < p.ny; j++) for (let i = 0; i < p.nx; i++) {
    const k = j * p.nx + i, z = p.lo + ((q[k] - 1) / 65534) * (p.hi - p.lo), u = p.u[0] + ((p.u[1] - p.u[0]) * i) / (p.nx - 1), v = p.v[0] + ((p.v[1] - p.v[0]) * j) / (p.ny - 1);
    pos[k * 3] = (p.CX + z * (u - 0.5) * p.K - p.x0) * S;
    pos[k * 3 + 1] = (p.CH + z * p.K * ((0.5 - v) * 0.5625 + p.SH)) * S;
    pos[k * 3 + 2] = (p.z0 - z) * S;
    uv[k * 2] = i / (p.nx - 1); uv[k * 2 + 1] = 1 - j / (p.ny - 1);
    if (i < p.nx - 1 && j < p.ny - 1) { const a = k, b = k + 1, c = k + p.nx, d = c + 1; if (q[a] && q[b] && q[c]) idx.push(a, c, b); if (q[b] && q[c] && q[d]) idx.push(b, c, d); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
  geos.set(name, g);
  return g;
}
const piece = (name, hue) => new THREE.Mesh(pieceGeo(name), pieceMat(name, hue));

const drop = function () { this.array = null; };
/** Aligera una malla fija: normales y colores en enteros, y fuera la copia en memoria en cuanto está en la tarjeta. */
export function slim(g, bright = false) {
  const n = g.attributes.normal, c = g.attributes.color; if (!g.boundingSphere) g.computeBoundingSphere(); g.computeBoundingBox();
  if (n && n.array instanceof Float32Array) { const q = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(n.array[i * 3 + k] * 127); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); }
  if (c && c.array instanceof Float32Array && c.itemSize === 3) { const q = bright ? new Float32Array(c.count * 4) : new Uint16Array(c.count * 4); for (let i = 0; i < c.count; i++) { for (let k = 0; k < 3; k++) q[i * 4 + k] = bright ? c.array[i * 3 + k] : Math.round(Math.min(1, c.array[i * 3 + k]) * 65535); q[i * 4 + 3] = bright ? 1 : 65535; } g.setAttribute('color', bright ? new THREE.Float16BufferAttribute(q, 4) : new THREE.BufferAttribute(q, 4, true)); }
  return loose(g);
}
/** Suelta la copia de una malla que no va a cambiar. */
export function loose(g) { for (const a of Object.values(g.attributes)) if (!a.isInstancedBufferAttribute) a.onUpload(drop); if (g.index) g.index.onUpload(drop); return g; }
/** Libera un grupo entero: mallas propias y lo que solo usaba él. Los materiales compartidos se quedan. */
export function scrap(g) { g.traverse((o) => { if (o.isSprite) { o.material.dispose(); return; } if (!o.geometry) return; o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); const m = o.material; if (m?.userData?.own) { m.map?.dispose(); m.dispose(); } }); g.removeFromParent(); }

/** Una lámpara a medio metro no debe quemar lo blanco: la luz directa se comprime. */
function soft(m) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse=reflectedLight.directDiffuse/(1.+reflectedLight.directDiffuse*2.4);reflectedLight.indirectDiffuse*=.92;reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.45));{vec3 tot=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;float m=max(tot.r,max(tot.g,tot.b));if(m>.5){float q=(.5+(m-.5)/(1.+(m-.5)*5.))/m;reflectedLight.directDiffuse*=q;reflectedLight.indirectDiffuse*=q;}}'); }; m.customProgramCacheKey = () => 'suave'; return m; }

export function createKit(scene, low) {
  const spin = []; // animaciones sueltas: se llaman en cada fotograma
  const lights = []; // todas las luces de la ciudad; solo se encienden las cercanas
  const state = { mute: false }, light = (x, y, z, color, power) => { if (!state.mute) lights.push({ x, y, z, color: new THREE.Color(color), power }); };
  const glowMap = glowTexture();
  const halo = (x, y, z, color, size, parent = scene, o = 0.6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, blending: THREE.AdditiveBlending, transparent: true, opacity: o, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s); return s; };

  // mallas fijas agrupadas por material
  let buckets = new Map();
  const SURF = {}, M = {};
  const lam = (k, o = {}) => (M[k] ||= new THREE.MeshLambertMaterial({ map: (SURF[o.map || k] ||= TILE[o.map || k] ? surface(o.map || k) : null), ...(o.color !== undefined && { color: o.color }) }));
  /** Material con textura y brillo propios: madera, tela, cuero, azulejo… */
  const stuff = (kind, color = 0xffffff, rough = 0.6, metal = 0) => (M[`s${kind}${color}${rough}${metal}`] ||= textured(new THREE.MeshStandardMaterial({ map: (SURF[kind] ||= surface(kind)), color, roughness: rough, metalness: metal }), `t|${kind}|${rough}|${metal}`));
  const textured = (m, look) => { m.userData.look = look; return m; };
  const named = (m, look) => { m.userData.look = look; return m; };
  const plain = (color, rough = 0.6, metal = 0) => (M[`p${color}${rough}${metal}`] ||= named(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }), `${rough < 0.38 ? 0 : rough < 0.66 ? 1 : 2}${metal < 0.18 ? 0 : metal < 0.6 ? 1 : 2}`));
  const glow = (color, k = 1.5) => (M[`g${color}${k}`] ||= named(flat({ color: new THREE.Color(color).multiplyScalar(k) }), 'luz'));
  const put = (geo, mat, matrix) => { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(matrix); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); (buckets.get(mat) || buckets.set(mat, []).get(mat)).push(g); };
  const mtx = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  /** Caja con la textura a escala real. */
  const box = (w, h, d, mat, m, tile = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    if (tile) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5, ay = Math.abs(n.getY(i)) > 0.5; u.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / tile, (ay ? p.getZ(i) : p.getY(i) + h / 2) / tile); } }
    put(g, mat, m);
  };
  const cyl = (r1, r2, h, mat, m, seg = 16) => put(new THREE.CylinderGeometry(r1, r2, h, seg), mat, m);
  /** Une las piezas: los colores lisos se pintan por vértice y comparten material, así se dibuja mucho de una vez. */
  const shared = {};
  const join = (map) => {
    const groups = new Map(), add = (mat, g) => (groups.get(mat) || groups.set(mat, []).get(mat)).push(g);
    for (const [mat, list] of map) {
      const look = mat.userData.look;
      if (!look) { for (const g of list) add(mat, g); continue; }
      const t = look.startsWith('t|') ? look.split('|') : null, one = (shared[look] ||= t ? soft(new THREE.MeshStandardMaterial({ map: mat.map, vertexColors: true, roughness: +t[2], metalness: +t[3] })) : look === 'luz' ? flat({ vertexColors: true }) : soft(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: [0.28, 0.5, 0.85][look[0]], metalness: [0, 0.35, 0.85][look[1]] })));
      for (const g of list) { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = mat.color.r; c[i * 3 + 1] = mat.color.g; c[i * 3 + 2] = mat.color.b; } if (!t) g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); add(one, g); }
    }
    return [...groups].map(([mat, list]) => new THREE.Mesh(slim(mergeGeometries(list), mat === shared.luz), mat));
  };
  const flush = () => { for (const m of join(buckets)) { m.userData.merged = true; scene.add(m); } };
  /** Construye algo en su propio grupo, para poder ocultarlo o recortarlo por separado. */
  const zone = (build, parent = scene) => {
    const prev = buckets, g = new THREE.Group(); buckets = new Map();
    build(g);
    for (const m of join(buckets)) g.add(m);
    buckets = prev; parent.add(g);
    return g;
  };
  return { state, zone, scene, low, light, lights, halo, glowMap, lam, stuff, plain, glow, put, mtx, box, cyl, piece, pieceMat, geos, spin, M, flush };
}
