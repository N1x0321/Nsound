// Qué nivel de gráficos le toca a cada aparato.
import test from 'node:test';
import assert from 'node:assert/strict';

const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari', android: 'Mozilla/5.0 (Linux; Android 14) Mobile Chrome', pc: 'Mozilla/5.0 (Windows NT 10.0) Chrome', mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari' };
let n = 0;
async function tier(nav, [w, h], past = {}) {
  const box = { ...past }; Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true }); globalThis.screen = { width: w, height: h }; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: (k) => { delete box[k]; } };
  const m = await import(`../src/golpe/motor/equipo.js?${n++}`); return { tier: m.guess(), crashed: m.crashed, box };
}
test('cada aparato recibe su nivel', async () => {
  assert.equal((await tier({ userAgent: UA.pc, hardwareConcurrency: 12, deviceMemory: 8 }, [1920, 1080])).tier, 'alta');
  assert.equal((await tier({ userAgent: UA.pc, hardwareConcurrency: 4, deviceMemory: 4 }, [1366, 768])).tier, 'baja');
  assert.equal((await tier({ userAgent: UA.iphone, hardwareConcurrency: 4 }, [393, 852])).tier, 'baja');
  assert.equal((await tier({ userAgent: UA.iphone, hardwareConcurrency: 4 }, [375, 667])).tier, 'minima');
  assert.equal((await tier({ userAgent: UA.android, hardwareConcurrency: 8, deviceMemory: 3 }, [360, 800])).tier, 'minima');
  assert.equal((await tier({ userAgent: UA.android, hardwareConcurrency: 8, deviceMemory: 8 }, [412, 915])).tier, 'baja');
  assert.equal((await tier({ userAgent: UA.mac, platform: 'MacIntel', maxTouchPoints: 5, hardwareConcurrency: 8 }, [820, 1180])).tier, 'baja', 'el iPad se hace pasar por Mac');
});
test('si la última partida murió de golpe, baja un nivel y lo recuerda', async () => {
  const phone = { userAgent: UA.iphone, hardwareConcurrency: 4 }, a = await tier(phone, [393, 852], { 'nsound-golpe-vivo': String(Date.now() - 20000) });
  assert.equal(a.crashed, true); assert.equal(a.tier, 'minima'); assert.equal(a.box['nsound-golpe-vivo'], undefined);
  const b = await tier(phone, [393, 852], a.box); assert.equal(b.crashed, false); assert.equal(b.tier, 'minima');
  const c = await tier(phone, [393, 852], { 'nsound-golpe-vivo': String(Date.now() - 9 * 3600e3) }); assert.equal(c.crashed, false, 'un latido de ayer no cuenta');
});
