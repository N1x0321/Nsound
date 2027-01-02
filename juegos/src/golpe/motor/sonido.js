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
export function stopSound() { engine.stop(); station = 0; clearInterval(timer); timer = null; }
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
/** Emisoras del coche: ritmo, bajo y melodía en dieciseisavos. */
export const STATIONS = [
  null,
  { name: 'Nsound FM · dembow', bpm: 94, kick: [0, 4, 8, 12], snare: [3, 6, 11, 14], hat: 2, bass: [55, 55, 65.4, 49], lead: [440, 0, 0, 523, 0, 0, 440, 0, 392, 0, 0, 440, 0, 330, 0, 0], wave: 'square' },
  { name: 'Fusion Drift · phonk', bpm: 132, kick: [0, 3, 8, 10, 11], snare: [4, 12], hat: 1, bass: [41.2, 41.2, 49, 36.7], lead: [830, 0, 830, 740, 0, 830, 0, 988, 0, 830, 740, 0, 622, 0, 740, 0], wave: 'triangle' },
  { name: 'Medallo Lo-fi', bpm: 76, kick: [0, 7, 10], snare: [4, 12], hat: 2, bass: [65.4, 55, 73.4, 49], lead: [523, 0, 0, 0, 659, 0, 0, 0, 784, 0, 659, 0, 0, 0, 587, 0], wave: 'sine' },
  { name: 'Neón 80 · synthwave', bpm: 112, kick: [0, 4, 8, 12], snare: [4, 12], hat: 2, bass: [55, 65.4, 43.7, 49], lead: [880, 0, 659, 0, 523, 0, 659, 0, 784, 0, 659, 0, 494, 0, 587, 0], wave: 'sawtooth', run: true },
];
let station = 0;
export const radio = (i) => { station = ((i % STATIONS.length) + STATIONS.length) % STATIONS.length; return STATIONS[station]?.name || ''; };
export const radioNow = () => station;
/**
 * Grabaciones de motor, una por coche: arte/coches/sonido/<modelo>.json con { bucles: [{ rev, audio }], arranque? }.
 * `rev` va de 0 (ralentí) a 1 (corte) y `audio` es el fichero en base64. El coche que no tenga suena sintetizado.
 */
