// Texturas dibujadas por código: ladrillo, mármol, madera, ventanas, letreros…
import * as THREE from 'three';
import { fit } from '../motor/equipo.js';

export const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export function tex(img, repeat = false) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export const flat = (o) => new THREE.MeshBasicMaterial(o);
let dice = 7;
export const noiseSeed = () => ((dice = (dice * 16807) % 2147483647) / 2147483647);
/** Empieza la tirada desde un texto: así lo que se reconstruye sale idéntico. */
export function reseed(text) { dice = 7; for (const c of text) dice = (dice * 31 + c.charCodeAt(0)) % 2147483646; dice += 1; }

export function surface(kind) {
  const c = canvasOf(512, 512), g = c.getContext('2d'), rnd = noiseSeed;
  const speck = (n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * a})`; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3); } };
  const fill = (v) => { g.fillStyle = v; g.fillRect(0, 0, 512, 512); };
  if (kind === 'ladrillo') {
    fill('#6b463c'); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const k = 0.85 + rnd() * 0.3; g.fillStyle = `rgb(${150 * k},${98 * k},${82 * k})`; g.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 29); g.fillStyle = 'rgba(255,220,200,.10)'; g.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 2); } speck(3000, 0.12);
  } else if (kind === 'madera') {
    fill('#221a20'); for (let x = 0; x < 512; x += 32) { const k = 0.9 + rnd() * 0.2, l = g.createLinearGradient(x, 0, x + 22, 0); l.addColorStop(0, `rgb(${190 * k},${126 * k},${82 * k})`); l.addColorStop(1, `rgb(${134 * k},${84 * k},${56 * k})`); g.fillStyle = l; g.fillRect(x, 0, 22, 512); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(60,30,20,.25)'; g.fillRect(x + rnd() * 20, 0, 1, 512); } }
  } else if (kind === 'marmol') {
    fill('#23252f'); g.lineWidth = 1.2; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(190,200,230,${0.05 + rnd() * 0.18})`; g.beginPath(); let x = rnd() * 512, y = rnd() * 512; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (rnd() - 0.4) * 110; y += (rnd() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = '#c79b4a'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509); speck(1200, 0.06);
  } else if (kind === 'chapa') {
    for (let x = 0; x < 512; x += 32) { const l = g.createLinearGradient(x, 0, x + 32, 0); l.addColorStop(0, '#4b4e5a'); l.addColorStop(0.5, '#737786'); l.addColorStop(1, '#3a3c47'); g.fillStyle = l; g.fillRect(x, 0, 32, 512); } for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(150,80,40,${rnd() * 0.16})`; g.fillRect(rnd() * 512, rnd() * 512, 6 + rnd() * 20, 60 + rnd() * 160); }
  } else if (kind === 'contenedor') {
    for (let x = 0; x < 512; x += 64) { const l = g.createLinearGradient(x, 0, x + 64, 0); l.addColorStop(0, '#9a9a9a'); l.addColorStop(0.25, '#ffffff'); l.addColorStop(0.6, '#f0f0f0'); l.addColorStop(0.75, '#8a8a8a'); l.addColorStop(1, '#9a9a9a'); g.fillStyle = l; g.fillRect(x, 0, 64, 512); } for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(110,60,30,${rnd() * 0.25})`; g.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 12, 40 + rnd() * 140); }
  } else if (kind === 'ventanas') {
    fill('#33323f'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = '#26252f'; g.fillRect(x * 128, y * 128, 128, 10); g.fillStyle = '#121320'; g.fillRect(x * 128 + 28, y * 128 + 30, 72, 78); const k = rnd(); if (k > 0.42) { g.fillStyle = k > 0.85 ? '#7fb2e6' : '#f0c98a'; g.fillRect(x * 128 + 32, y * 128 + 34, 31, 70); g.fillRect(x * 128 + 66, y * 128 + 34, 31, 70); g.fillStyle = 'rgba(80,40,10,.18)'; for (let i = 0; i < 8; i++) g.fillRect(x * 128 + 32 + i * 8, y * 128 + 34, 3, 70); } g.fillStyle = '#1a1a25'; g.fillRect(x * 128 + 24, y * 128 + 106, 80, 6); } speck(2500, 0.08);
  } else if (kind === 'nogal' || kind === 'roble') {
    // veta larga sobre tono base claro: el color lo pone el material
    fill('#d9cbb8'); for (let i = 0; i < 150; i++) { const y = rnd() * 512, a = 0.05 + rnd() * 0.16; g.strokeStyle = `rgba(${rnd() > 0.35 ? '70,40,20' : '255,235,205'},${a})`; g.lineWidth = 0.8 + rnd() * 3; g.beginPath(); g.moveTo(0, y); const q = rnd() * 26 - 13; g.bezierCurveTo(140, y + q, 360, y - q, 512, y); g.stroke(); } for (let i = 0; i < 4; i++) { const x = rnd() * 512, y = rnd() * 512; for (let r = 4; r < 22; r += 4) { g.strokeStyle = `rgba(60,32,14,${0.28 - r * 0.01})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, r * 2.1, r, 0, 0, 7); g.stroke(); } } speck(2500, 0.05);
  } else if (kind === 'tela') {
    fill('#cfcfcf'); for (let i = 0; i < 128; i++) for (const v of [0, 1]) { g.fillStyle = `rgba(${(i + v) % 2 ? '255,255,255' : '40,40,40'},${0.07 + rnd() * 0.09})`; v ? g.fillRect(i * 4, 0, 2, 512) : g.fillRect(0, i * 4, 512, 2); } speck(6000, 0.07);
  } else if (kind === 'cuero') {
    fill('#cdcdcd'); for (let i = 0; i < 2600; i++) { const x = rnd() * 512, y = rnd() * 512, r = 3 + rnd() * 7; g.strokeStyle = `rgba(30,30,30,${0.1 + rnd() * 0.14})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.stroke(); }
  } else if (kind === 'azulejo') {
    fill('#8d9098'); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const k = 236 + rnd() * 16; g.fillStyle = `rgb(${k},${k},${k + 3})`; g.fillRect(x * 85.33 + 2, y * 85.33 + 2, 81.3, 81.3); const l = g.createLinearGradient(x * 85, y * 85, x * 85 + 85, y * 85 + 85); l.addColorStop(0, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(90,100,120,.16)'); g.fillStyle = l; g.fillRect(x * 85.33 + 2, y * 85.33 + 2, 81.3, 81.3); }
  } else if (kind === 'mosaico') {
    fill('#6f737c'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = 190 + rnd() * 62; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29); }
  } else if (kind === 'moqueta') {
    fill('#b9b9b9'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + 64, Y = y * 128 + 64; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 7; g.beginPath(); g.moveTo(X, Y - 44); g.lineTo(X + 44, Y); g.lineTo(X, Y + 44); g.lineTo(X - 44, Y); g.closePath(); g.stroke(); g.fillStyle = 'rgba(20,20,20,.28)'; g.beginPath(); g.arc(X, Y, 15, 0, 7); g.fill(); } speck(16000, 0.16);
  } else if (kind === 'papel') {
    fill('#d6d2cc'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + (y % 2 ? 64 : 0), Y = y * 128 + 64; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(X + s * (10 + i * 7), Y - 24 + i * 15, 15 - i * 2, 7, s * (0.7 - i * 0.35), 0, 7); g.fill(); } g.beginPath(); g.ellipse(X, Y - 4, 7, 30, 0, 0, 7); g.fill(); } for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, 0, 2, 512); } speck(2500, 0.04);
  } else if (kind === 'damero') {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const d = (x + y) % 2; g.fillStyle = d ? '#24242c' : '#dad6cc'; g.fillRect(x * 128, y * 128, 128, 128); for (let i = 0; i < 6; i++) { g.strokeStyle = d ? 'rgba(200,200,220,.14)' : 'rgba(90,80,70,.16)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x * 128 + rnd() * 128, y * 128 + rnd() * 128); g.lineTo(x * 128 + rnd() * 128, y * 128 + rnd() * 128); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.strokeRect(x * 128, y * 128, 128, 128); }
  } else if (kind === 'epoxi') {
    fill('#8e9097'); for (let i = 0; i < 60; i++) { const r = 30 + rnd() * 110, x = rnd() * 512, y = rnd() * 512, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${rnd() > 0.5 ? '170,172,182' : '90,92,100'},.16)`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 512, 512); } for (let i = 0; i < 9; i++) { const x = rnd() * 512, y = rnd() * 512, r = 8 + rnd() * 26, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, 'rgba(18,16,20,.55)'); l.addColorStop(1, 'rgba(18,16,20,0)'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); } speck(9000, 0.07);
  } else if (kind === 'liston') {
    fill('#2b2b2b'); for (let x = 0; x < 16; x++) { const l = g.createLinearGradient(x * 32, 0, x * 32 + 24, 0), k = 0.86 + rnd() * 0.18; l.addColorStop(0, `rgb(${150 * k},${146 * k},${140 * k})`); l.addColorStop(0.4, `rgb(${226 * k},${220 * k},${210 * k})`); l.addColorStop(1, `rgb(${120 * k},${116 * k},${110 * k})`); g.fillStyle = l; g.fillRect(x * 32, 0, 24, 512); for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(60,36,20,${0.05 + rnd() * 0.1})`; g.fillRect(x * 32 + rnd() * 22, 0, 1.4, 512); } }
  } else if (kind === 'yeso') {
    fill('#dcdad6'); for (let i = 0; i < 90; i++) { const r = 20 + rnd() * 80, x = rnd() * 512, y = rnd() * 512, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${rnd() > 0.5 ? '255,255,255' : '150,145,140'},.1)`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 512, 512); } speck(5000, 0.05);
  } else if (kind === 'tarima') {
    fill('#6e4a30'); for (let y = 0; y < 8; y++) for (let x = -1; x < 3; x++) { const k = 0.78 + rnd() * 0.34, X = x * 230 + ((y * 97) % 230), Y = y * 64; g.fillStyle = `rgb(${138 * k},${96 * k},${62 * k})`; g.fillRect(X, Y, 229, 62); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${rnd() > 0.6 ? '220,170,120' : '40,22,12'},${0.05 + rnd() * 0.12})`; g.lineWidth = 1 + rnd() * 1.5; const q = Y + 4 + rnd() * 54; g.beginPath(); g.moveTo(X, q); g.bezierCurveTo(X + 70, q + rnd() * 8 - 4, X + 150, q + rnd() * 8 - 4, X + 229, q); g.stroke(); } if (rnd() > 0.75) { g.fillStyle = 'rgba(40,20,10,.35)'; g.beginPath(); g.ellipse(X + 40 + rnd() * 150, Y + 31, 7, 4, 0, 0, 7); g.fill(); } } speck(2500, 0.05);
  } else if (kind === 'torres') {
    fill('#15132a'); for (let y = 0; y < 32; y++) for (let x = 0; x < 20; x++) { const k = rnd(); if (k > 0.8) { g.fillStyle = k > 0.985 ? '#7fa8ff' : `rgba(255,205,130,${0.35 + rnd() * 0.65})`; g.fillRect(x * 25.6 + 7, y * 16 + 4, 12, 8); } }
  } else if (kind === 'piedra') {
    fill('#8c7c6c'); for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) { const k = 0.9 + rnd() * 0.2; g.fillStyle = `rgb(${182 * k},${162 * k},${140 * k})`; g.fillRect(x * 170 + (y % 2) * 85 + 2, y * 86 + 2, 166, 82); } speck(6000, 0.1);
  } else {
    fill('#4a4855'); for (let i = 0; i < 40; i++) { const r = 40 + rnd() * 120, x = rnd() * 512, y = rnd() * 512, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${rnd() > 0.5 ? '150,145,170' : '10,10,20'},.13)`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 512, 512); }
    g.strokeStyle = 'rgba(15,14,24,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke(); speck(5000, 0.08);
  }
  if (fit.surface < 512) { const m = canvasOf(fit.surface, fit.surface); m.getContext('2d').drawImage(c, 0, 0, fit.surface, fit.surface); c.width = c.height = 0; return tex(m, true); }
  return tex(c, true);
}
/** Cristal sin destellos quemados: las farolas solo se insinúan. */
export function pane(o) { const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, ...o }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.07));reflectedLight.directDiffuse*=.4;'); }; m.customProgramCacheKey = () => 'cristal'; return m; }
export const TILE = { nogal: 1.6, roble: 1.6, tela: 0.5, cuero: 0.9, azulejo: 1.2, moqueta: 1.4, papel: 1.3, damero: 2.4, epoxi: 5, mosaico: 1, liston: 1.2, yeso: 3, tarima: 2.4, ladrillo: 2, madera: 2.2, marmol: 2.6, chapa: 2, contenedor: 2, ventanas: 11, torres: 21, concreto: 4, piedra: 2.4 };

/** Letrero LED como los de los fondos. */
export function sign([title, sub], neon) {
  const c = canvasOf(1024, 172), g = c.getContext('2d'), col = hex(neon);
  g.fillStyle = '#0a0b16'; g.fillRect(0, 0, 1024, 172); g.fillStyle = 'rgba(40,50,110,.35)'; g.fillRect(16, 16, 992, 140);
  g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.lineWidth = 6; g.strokeRect(13, 13, 998, 146); g.lineWidth = 2; g.strokeStyle = '#fff'; g.shadowBlur = 0; g.strokeRect(13, 13, 998, 146);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 82px "Chakra Petch", "Arial Narrow", sans-serif'; g.shadowColor = '#fff'; g.shadowBlur = 12; g.fillStyle = '#fff'; g.fillText(title, 512, sub ? 72 : 88, 900);
  if (sub) { g.shadowColor = col; g.fillStyle = col; g.font = '700 30px "Chakra Petch", sans-serif'; g.fillText(sub, 512, 132, 800); }
  if (fit.sign < 1 && c.width === 1024) { const m = canvasOf(512, 86); m.getContext('2d').drawImage(c, 0, 0, 512, 86); c.width = c.height = 0; return tex(m); }
  return tex(c);
}
export function glowTexture() {
  const c = canvasOf(128, 128), g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.25, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128);
  if (fit.sign < 1 && c.width === 1024) { const m = canvasOf(512, 86); m.getContext('2d').drawImage(c, 0, 0, 512, 86); c.width = c.height = 0; return tex(m); }
  return tex(c);
}
