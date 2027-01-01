// Fotografía la app para la guía 3D: site/guia/app/*.webp y zonas.js. Uso: npm run pantallas [-- ios and mac win]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url)), raiz = join(aqui, '../..'), sale = join(raiz, 'site/guia/app'), req = createRequire(import.meta.url);
const { chromium } = req('playwright');
mkdirSync(sale, { recursive: true });
const b64 = (f) => readFileSync(f).toString('base64');

// Medidas en px de CSS; borde = zona segura de arriba y abajo que da cada sistema
const APARATOS = {
  ios: { w: 402, h: 861, dpr: 2, movil: 1, borde: [58, 22], fuente: 'inter' },
  and: { w: 412, h: 879, dpr: 2, movil: 1, borde: [46, 20], fuente: 'roboto' },
  mac: { w: 1240, h: 733, dpr: 1.35, fuente: 'inter' },
  win: { w: 1520, h: 800, dpr: 1.2, fuente: 'selawik' },
};
const FONDOS = ['hq-garaje', 'medallo', 'mansion', 'tokyo'].map((n) => b64(join(raiz, `site/img/fondos/${n}.webp`)));
// Recortes de los fondos (fondo, x, y y ancho en 1600×900) que hacen de portada
const CORTES = [[0, 520, 60, 560], [1, 560, 330, 480], [2, 500, 130, 560], [3, 520, 20, 560], [0, 900, 330, 500], [3, 60, 120, 430], [2, 40, 440, 430], [1, 150, 100, 420]];
const TITULOS = ['MAREA ALTA', 'COBRE Y NEÓN', 'DOMINGO EN MUTE', 'ÚLTIMA PARADA', 'LUCES DE GARAJE', 'PLANTA TRECE', 'SAL Y ASFALTO', 'RADIO AZOTEA'];
const TONOS = ['#ff2a4d', '#ff8a2a', '#3b82f6', '#c04ad0', '#ff4d62', '#5b6cff', '#1fb5a8', '#e0a030'];
const portada = (i, rotulo = true) => { const [f, x, y, s] = CORTES[i]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 544 544" width="544" height="544"><defs><linearGradient id="g" x2="0" y2="1"><stop offset=".45" stop-color="#06060e" stop-opacity="0"/><stop offset="1" stop-color="#06060e" stop-opacity=".92"/></linearGradient></defs><svg viewBox="${x} ${y} ${s} ${s}"><image width="1600" height="900" preserveAspectRatio="xMidYMid slice" href="data:image/webp;base64,${FONDOS[f]}"/></svg><rect width="544" height="544" fill="${TONOS[i]}" opacity=".2"/>${rotulo ? `<rect width="544" height="544" fill="url(#g)"/><text x="34" y="502" font-family="Inter,sans-serif" font-weight="900" font-size="${TITULOS[i].length > 12 ? 46 : 58}" letter-spacing="-1.500" fill="#fff">${TITULOS[i]}</text>` : ''}</svg>`; };

const letra = (k) => [400, 500, 600, 700, 800, 900].flatMap((p) => ['latin'].map((l) => { let f; try { f = req.resolve(`@fontsource/${k}/files/${k}-${l}-${p}-normal.woff2`); } catch { return ''; } return existsSync(f) ? `@font-face{font-family:Guia;font-weight:${p};src:url(data:font/woff2;base64,${b64(f)})}` : ''; })).join('');

function appConDatos() {
  const html = readFileSync(join(raiz, 'app/dist/index.html'), 'utf8'), src = readFileSync(join(raiz, 'app/src/js/04-app.js'), 'utf8'), corte = html.indexOf(src.slice(0, 200));
  if (corte < 0) throw new Error('No encuentro 04-app.js dentro de app/dist/index.html: ejecuta antes node app/build.mjs');
  return html.slice(0, corte) + readFileSync(join(aqui, 'datos.js'), 'utf8') + '\n' + html.slice(corte);
}

const zonas = {}, pide = process.argv.slice(2);
const ficha = (r, a) => [r.x / a.w, r.y / a.h, r.width / a.w, r.height / a.h].map((v) => +v.toFixed(4));

async function abre(b, k) {
  const a = APARATOS[k], c = await b.newContext({ viewport: { width: a.w, height: a.h }, deviceScaleFactor: a.dpr, isMobile: !!a.movil, hasTouch: !!a.movil, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'dark' }), p = await c.newPage();
  p.on('pageerror', (e) => { console.error(k, e.message); process.exitCode = 1; });
  await p.clock.install({ time: new Date('2026-12-28T20:38:00+01:00') });
  const svg = (r, i, rotulo) => r.fulfill({ body: portada(i, rotulo), contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' } });
  const pag = k === 'win' ? readFileSync(join(aqui, 'windows.html'), 'utf8') : appConDatos().replace(/env\(safe-area-inset-(top|bottom)(?:,[^)]*)?\)/g, (_, l) => (a.borde ? a.borde[l === 'top' ? 0 : 1] : 0) + 'px').replace(/env\(safe-area-inset-(left|right)(?:,[^)]*)?\)/g, '0px');
  await c.route('**/*', (r) => {
    const u = new URL(r.request().url()); let m; if (u.protocol === 'data:') return r.continue();
    if (u.href === 'http://guia.local/') return r.fulfill({ body: pag, contentType: 'text/html; charset=utf-8' });
    if (u.pathname === '/logo') return r.fulfill({ path: join(raiz, 'app/src/logo-oscuro.png') });
    if (u.pathname === '/hero') return r.fulfill({ body: Buffer.from(FONDOS[0], 'base64'), contentType: 'image/webp' });
    if ((m = /^\/c(\d)(?:=|$)/.exec(u.pathname)) || (m = /\/vi\/guiaNsnd(\d+)/.exec(u.pathname))) return svg(r, +m[1] % 8);
    if ((m = /^\/a(\d)(?:=|$)/.exec(u.pathname))) return svg(r, +m[1] % 8, false);   // artistas: la misma imagen, sin rótulo
    return r.abort();
  });
  await p.goto('http://guia.local/', { waitUntil: 'load' });
  await p.addStyleTag({ content: `${letra(a.fuente)}body,button,input,select{font-family:Guia,sans-serif!important}*{caret-color:transparent!important}` });
  await p.evaluate(() => document.fonts.ready);
  const calma = async (n = 14) => { for (let i = 0; i < n; i++) { await p.clock.runFor(200); await p.waitForTimeout(20); } };
  const foto = async (nombre, zs) => {
    // fotograma fijo: las animaciones de entrada terminan y las que se repiten se quedan en su punto de reposo
    await p.evaluate(() => document.getAnimations().forEach((x) => { try { const t = x.effect.getComputedTiming().endTime; if (t === Infinity) { x.pause(); x.currentTime = 0; } else x.finish(); } catch (e) { /* ya no está */ } }));
    const png = b64s(await p.screenshot()), url = await aux.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .84); }, png);
    const buf = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(sale, `${k}-${nombre}.webp`), buf);
    const o = (zonas[k] ||= {})[nombre] = {}; for (const [n, q] of Object.entries(zs)) { const r = await p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const { x, y, width, height } = e.getBoundingClientRect(); return { x, y, width, height }; }, q); if (r) o[n] = ficha(r, a); else throw new Error(`${k}-${nombre}: no aparece ${q}`); }
    console.log(`${k}-${nombre}.webp ${Math.round(buf.length / 1024)} KB`);
  };
  return { p, c, calma, foto };
}
const b64s = (b) => b.toString('base64');

