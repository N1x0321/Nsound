import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../src/js/00-update.js');
require('../src/js/00-remote.js');
const LS = globalThis.LS;

// Mismos casos que windows/LibreStream.Core.Tests/Updates/RemoteConfigTests.cs
test('config remota: lo que falta o no se entiende deja todo encendido', () => {
  for (const raw of [null, undefined, 5, [], 'x', {}]) {
    const c = LS.parseRemoteConfig(raw);
    assert.deepEqual(c, { features: { mixes: true, radio: true, downloads: true, eq: true }, notice: null, minVersion: null });
  }
  const c = LS.parseRemoteConfig({ features: { radio: false, eq: 'no', otra: false }, minVersion: '0.0.0-dev', notice: { active: true, id: 'a1', title: ' Hola ', text: 'Texto', url: 'javascript:alert(1)', level: 'raro' } });
  assert.deepEqual(c.features, { mixes: true, radio: false, downloads: true, eq: true });
  assert.equal(c.minVersion, null);
  assert.deepEqual(c.notice, { id: 'a1', title: 'Hola', text: 'Texto', url: '', level: 'info' });
  assert.equal(LS.parseRemoteConfig({ notice: { active: false, title: 'x' } }).notice, null);
  assert.equal(LS.parseRemoteConfig({ notice: { title: '', text: '' } }).notice, null);
  assert.equal(LS.parseRemoteConfig({ notice: { title: 'x', url: 'https://n1x0321.github.io/Nsound/' } }).notice.url, 'https://n1x0321.github.io/Nsound/');
  assert.equal(LS.parseRemoteConfig({ notice: { title: 'x', text: 'y'.repeat(400) } }).notice.text.length, 280);
});

test('config remota: «actualiza» va antes que el aviso y no se puede cerrar', () => {
  const cfg = LS.parseRemoteConfig({ minVersion: 'v0.8.0-beta.14', notice: { id: 'n1', title: 'Aviso' } });
  const old = LS.remoteBanner(cfg, '0.8.0-beta.13', null);
  assert.equal(old.kind, 'outdated'); assert.equal(old.closable, false); assert.match(old.text, /0\.8\.0-beta\.14/);
  assert.equal(LS.remoteBanner(cfg, '0.8.0-beta.14', null).kind, 'notice');
  assert.equal(LS.remoteBanner(cfg, '0.8.0-beta.16', 'n1'), null);          // aviso ya cerrado
  assert.equal(LS.remoteBanner(cfg, '0.0.0-dev+abc', null).kind, 'notice');  // en desarrollo nunca se pide actualizar
  assert.equal(LS.remoteBanner(cfg, '__NSOUND_VERSION__', null).kind, 'notice');
  assert.equal(LS.remoteBanner(LS.parseRemoteConfig({}), '0.8.0-beta.1', null), null);
});

test('config remota: descarga como mucho cada 15 min y guarda la última buena', async () => {
  const data = {}; let t = 1_000_000, calls = 0, reply = '{"features":{"mixes":false}}';
  const storage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  const mk = () => LS.createRemoteConfig({ storage, now: () => t, fetchText: async (url) => { calls++; assert.match(url, /^https:\/\/n1x0321\.github\.io\/Nsound\/config\.json\?t=\d+$/); if (reply instanceof Error) throw reply; return reply; } });
  const r = mk();
  assert.equal(r.current().features.mixes, true);
  assert.equal((await r.refresh()).features.mixes, false);
  await r.refresh(); assert.equal(calls, 1);
  t += 16 * 60 * 1000; reply = 'esto no es json';
  assert.equal((await r.refresh()).features.mixes, false); assert.equal(calls, 2);   // fichero roto: se queda la anterior
  reply = new Error('sin red'); await r.refresh(true); assert.equal(calls, 3);
  assert.equal(mk().current().features.mixes, false);    // al reabrir la app, sin conexión
  r.dismiss('n1'); assert.equal(mk().dismissed(), 'n1');
});