const TAPES = import.meta.glob('../arte/coches/sonido/*.json'), voices = {};
const decode = (b64) => ac.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
async function voice(model) {
  const load = TAPES[`../arte/coches/sonido/${model}.json`]; if (!load) return null;
  return (voices[model] ||= load().then(async ({ default: v }) => ({ start: v.arranque ? await decode(v.arranque) : null, loops: await Promise.all([...v.bucles].sort((a, b) => a.rev - b.rev).map(async (l) => ({ rev: l.rev, buffer: await decode(l.audio) }))) })).catch(() => null));
}
/** Cuánto suena cada bucle a unas vueltas dadas: se funden los dos más cercanos. */
export function blend(revs, rev) { let i = 0; while (i < revs.length - 1 && revs[i + 1] <= rev) i++; const out = revs.map(() => 0); if (i === revs.length - 1 || rev <= revs[0]) { out[rev <= revs[0] ? 0 : i] = 1; return out; } const q = (rev - revs[i]) / (revs[i + 1] - revs[i]); out[i] = Math.cos((q * Math.PI) / 2); out[i + 1] = Math.sin((q * Math.PI) / 2); return out; }
/** Motor del coche: su grabación si la tiene; si no, dos osciladores que suben con las vueltas. Más el ruido de la goma. */
export const engine = {
  on: null,
  start(idle, model) {
    if (!ac) return; this.stop();
    const o = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain();
    o.type = 'sawtooth'; b.type = model === 'rolls' ? 'sine' : 'square'; f.type = 'lowpass'; f.Q.value = 2; g.gain.value = 0; s.buffer = noise; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1900; sf.Q.value = 3; sg.gain.value = 0;
    o.connect(f); b.connect(f); f.connect(g).connect(out); s.connect(sf).connect(sg).connect(out); o.start(); b.start(); s.start(); this.on = { o, b, f, g, s, sg, idle, quiet: model === 'rolls' ? 0.45 : 1 }; burst(0.5, 0.25, 700);
    const e = this.on; voice(model).then((v) => { if (!v || this.on !== e) return; e.tape = v.loops.map(({ rev, buffer }) => { const n = ac.createBufferSource(), q = ac.createGain(); n.buffer = buffer; n.loop = true; q.gain.value = 0; n.connect(q).connect(out); n.start(); return { rev, n, q }; }); if (v.start && !audio.muted) { const n = ac.createBufferSource(); n.buffer = v.start; n.connect(out); n.start(); } });
  },
  set(rev, load, skid) { const e = this.on; if (!e) return; const t = ac.currentTime, hz = e.idle * (0.55 + rev * 2.6), mute = audio.muted ? 0 : 1; e.o.frequency.setTargetAtTime(hz, t, 0.06); e.b.frequency.setTargetAtTime(hz / 2, t, 0.06); e.f.frequency.setTargetAtTime(240 + rev * 900 + load * 900, t, 0.08); e.g.gain.setTargetAtTime((0.05 + rev * 0.05 + load * 0.06) * e.quiet * mute * (rev && !e.tape ? 1 : 0), t, 0.08); if (e.tape) { const mix = blend(e.tape.map((l) => l.rev), rev); e.tape.forEach((l, i) => { l.n.playbackRate.setTargetAtTime(Math.min(2, Math.max(0.5, (0.35 + rev) / (0.35 + l.rev))), t, 0.06); l.q.gain.setTargetAtTime(mix[i] * (0.55 + load * 0.45) * mute * (rev ? 1 : 0), t, 0.08); }); } e.sg.gain.setTargetAtTime(skid * 0.22 * mute, t, 0.05); },
  stop() { const e = this.on; if (!e) return; this.on = null; e.g.gain.setTargetAtTime(0, ac.currentTime, 0.1); e.sg.gain.setTargetAtTime(0, ac.currentTime, 0.05); for (const l of e.tape || []) l.q.gain.setTargetAtTime(0, ac.currentTime, 0.1); for (const n of [e.o, e.b, e.s, ...(e.tape || []).map((l) => l.n)]) n.stop(ac.currentTime + 0.5); },
};
function beat() {
  if (!ac || audio.muted) { if (ac) next = ac.currentTime; return; }
  const r = STATIONS[station];
  if (r) {
    const len = 60 / r.bpm / 4;
    while (next < ac.currentTime + 0.15) {
      const i = step % 16, bar = (step >> 4) % 4, n = r.lead[i];
      if (r.kick.includes(i)) tone(120, 0.2, 0.55, 'sine', next, 38);
      if (r.snare.includes(i)) burst(0.12, 0.2, 3200, next);
      if (i % r.hat === 0) burst(0.025, 0.06, 11000, next);
      if (r.run ? i % 2 === 0 : i % 8 === 0) tone(r.bass[bar] * (r.run && i % 4 ? 2 : 1), r.run ? 0.14 : 0.55, 0.2, r.run ? 'sawtooth' : 'triangle', next);
      if (n && ((step >> 6) % 2 || i % 4 === 0)) tone(n * (bar === 3 ? 0.89 : 1), 0.22, 0.05, r.wave, next);
      next += len; step++;
    }
    return;
  }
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
  else if (name === 'claxon') for (const f of [392, 494]) tone(f, 0.45, 0.13, 'sawtooth', t, f);
  else if (name === 'choque') { burst(0.5, 0.9, 1400); burst(0.3, 0.3, 9000, t + 0.03); tone(70, 0.3, 0.5, 'square', t, 32); }
  else if (name === 'roce') burst(0.16, 0.35, 2600);
  else if (name === 'puerta') { burst(0.06, 0.4, 500); burst(0.04, 0.2, 3000, t + 0.05); }
  else if (name === 'motor') { tone(52, 2.6, 0.3, 'sawtooth', t, 58); tone(104, 2.6, 0.07, 'square', t, 112); burst(0.12, 0.5, 700); burst(0.16, 0.6, 500, t + 2.55); }
  else if (name === 'grito') tone(320, 0.25, 0.25, 'sawtooth', t, 180);
  else if (name === 'ladrido') { tone(520, 0.08, 0.12, 'square', t, 300); tone(560, 0.08, 0.12, 'square', t + 0.13, 320); }
}