const b = await chromium.launch(), aux = await b.newPage();
for (const k of Object.keys(APARATOS)) {
  if (pide.length && !pide.includes(k)) continue;
  const { p, c, calma, foto } = await abre(b, k);
  if (k === 'win') {
    const ver = (n) => p.evaluate((n) => { document.querySelector('#inicio').hidden = n !== 'home'; document.querySelector('#ahora').hidden = n === 'home'; document.querySelector('#pp').setAttribute('href', n === 'suena' ? '#pausa' : '#play'); }, n), z = (s) => `[data-z=${s}]`;
    await foto('home', { dale: z('dale'), mini: 'footer .p', play: z('play'), suena: z('ahora') }); await ver('suena'); await foto('suena', { play: '#ahora ' + z('play'), cierra: z('cierra') }); await ver('pausa'); await foto('pausa', { play: '#ahora ' + z('play'), cierra: z('cierra') });
  } else {
    const menu = Object.fromEntries(['home', 'music', 'videos', 'library', 'week'].map((n) => [n, `#nav [data-page=${n}]`])); menu.settings = APARATOS[k].movil ? '#topSettings' : '#nav [data-page=settings]';
    await calma(20); await foto('home', { ...menu, dale: '#hero .primary', play: '#play' });
    for (const n of ['music', 'videos', 'library', 'week', 'settings']) { await p.evaluate((n) => { location.hash = '#/' + n; }, n); await calma(); await foto(n, { ...menu, play: '#play' }); }
    await p.evaluate(() => { location.hash = '#/home'; }); await calma(); await p.evaluate(() => document.querySelector('#hero .primary').click()); await calma(); await p.evaluate(() => document.querySelector('.now').click()); await calma();
    const z = { play: '#npPlay', cierra: '#npClose' }; await foto('suena', z); await p.evaluate(() => document.querySelector('#npPlay').click()); await calma(6); await foto('pausa', z);
  }
  await c.close();
}
await b.close();
const f = join(sale, 'zonas.js'); let antes = {}; if (pide.length && existsSync(f)) antes = JSON.parse(readFileSync(f, 'utf8').replace(/^[\s\S]*?export default /, '').replace(/;\s*$/, ''));
writeFileSync(f, '/* Lo genera tools/guia/pantallas.mjs: no lo edites a mano. Dónde está cada botón en las imágenes, de 0 a 1 (x, y, ancho, alto). */\nexport default ' + JSON.stringify({ ...antes, ...zonas }).replace(/("(?:ios|and|mac|win)":)/g, '\n$1') + ';\n');
