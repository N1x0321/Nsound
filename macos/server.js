'use strict';
/* Servidor local de Nsound para Mac: sirve la interfaz en http://127.0.0.1 y hace de puente para leer YouTube/LRCLIB
   (la página no puede pedirlos directamente por CORS). Misma lista de servicios que app/dev/server.mjs.
   Solo escucha en 127.0.0.1 y rechaza peticiones cuyo Host no sea el suyo (protege de DNS rebinding). */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ALLOWED = ['www.youtube.com', 'lrclib.net', 'n1x0321.github.io', 'open.spotify.com', 'api.deezer.com', 'music.apple.com', 'soundcloud.com'];
const POST_ALLOWED = ['music.youtube.com'];
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8' };
const FILES = new Set(['index.html', 'eq.js', 'sw.js']);
const MAX_BODY = 200 * 1024;
/** Puerto fijo para que el origen (y con él la biblioteca guardada en la página) sea siempre el mismo. */
const PREFERRED_PORT = 47821;

function createNsoundServer(uiDir) {
  let port = 0;
  const server = http.createServer(async (req, res) => {
    try {
      if (req.headers.host !== `127.0.0.1:${port}`) { res.writeHead(403).end('host no permitido'); return; }
      if (req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403).end('origen no permitido'); return; }
      const url = new URL(req.url, 'http://127.0.0.1');

      if (url.pathname === '/__proxy' && req.method === 'GET') {
        const target = new URL(url.searchParams.get('url') || '');
        if (target.protocol !== 'https:' || !ALLOWED.includes(target.hostname)) { res.writeHead(403).end('host no permitido'); return; }
        const r = await fetch(target, { headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9' } });
        const t = await r.text();
        res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'text/plain' }).end(t);
        return;
      }
      if (url.pathname === '/__post' && req.method === 'POST') {
        const origin = req.headers.origin;
        if (origin && origin !== `http://127.0.0.1:${port}`) { res.writeHead(403).end('origen no permitido'); return; }
        const target = new URL(url.searchParams.get('url') || '');
        if (target.protocol !== 'https:' || !POST_ALLOWED.includes(target.hostname)) { res.writeHead(403).end('host no permitido'); return; }
        let body = '';
        for await (const chunk of req) { body += chunk; if (body.length > MAX_BODY) { res.writeHead(413).end('demasiado grande'); return; } }
        const r = await fetch(target, { method: 'POST', body, headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Origin: 'https://music.youtube.com', Referer: 'https://music.youtube.com/', 'Accept-Language': 'es-ES,es;q=0.9' } });
        const t = await r.text();
        res.writeHead(r.status, { 'Content-Type': 'application/json' }).end(t);
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
      const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (!FILES.has(name)) { res.writeHead(404).end('no encontrado'); return; }
      const file = path.join(uiDir, name);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(name)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(fs.readFileSync(file));
    } catch (e) {
      if (!res.headersSent) res.writeHead(502).end(String(e)); else res.destroy();
    }
  });

  /** Devuelve la dirección en la que quedó escuchando (el puerto fijo, o uno libre si está ocupado). */
  function start() {
    return new Promise((resolve, reject) => {
      const tryPort = (p, fallback) => {
        server.once('error', (e) => { if (fallback && e.code === 'EADDRINUSE') tryPort(0, false); else reject(e); });
        server.listen(p, '127.0.0.1', () => { port = server.address().port; resolve(`http://127.0.0.1:${port}/`); });
      };
      tryPort(PREFERRED_PORT, true);
    });
  }
  return { server, start, close: () => server.close() };
}

module.exports = { createNsoundServer, PREFERRED_PORT, ALLOWED, POST_ALLOWED };
