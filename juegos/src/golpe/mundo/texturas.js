// Texturas dibujadas por código: ladrillo, mármol, madera, ventanas, letreros…
import * as THREE from 'three';

export const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export function tex(img, repeat = false) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export const flat = (o) => new THREE.MeshBasicMaterial(o);
export const noiseSeed = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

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
  return tex(c, true);
}
export const TILE = { tarima: 2.4, ladrillo: 2, madera: 2.2, marmol: 2.6, chapa: 2, contenedor: 2, ventanas: 11, torres: 21, concreto: 4, piedra: 2.4 };

/** Letrero LED como los de los fondos. */
export function sign([title, sub], neon) {
  const c = canvasOf(1024, 172), g = c.getContext('2d'), col = hex(neon);
  g.fillStyle = '#0a0b16'; g.fillRect(0, 0, 1024, 172); g.fillStyle = 'rgba(40,50,110,.35)'; g.fillRect(16, 16, 992, 140);
  g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.lineWidth = 6; g.strokeRect(13, 13, 998, 146); g.lineWidth = 2; g.strokeStyle = '#fff'; g.shadowBlur = 0; g.strokeRect(13, 13, 998, 146);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 82px "Chakra Petch", "Arial Narrow", sans-serif'; g.shadowColor = '#fff'; g.shadowBlur = 12; g.fillStyle = '#fff'; g.fillText(title, 512, sub ? 72 : 88, 900);
  if (sub) { g.shadowColor = col; g.fillStyle = col; g.font = '700 30px "Chakra Petch", sans-serif'; g.fillText(sub, 512, 132, 800); }
  return tex(c);
}
export function glowTexture() {
  const c = canvasOf(128, 128), g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.25, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128);
  return tex(c);
}
