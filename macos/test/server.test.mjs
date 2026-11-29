import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';

const { createNsoundServer } = createRequire(import.meta.url)('../server.js');

// fetch no deja cambiar la cabecera Host, así que las pruebas usan http.request
const send = (url, { headers = {}, method = 'GET' } = {}) => new Promise((resolve, reject) => {
  const u = new URL(url);
  const r = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method, headers: { Host: u.host, ...headers } }, (res) => {
    let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve({ status: res.statusCode, body: b }));
  });
  r.on('error', reject); r.end();
});

test('sirve la interfaz y rechaza lo demás', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'nsound-ui-'));
  writeFileSync(join(dir, 'index.html'), '<h1>hola</h1>'); writeFileSync(join(dir, 'secreto.txt'), 'no');
  const s = createNsoundServer(dir); const base = await s.start();
  try {
    assert.equal((await send(base)).body, '<h1>hola</h1>');
    assert.equal((await send(base + 'secreto.txt')).status, 404);
    assert.equal((await send(base + '..%2f..%2fetc%2fpasswd')).status, 404);
    assert.equal((await send(base, { headers: { Host: 'evil.example' } })).status, 403);           // DNS rebinding
    assert.equal((await send(base, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
    assert.equal((await send(base + '__proxy?url=' + encodeURIComponent('https://example.com/'))).status, 403);    // host fuera de la lista
    assert.equal((await send(base + '__proxy?url=' + encodeURIComponent('http://www.youtube.com/'))).status, 403); // sin https
    assert.equal((await send(base + '__post?url=' + encodeURIComponent('https://example.com/'), { method: 'POST' })).status, 403);
    assert.equal((await send(base + '__post?url=' + encodeURIComponent('https://music.youtube.com/'), { method: 'POST', headers: { Origin: 'http://evil.example' } })).status, 403);
  } finally { s.close(); }
});
