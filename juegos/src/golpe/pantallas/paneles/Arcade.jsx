import { useEffect, useRef, useState } from 'react';
import { money } from '../../motor/util.js';
import { getSave, change } from '../../motor/guardado.js';

const W = 300, H = 400, LANES = 4, LANE = W / LANES, NEON = ['#ff3b6a', '#3f9bff', '#ffc83d', '#3ddc84', '#b86bff'];
const fresh = () => ({ x: 1, px: 1, cars: [], coins: [], t: 0, next: 0, score: 0, over: false });

/** «Huida de Neón»: cambia de carril, esquiva y coge discos. Paga un dólar por cada diez puntos. */
export default function Arcade() {
  const ref = useRef(null), g = useRef(fresh()), [end, setEnd] = useState(null);
  const turn = (d) => { const q = g.current; if (!q.over) q.x = Math.max(0, Math.min(LANES - 1, q.x + d)); };
  useEffect(() => {
    const key = (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') turn(-1); else if (e.code === 'ArrowRight' || e.code === 'KeyD') turn(1); else return; e.preventDefault(); e.stopPropagation(); };
    addEventListener('keydown', key, true); let raf, last = performance.now(); const c = ref.current.getContext('2d');
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const q = g.current, dt = Math.min(0.04, (now - last) / 1000); last = now; if (q.over) return;
      const v = 190 + q.t * 9; q.t += dt; q.score += dt * 10; q.px += (q.x - q.px) * Math.min(1, dt * 14);
      if ((q.next -= dt) <= 0) { q.next = Math.max(0.34, 0.95 - q.t * 0.011); const lane = (Math.random() * LANES) | 0; q.cars.push({ lane, y: -70, c: NEON[(Math.random() * 5) | 0] }); if (Math.random() < 0.45 && q.t > 12) q.cars.push({ lane: (lane + 1 + ((Math.random() * 2) | 0)) % LANES, y: -70, c: NEON[(Math.random() * 5) | 0] }); if (Math.random() < 0.5) q.coins.push({ lane: (lane + 2) % LANES, y: -40 }); }
      for (const o of [...q.cars, ...q.coins]) o.y += v * dt; const X = q.px * LANE + LANE / 2;
      q.coins = q.coins.filter((o) => { if (Math.abs(o.lane * LANE + LANE / 2 - X) < 30 && Math.abs(o.y - 340) < 34) { q.score += 25; return false; } return o.y < H + 40; });
      if (q.cars.some((o) => Math.abs(o.lane * LANE + LANE / 2 - X) < 34 && Math.abs(o.y - 340) < 58)) { q.over = true; const prize = Math.floor(q.score / 10), best = Math.max(getSave().arcade || 0, Math.floor(q.score)); change({ cash: getSave().cash + prize, arcade: best }); setEnd({ score: Math.floor(q.score), prize, best }); }
      q.cars = q.cars.filter((o) => o.y < H + 80); c.fillStyle = '#0a0918'; c.fillRect(0, 0, W, H); c.strokeStyle = '#3a3470'; c.lineWidth = 2; c.setLineDash([18, 18]); c.lineDashOffset = -((q.t * v) % 36); for (let i = 1; i < LANES; i++) { c.beginPath(); c.moveTo(i * LANE, 0); c.lineTo(i * LANE, H); c.stroke(); } c.setLineDash([]);
      const car = (x, y, col, up) => { c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath(); c.roundRect(x - 19, y - 32, 38, 64, 10); c.fill(); c.shadowBlur = 0; c.fillStyle = '#0c0c18'; c.fillRect(x - 13, y - 12, 26, 20); c.fillStyle = up ? '#fff6c8' : '#ff3040'; c.fillRect(x - 15, up ? y - 32 : y + 27, 8, 5); c.fillRect(x + 7, up ? y - 32 : y + 27, 8, 5); };
      for (const o of q.coins) { c.fillStyle = '#ffc83d'; c.beginPath(); c.arc(o.lane * LANE + LANE / 2, o.y, 11, 0, 7); c.fill(); c.fillStyle = '#0a0918'; c.beginPath(); c.arc(o.lane * LANE + LANE / 2, o.y, 3, 0, 7); c.fill(); }
      for (const o of q.cars) car(o.lane * LANE + LANE / 2, o.y, o.c); car(X, 340, '#f4f4ff', true); c.fillStyle = '#fff'; c.font = '700 18px "Chakra Petch", sans-serif'; c.fillText(Math.floor(q.score), 12, 24);
    };
    raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); };
  }, []);
  return (
    <>
      <h3>🕹️ Huida de Neón</h3>
      <canvas ref={ref} width={W} height={H} className="cabinet" onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); turn(e.clientX - r.left < r.width / 2 ? -1 : 1); }} />
      {end ? <p className="hint">{end.score} puntos · ganas {money(end.prize)} · récord {end.best}<br /><button onClick={() => { g.current = fresh(); setEnd(null); }}>Otra partida</button></p> : <p className="hint">← → o toca cada lado</p>}
    </>
  );
}
