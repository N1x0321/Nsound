// Sonido sintetizado: disparos, avisos y un ritmo de fondo que aprieta cuando llega la policía.
let ac, out, noise, timer, step = 0, next = 0, level = 0;
export const audio = { muted: false };

export function startSound() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    out = ac.createGain(); out.gain.value = 0.35; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ac.resume();
  if (!timer) { next = ac.currentTime; timer = setInterval(beat, 50); }
}
export function stopSound() { clearInterval(timer); timer = null; }
export function intensity(n) { level = n; }

function tone(freq, dur, vol, type = 'sine', when = ac.currentTime, to = freq) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, when); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + dur);
  g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
  o.connect(g).connect(out); o.start(when); o.stop(when + dur);
}
function burst(dur, vol, freq, when = ac.currentTime) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
  s.connect(f).connect(g).connect(out); s.start(when, Math.random() * 0.5); s.stop(when + dur);
}
function beat() {
  if (!ac || audio.muted) { if (ac) next = ac.currentTime; return; }
  const len = 60 / [90, 96, 104][level] / 4;
  while (next < ac.currentTime + 0.15) {
    const i = step % 16;
    if (i % 4 === 0) tone(110, 0.18, 0.45, 'sine', next, 40);
    if ([3, 6, 11, 14].includes(i)) burst(0.09, 0.14, 2500, next); // dembow
    if (level && i % 2 === 0) burst(0.03, 0.07, 9000, next);
    if (i % 8 === 0) tone([55, 55, 65.4, 49][(step >> 3) % 4], 0.5, 0.18, 'triangle', next);
    if (level === 2 && i === 0) tone(620, 0.9, 0.04, 'sawtooth', next, 900);
    next += len; step++;
  }
}
export function sfx(name) {
  if (!ac || audio.muted) return;
  const t = ac.currentTime;
  if (name === 'pistola') burst(0.07, 0.25, 1800);
  else if (name === 'smg') burst(0.08, 0.35, 3500);
  else if (name === 'rifle') { burst(0.12, 0.5, 3000); tone(120, 0.1, 0.3, 'square', t, 50); }
  else if (name === 'escopeta') { burst(0.28, 0.7, 2200); tone(90, 0.2, 0.4, 'sine', t, 35); }
  else if (name === 'enemigo') burst(0.08, 0.18, 2000);
  else if (name === 'recargar') { burst(0.03, 0.25, 5000); burst(0.03, 0.25, 5000, t + 0.15); }
  else if (name === 'golpe') tone(200, 0.08, 0.25, 'square', t, 80);
  else if (name === 'dolor') tone(160, 0.15, 0.3, 'sawtooth', t, 70);
  else if (name === 'cristal') { burst(0.35, 0.4, 12000); tone(2400, 0.2, 0.1); }
  else if (name === 'botin') [660, 880, 1320].forEach((f, i) => tone(f, 0.15, 0.2, 'triangle', t + i * 0.07));
  else if (name === 'alarma') for (let i = 0; i < 6; i++) tone(i % 2 ? 660 : 880, 0.22, 0.18, 'square', t + i * 0.22);
  else if (name === 'sirena') for (let i = 0; i < 5; i++) { tone(560, 0.45, 0.07, 'sawtooth', t + i * 0.9, 980); tone(980, 0.45, 0.07, 'sawtooth', t + i * 0.9 + 0.45, 560); }
  else if (name === 'grito') tone(320, 0.25, 0.25, 'sawtooth', t, 180);
  else if (name === 'ladrido') { tone(520, 0.08, 0.12, 'square', t, 300); tone(560, 0.08, 0.12, 'square', t + 0.13, 320); }
}
