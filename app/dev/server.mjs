// Servidor de pruebas: sirve dist/ y hace de puente para leer YouTube/LRCLIB y otros servicios (en un navegador no hay CORS).
// Uso local:  node app/build.mjs && node app/dev/server.mjs [puerto]
// En la nube (Render, ver render.yaml): usa PORT, escucha en 0.0.0.0 y exige la clave LS_TOKEN (la primera vez se pide en un formulario).
import { createServer } from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT) || Number(process.argv[2]) || 5173;
const host = process.env.LS_HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const TOKEN = process.env.LS_TOKEN || '';                     // vacío = sin clave (solo en local)
const ALLOWED = ['www.youtube.com', 'lrclib.net', 'n1x0321.github.io', 'musicbrainz.org', 'open.spotify.com', 'api.deezer.com', 'music.apple.com', 'soundcloud.com'];
const POST_ALLOWED = ['music.youtube.com'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.html': 'text/html; charset=utf-8' };
const MAX_BODY = 200 * 1024;

const cookieKey = (req) => /(?:^|;\s*)ls=([^;]+)/.exec(req.headers.cookie || '')?.[1];

// La cookie NO es la clave: es un HMAC de ella (no se puede deducir la clave a partir de la cookie).
const SESSION = TOKEN ? createHmac('sha256', TOKEN).update('nsound-session-v1').digest('hex') : '';
const same = (a, b) => { const x = createHmac('sha256', 'cmp').update(String(a)).digest(), y = createHmac('sha256', 'cmp').update(String(b)).digest(); return timingSafeEqual(x, y); };

// Solo se atiende con el nombre de host esperado (evita DNS rebinding). En la nube se usa el que da Render si existe.
const HOSTS = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
if (process.env.RENDER_EXTERNAL_HOSTNAME) HOSTS.add(process.env.RENDER_EXTERNAL_HOSTNAME);
const checkHost = !process.env.PORT || !!process.env.RENDER_EXTERNAL_HOSTNAME;

/** Sigue las redirecciones a mano: cada salto debe ser https y de un host permitido. */
async function fetchChecked(target, init, allowed) {
  let url = target;
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { ...init, redirect: 'manual' });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      const next = new URL(r.headers.get('location'), url);
      if (next.protocol !== 'https:' || !allowed.includes(next.hostname)) throw new Error('redirección no permitida');
      url = next; init = { ...init, method: 'GET', body: undefined };
      continue;
    }
    return r;
  }
  throw new Error('demasiadas redirecciones');
}

const LOGIN = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nsound · acceso privado</title>
<body style="font:16px system-ui;background:#121214;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0"><form method="post" action="/__login" style="display:grid;gap:12px;width:min(320px,90vw)">
<b>Acceso privado</b><input name="k" type="password" autocomplete="current-password" placeholder="Clave" style="padding:10px;border-radius:8px;border:1px solid #444;background:#1c1c20;color:#fff"><button style="padding:10px;border-radius:8px;border:0;background:#fff;color:#000;font-weight:700">Entrar</button></form>`;

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  // /healthz va antes de la comprobación de Host: el chequeo de salud de Render puede llegar con otro nombre de host
  if (url.pathname === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
  if (checkHost && !HOSTS.has(req.headers.host || '')) { res.writeHead(403).end('host no permitido'); return; }

  // Clave de acceso: en la nube nadie usa el puente sin ella
  if (TOKEN) {
    if (url.pathname === '/__login' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 2048) { res.writeHead(413).end('demasiado grande'); return; } }
      if (same(new URLSearchParams(body).get('k') || '', TOKEN)) {
        const secure = process.env.PORT ? '; Secure' : '';
        res.writeHead(303, { 'Set-Cookie': `ls=${SESSION}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict${secure}`, Location: '/' }).end();
      } else res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8' }).end(LOGIN.replace('<b>Acceso privado</b>', '<b>Acceso privado</b><span style="color:#ff6b6b">Clave incorrecta</span>'));
      return;
    }
    if (!same(cookieKey(req) || '', SESSION)) { res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8' }).end(LOGIN); return; }
  }

  if (url.pathname === '/__proxy') {
    try {
      const target = new URL(url.searchParams.get('url') || '');
      if (target.protocol !== 'https:' || !ALLOWED.includes(target.hostname)) { res.writeHead(403).end('host no permitido'); return; }
      const r = await fetchChecked(target, { headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9' } }, ALLOWED);
      const t = await r.text(); res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'text/plain' }).end(t);
    } catch (e) { if (!res.headersSent) res.writeHead(502).end(String(e)); else res.destroy(); }
    return;
  }
  if (url.pathname === '/__post' && req.method === 'POST') {
    try {
      const target = new URL(url.searchParams.get('url') || '');
      if (target.protocol !== 'https:' || !POST_ALLOWED.includes(target.hostname)) { res.writeHead(403).end('host no permitido'); return; }
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > MAX_BODY) { res.writeHead(413).end('demasiado grande'); return; } }
      const r = await fetchChecked(target, { method: 'POST', body, headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Origin: 'https://music.youtube.com', Referer: 'https://music.youtube.com/', 'Accept-Language': 'es-ES,es;q=0.9' } }, POST_ALLOWED);
      const t = await r.text(); res.writeHead(r.status, { 'Content-Type': 'application/json' }).end(t);
    } catch (e) { if (!res.headersSent) res.writeHead(502).end(String(e)); else res.destroy(); }
    return;
  }
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/\.\./g, '');
  const file = join(dist, rel);
  if (!existsSync(file)) { res.writeHead(404).end('no encontrado'); return; }
  const ext = rel.slice(rel.lastIndexOf('.'));
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream' }).end(readFileSync(file));
}).listen(port, host, () => console.log(`Nsound (pruebas) en http://${host}:${port}${TOKEN ? ' (con clave)' : ''}`));

process.on('uncaughtException', (e) => console.error('Error no controlado (el servidor sigue):', e));
process.on('unhandledRejection', (e) => console.error('Promesa rechazada (el servidor sigue):', e));
