// Personajes en la escena: una lámina con relieve que sabe hacia dónde mira. Enseña frente, perfil o espalda según desde dónde se la vea y gira un poco entre vista y vista.
import * as THREE from 'three';
import { HERO_BOX, atlas, detail, fitted, keyOf, person, reliefOf } from '../personajes/index.js';
import { camera, renderer, scene, world } from './escena.js';
import { G } from './estado.js';

const TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TURN = 0.55;
// ---- lámina: el relieve mueve los vértices y da luz a los cantos
const ROUND = new THREE.PlaneGeometry(1, 1, 14, 26).translate(0.5, 0.5, 0), FLAT = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
for (const g of [ROUND, FLAT]) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5);
const rims = { uRimA: { value: new THREE.Color(0x4a7bff) }, uRimB: { value: new THREE.Color(0xff4a5e) }, uBeat: { value: 0 } };
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
export function billboard() {
  const u = { uRel: { value: blank }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uFit: { value: new THREE.Vector4(0, 0, 1, 1) }, uStep: { value: new THREE.Vector2(0.01, 0.01) }, uFlip: { value: 1 }, uDeep: { value: 0.13 }, uAir: { value: 0 }, uSway: { value: 0 }, ...rims };
  const m = new THREE.Mesh(ROUND, new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide }));
  m.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRel; uniform vec4 uBox, uFit; uniform float uFlip, uDeep, uAir, uSway; varying float vTall;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uBox.xy + vec2(uFlip < 0. ? 1. - uv.x : uv.x, uv.y) * uBox.zw; vTall = uv.y;')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(uFit.xy + position.xy * uFit.zw, texture2D(uRel, vMapUv).r * uDeep); transformed.y += smoothstep(.42, .72, uv.y) * uAir * .008; transformed.x += uSway * uv.y * uv.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRel; uniform vec2 uStep; uniform float uFlip; uniform vec3 uRimA, uRimB; varying float vTall;')
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        vec2 n = vec2((texture2D(uRel, vMapUv - vec2(uStep.x, 0.)).r - texture2D(uRel, vMapUv + vec2(uStep.x, 0.)).r) * uFlip, texture2D(uRel, vMapUv - vec2(0., uStep.y)).r - texture2D(uRel, vMapUv + vec2(0., uStep.y)).r);
        diffuseColor.rgb *= (1. + .1 * smoothstep(.02, .5, n.y * .6 - n.x * .5) - .2 * smoothstep(.04, .6, n.x * .6 - n.y * .5)) * mix(.84, 1., smoothstep(-.02, .2, vTall));
        diffuseColor.rgb += mix(uRimA, uRimB, smoothstep(-.3, .3, n.x)) * smoothstep(.16, .75, length(n)) * .09;`);
  };
  m.material.customProgramCacheKey = () => 'lamina'; m.userData.u = u; m.rotation.order = 'YXZ'; scene.add(m); return m;
}
const texture = (image, color) => { const t = new THREE.Texture(image); if (color) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; } else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; return t; };
const sheetOf = (name) => { const a = atlas[name]; if (!a.map) { const c = fitted(a); a.map = texture(c, true); if (c !== a.image) a.map.onUpdate = () => { c.width = c.height = 1; }; a.relief = texture(a.rel, false); a.step = [1.3 / a.rel.width, 1.3 / a.rel.height]; } return a; };

// ---- el chico se monta al vuelo: se guardan los últimos dibujos y se sueltan los que ya no hacen falta
const frames = new Map(), queue = []; let room = 40;
export const heroRoom = (n) => { room = n; };
function heroFrame(o) {
  const key = keyOf(o); let f = frames.get(key);
  if (f) { frames.delete(key); frames.set(key, f); return f; }
  const cv = person(o), r = reliefOf(cv), once = (c) => () => { c.width = c.height = 1; }; f = { map: texture(cv, true), relief: texture(r, false), step: [1.3 / r.width, 1.3 / r.height] }; f.map.onUpdate = once(cv); f.relief.onUpdate = once(r); frames.set(key, f);
  while (frames.size > room) { const [k, q] = frames.entries().next().value; q.map.dispose(); q.relief.dispose(); frames.delete(k); }
  return f;
}
export function dropHero() { for (const f of frames.values()) { f.map.dispose(); f.relief.dispose(); } frames.clear(); queue.length = 0; }
/** Prepara de antemano los pasos que vienen, uno por fotograma, para que no haya tirones. */
export function prepare(o) { queue.length = 0; for (const view of ['back', 'side', 'front']) for (const phase of view === 'side' ? [0, 1, 2, 3, 4, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7, 8]) queue.push({ ...o, still: '', view, phase }); }
export function prepareOne() { const o = queue.shift(); if (o) { const f = heroFrame(o); renderer.initTexture(f.map); renderer.initTexture(f.relief); } }

/** Viste la lámina con un dibujo. uv: trozo de hoja; box: ancho, alto y apoyo en metros. */
function put(m, a, uv, [w, h, px, py], flip, drop = 0) {
  const u = m.userData.u; if (m.material.map !== a.map) { m.material.map = a.map; u.uRel.value = a.relief; u.uStep.value.set(...a.step); }
  u.uBox.value.set(...uv); u.uFlip.value = flip; u.uFit.value.set(flip < 0 ? px - w : -px, py - h - drop, w, h);
}
const WHOLE = [0, 0, 1, 1];
/** Qué vista toca: 0 de frente, 1 de perfil, 2 de espaldas. El margen evita que dude entre dos. */
function sideOf(o, f) { const a = Math.abs(f); let best = 9, v = 0; [0, 1, 2].forEach((k) => { const d = Math.abs(a - (k * Math.PI) / 2) - (k === o.face ? 0.12 : 0); if (d < best) { best = d; v = k; } }); o.face = v; return v; }
/** Rumbo del cuerpo: gira deprisa pero no de golpe. */
function headOf(o, dt, speed) { const want = Math.atan2(o.dx, o.dz); o.head ??= want; o.head += wrap(want - o.head) * Math.min(1, dt * speed); return o.head; }
const BOB = [2, 3, 4, 3, 2, 1, 0, 1];
function settle(o, angle, lift, flat) {
  const m = o.sprite, y = o.y || 0; m.rotation.set(flat ? -Math.PI / 2 : 0, angle, 0); m.position.set(o.x, y + lift, o.z); if (flat) { m.position.x += Math.sin(angle) * 0.9; m.position.z += Math.cos(angle) * 0.9; }
  o.shadow.position.set(o.x, y + 0.035, o.z); o.shadow.visible = !flat;
}
const near = (o) => (o.x - camera.position.x) ** 2 + (o.z - camera.position.z) ** 2 < (detail.half ? 64 : 196);
const toCamera = (o) => Math.atan2(camera.position.x - o.x, camera.position.z - o.z);

/** La gente: hoja ya vestida. act: lo que hace parado (lata, movil, bebe, baile, mando, relax, cuclillas). */
export function drawNpc(o, dt, { armed, flat, act, seat }) {
  const a = sheetOf(atlas[o.kind] ? o.kind : 'guard'), m = o.sprite, u = m.userData.u, c = toCamera(o); m.geometry = near(o) ? ROUND : FLAT; u.uAir.value = 0; u.uSway.value = 0;
  const show = (name, flip, drop) => { const q = a.at[name] || a.at.f2; put(m, a, q.uv, q.box, flip, drop); };
  if (flat) { show('f2', 1); settle(o, (o.x * 7) % TAU, 0.07, true); return; }
  const f = wrap((seat ? seat.ry : headOf(o, dt, 9)) - c), v = sideOf(o, f), turn = f > 0 ? -1 : 1, clamp = (x, q) => Math.max(-q, Math.min(q, x)); let rest = v === 0 ? f : v === 2 ? wrap(f - Math.PI) : f + (turn * Math.PI) / 2, lift = 0;
  if (o.moving || !act) {
    const t = Math.floor(o.walk), A = armed ? 'A' : ''; if (v === 1) show(o.moving ? `s${Math.floor(o.walk * 0.75) % 6}${A}` : armed ? 's2A' : 's', turn); else show(`${v ? 'b' : 'f'}${o.moving ? BOB[t % 8] : 2}${A}`, 1);
    if (o.moving) lift = Math.abs(Math.sin(o.walk * 0.785)) * 0.016;
  } else if (seat) {
    // sentado: de frente, su postura; por detrás asoman la espalda y la cabeza sobre el respaldo
    if (Math.abs(f) < 1.9) { show(act, seat.flip); rest = clamp(f, 0.7); } else { show('b2', 1, 0.5); rest = wrap(f - Math.PI); }
  } else if (act === 'baile') { const k = Math.floor(o.walk / 3) % 4; show(k < 2 && a.at.baile ? 'baile' : `f${1 + (Math.floor(o.walk) % 2) * 2}`, k % 2 ? -1 : 1); rest = clamp(f, 0.7); lift = Math.abs(Math.sin(o.walk)) * 0.06; } else if (act === 'cuclillas' && a.at.cuclillas) { show('cuclillas', turn); rest = clamp(f + (turn * Math.PI) / 2, 0.9); } else show(v === 1 ? 's' : v === 2 ? 'esp' : act, v === 1 ? turn : 1);
  if (!o.moving) { const t = G.time * 1.75 + o.x * 3; u.uAir.value = Math.sin(t) * 0.5 + 0.5; u.uSway.value = Math.sin(t * 0.47) * 0.007; }
  if (o.hop > 0) lift += Math.sin((o.hop / 0.3) * Math.PI) * 0.35;
  settle(o, c + rest * TURN, lift, false);
}
/** El chico: q lleva ropa, arma, bolso y máscara; idle, segundos que lleva quieto. */
export function drawHero(o, dt, q, idle) {
  const m = o.sprite, u = m.userData.u, c = toCamera(o), f = wrap(headOf(o, dt, 16) - c), v = sideOf(o, f), turn = f > 0 ? -1 : 1, view = ['front', 'side', 'back'][v]; let rest = v === 0 ? f : v === 2 ? wrap(f - Math.PI) : f + (turn * Math.PI) / 2, flip = v === 1 ? turn : 1, still = q.still || '';
  if (!still && !o.moving && !q.armed && !q.mask && !q.low && q.outfit !== 'uniforme' && idle > 5) { const k = Math.floor(idle / 4) % 4; if (v === 0) still = q.bag ? 'lata' : ['lata', 'bebe', 'lata', 'movil'][k]; else if (v === 2) still = 'esp'; }
  if (still === 'cuclillas') { flip = turn; rest = Math.max(-0.9, Math.min(0.9, f + (turn * Math.PI) / 2)); }
  const a = heroFrame({ ...q, still, view, phase: o.moving ? 1 + (Math.floor(o.walk) % 8) : 0 }); m.geometry = ROUND; put(m, a, WHOLE, HERO_BOX, flip);
  const t = G.time * 1.75; u.uAir.value = o.moving ? 0 : Math.sin(t) * 0.5 + 0.5; u.uSway.value = o.moving ? 0 : Math.sin(t * 0.47) * 0.006; settle(o, c + rest * TURN, 0, false);
}
/** Los perros: 0 sentado, 1 aullando, 2 dormido, 3 de pie, 4-9 caminando, 10 comiendo, 11 jadeando, 12 echado, 13 jugando, 14-15 de frente, 16-17 de espaldas. */
export function drawDog(o, dt, raised) {
  const a = sheetOf('perros'), m = o.sprite, u = m.userData.u, c = toCamera(o), f = wrap(headOf(o, dt, 7) - c), v = sideOf(o, f), turn = f > 0 ? -1 : 1, t = Math.floor(o.walk * 0.9); let rest = f + (turn * Math.PI) / 2, n = o.pose, flip = turn;
  if (o.moving) { if (v === 1) n = 4 + (t % 6); else { n = (v ? 16 : 14) + (t % 2); rest = v ? wrap(f - Math.PI) : f; flip = 1; } } else rest = Math.max(-1.1, Math.min(1.1, rest));
  const q = a.at[o.kind + n]; m.geometry = near(o) ? ROUND : FLAT; u.uDeep.value = 0.11; put(m, a, q.uv, q.box, flip); u.uAir.value = o.moving ? 0 : Math.sin(G.time * (n === 11 ? 7 : n === 2 ? 1.1 : 2) + o.x) * 0.9 + 0.5; u.uSway.value = 0; settle(o, c + rest * TURN, raised, false);
}

const shadowGeo = new THREE.PlaneGeometry(1.3, 0.9).rotateX(-Math.PI / 2);
let shadowMat = null;
export function shadow(s = 1) {
  shadowMat ||= new THREE.MeshBasicMaterial({ map: world.glowMap, color: 0, transparent: true, opacity: 0.85, depthWrite: false });
  const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.setScalar(s); m.position.y = 0.035; scene.add(m);
  return m;
}
/** De noche, los cantos cogen el neón; dentro, la luz cálida de las lámparas. */
export function rimLight(indoor) { rims.uRimA.value.lerp(new THREE.Color(indoor ? 0xffc890 : 0x4a7bff), 0.06); rims.uRimB.value.lerp(new THREE.Color(indoor ? 0xffa060 : 0xff4a5e), 0.06); }
