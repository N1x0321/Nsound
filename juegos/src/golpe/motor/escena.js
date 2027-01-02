// Cámara, render y brillo de neón.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld } from '../mundo/index.js';
import { save } from './guardado.js';
import { fit } from './equipo.js';

let keepNow = () => {}; export const onLost = (f) => { keepNow = f; };
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 700);
camera.layers.enable(1); // la lluvia solo la ve esta cámara, no los reflejos
export let renderer, world;
let composer = null, ratio = 1, low = false;

export async function createScene(canvas, onProgress) {
  low = save.quality !== 'alta'; ratio = Math.min(devicePixelRatio, fit.ratio);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: save.quality === 'baja', powerPreference: 'high-performance' });
  if (!low) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(640, 360), 0.42, 0.55, 0.8));
    composer.addPass(new OutputPass());
  }
  // si la tarjeta se queda sin memoria, se guarda y se vuelve a empezar en vez de quedarse en negro
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); keepNow(); location.reload(); });
  world = await buildWorld(scene, renderer, { low, onProgress });
  addEventListener('resize', resize); resize();
}
function resize() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
  composer?.setPixelRatio(ratio); composer?.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 76 : 62; camera.updateProjectionMatrix();
}
export const renderScene = (dt) => (composer ? composer.render(dt) : renderer.render(scene, camera));

// si el equipo no da más de sí, se apagan los reflejos, baja la resolución y luego el brillo
let slow = 0, frames = 0, level = 0;
export const resetWatch = () => { slow = frames = 0; };
export function watch(real) {
  if (++frames < 90 || navigator.webdriver) return;
  slow = slow * 0.97 + (real > 1 / 27 ? 0.03 : 0);
  if (slow < 0.75) return;
  slow = 0; frames = 0; level++;
  if (level === 1 && !low) { world.ground.onBeforeRender = () => {}; world.ground.material.uniforms.uRef.value = 0; } else if (level === 2) { ratio = 1; resize(); } else if (level === 3) composer = null;
}
