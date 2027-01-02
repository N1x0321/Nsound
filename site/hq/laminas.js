/* Personajes de Nsound: el dibujo original tal cual, con relieve y dirección. No es un cartel que sigue a la cámara:
   tiene rumbo, enseña frente, perfil o espalda según desde dónde se mire, y su mapa de relieve le da volumen al rodearlo.

     import { Lamina, cargaLaminas } from './laminas.js';
     const datos = await cargaLaminas('img/chico/'), chico = new Lamina(THREE, datos, 'rayo');
     escena.add(chico.g); chico.rumbo = 0; chico.accion = 'andar'; cada fotograma: chico.paso(dt, camara); chico.vestir('verano'); */

export const ROPAS = { rayo: 'Sudadera del rayo', base: 'Varsity', sudadera: 'Sudadera negra', bomber: 'Bomber con capucha', vaquera: 'Camuflaje', cuero: 'Chaqueta verde', elegante: 'Jersey crema', paja: 'Sombrero de paja', rayas: 'Camisa de rayas', verano: 'Verano', abrigo: 'Abrigo largo' };
export async function cargaLaminas(ruta) { const r = await fetch(ruta + 'laminas.json'); if (!r.ok) throw new Error('láminas ' + r.status); return { ruta, hojas: await r.json() }; }

const PXM = 469;                                   // 469 píxeles de lámina = 1 metro (1,79 m de alto)
const vuelta = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
/* qué dibujo toca según desde dónde se mira: [grados desde el frente, dibujos]. Entre 0 y 180 los dibujos miran a la izquierda; hacia la derecha se reflejan.
   Con bolso se usa el mismo nombre acabado en M si existe */
const QUIETO = [[0, ['lata']], [90, ['w4']], [135, ['tres']], [180, ['esp']]];
const ACCIONES = {
  quieto: { v: QUIETO }, bebe: { v: [[0, ['bebe']], ...QUIETO.slice(1)] }, movil: { v: [[0, ['movil']], ...QUIETO.slice(1)] },
  andar: { v: [[0, ['f0', 'f1']], [90, ['w0', 'w1', 'w2', 'w3', 'w4', 'w5']], [180, ['e0', 'e1']]], paso: 1 },
  arcade: { v: [[0, ['lata']], [90, ['senala']], [180, ['juega']]], mano: -1 }, baile: { v: [[0, ['baile']]], tope: .7 }, mando: { v: [[0, ['mando']]], tope: .7 }, relax: { v: [[0, ['relax']]], tope: .7 }, cuclillas: { v: [[90, ['cuclillas']]], tope: 1.2 },
  mochila: { v: [[0, ['mochila-frente']], [42, ['mochila-34']], [90, ['mochila-perfil']], [180, ['mochila-espalda']]] }, bolsa: { v: [[0, ['bolsa-frente']], [45, ['bolsa-34']], [90, ['bolsa-lado']], [180, ['bolsa-espalda']]] }
};
/* qué lleva cada ropa: mochila a la espalda o bolsa en la mano */
export const BOLSO = { rayo: 'mochila', sudadera: 'mochila', vaquera: 'mochila', elegante: 'mochila', rayas: 'mochila', verano: 'mochila', base: 'bolsa', bomber: 'bolsa', cuero: 'bolsa', paja: 'bolsa', abrigo: 'bolsa' };
const REPUESTO = { f0: 'lata', f1: 'lata', e0: 'esp', e1: 'esp', senala: 'w0', baile: 'lata', cuclillas: 'lata', juega: 'esp', senalaM: 'w0M', f0M: 'lataM', f1M: 'lataM', e0M: 'espM', e1M: 'espM' };

const VERT = `#include <common>
#include <fog_pars_vertex>
uniform sampler2D rel; uniform vec4 caja; uniform float espejo, hondo, resp, vaiven, alto; varying vec2 vU; varying float vY;
void main() { vec2 q = vec2(espejo < 0. ? 1. - uv.x : uv.x, uv.y); vU = caja.xy + q * caja.zw; vY = uv.y; vec3 p = position; float z = texture2D(rel, vU).r; p.z += z * hondo;
  float pecho = smoothstep(.42, .72, uv.y); p.y += pecho * resp * .0055 / alto; p.x *= 1. + sin(smoothstep(.45, .85, uv.y) * 3.14159) * resp * .006; p.x += vaiven * uv.y * uv.y;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, FRAG = `#include <common>
#include <fog_pars_fragment>
uniform sampler2D map, rel; uniform vec4 caja; uniform vec2 pz; uniform float espejo, ver; uniform vec3 luz, bordeA, bordeB; varying vec2 vU; varying float vY;
void main() { vec4 c = texture2D(map, vU); float a = c.a * ver; if (a < .1) discard;
  float l = texture2D(rel, vU - vec2(pz.x, 0.)).r, r = texture2D(rel, vU + vec2(pz.x, 0.)).r, u = texture2D(rel, vU + vec2(0., pz.y)).r, d = texture2D(rel, vU - vec2(0., pz.y)).r; vec2 n = vec2((l - r) * espejo, d - u); float canto = smoothstep(.16, .75, length(n));
  vec3 k = c.rgb * luz * (1. - .16 * smoothstep(.05, .7, n.x * .55 - n.y * .5)) * mix(.86, 1., smoothstep(-.02, .22, vY)); k += mix(bordeA, bordeB, smoothstep(-.3, .3, n.x)) * canto * .1;
  gl_FragColor = vec4(k, a);
#include <colorspace_fragment>
#include <fog_fragment>
}`;
let malla = null; const RAD = Math.PI / 180;
export class Lamina {
  constructor(THREE, datos, hoja, { mitad = false, sombra = null, giro = .55, luz = 0xd9cfe0 } = {}) {
    Object.assign(this, { THREE, datos, mitad, giro, g: new THREE.Group(), rumbo: 0, accion: 'quieto', bolso: false, t: Math.random() * 9, ritmo: 8, pulso: 0, cara: -1, dir: 1, clave: '', hoja: null, pide: null, fija: null, corre: false, escala: 1, listo: false, fundido: 1 });
    malla ??= new THREE.PlaneGeometry(1, 1, 22, 40); this.caras = [0, 1].map(i => { const m = new THREE.Mesh(malla, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, fog: true, toneMapped: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: null }, rel: { value: null }, caja: { value: new THREE.Vector4(0, 0, 1, 1) }, pz: { value: new THREE.Vector2() }, espejo: { value: 1 }, hondo: { value: .1 }, resp: { value: 0 }, vaiven: { value: 0 }, alto: { value: 1.8 }, ver: { value: 1 }, luz: { value: new THREE.Color(luz) }, bordeA: { value: new THREE.Color(0x4a7bff) }, bordeB: { value: new THREE.Color(0xff4a5e) } } })); m.visible = false; m.renderOrder = i; m.frustumCulled = false; m.userData.solid = uv => this.toca(m, uv); this.g.add(m); return m; }); this.sombra = sombra; if (sombra) this.g.add(sombra);
  }
  async carga(id) {
    const T = this.THREE, L = new T.ImageLoader(), k = this.mitad ? .5 : 1, lienzo = (i, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: w < 400 }); x.drawImage(i, 0, 0, w, h); return c; };
    const una = async n => { const [a, z] = await Promise.all([L.loadAsync(this.datos.ruta + n + '.webp'), L.loadAsync(this.datos.ruta + n + '-z.webp')]), map = new T.Texture(k < 1 ? lienzo(a, a.width * k, a.height * k) : a), rel = new T.Texture(z), s = lienzo(a, 256, Math.round(256 * a.height / a.width)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = this.mitad ? 2 : 8; map.needsUpdate = true; rel.needsUpdate = true; rel.generateMipmaps = false; rel.minFilter = T.LinearFilter; return { map, rel, z: [z.width, z.height], alfa: s.getContext('2d').getImageData(0, 0, s.width, s.height), ...this.datos.hojas[n] }; };
    const hojas = await Promise.all([id, id + '-m'].filter(n => this.datos.hojas[n]).map(una)), p = {}; for (const h of hojas) for (const n in h.p) p[n] = [h, ...h.p[n]]; return { hojas, p };
  }
  libera(h) { for (const q of h?.hojas ?? []) { q.map.dispose(); q.rel.dispose(); } }
  /* cambia de ropa: la nueva entra cuando ya está cargada, y la anterior se libera */
  async vestir(id) { this.pide = id; const h = await this.carga(id); if (this.pide !== id) { this.libera(h); return false; } const v = this.hoja; this.hoja = h; this.id = id; this.clave = ''; this.caras[1].visible = false; this.fundido = 1; this.listo = true; this.libera(v); return true; }
  toca(m, uv) { const h = m.userData.h; if (!h || !uv || !m.visible) return false; const c = m.material.uniforms.caja.value, u = m.userData.esp < 0 ? 1 - uv.x : uv.x, A = h.alfa, x = Math.floor((c.x + u * c.z) * A.width), y = Math.floor((1 - (c.y + uv.y * c.w)) * A.height); return (A.data[(y * A.width + x) * 4 + 3] ?? 0) > 70; }
  dibujo(n) { const p = this.hoja.p; if (this.bolso && !n.endsWith('M')) { const q = p[n + 'M'] ?? p[REPUESTO[n + 'M']]; if (q) return q; } return p[n] ?? p[REPUESTO[n]]; }
  pinta(m, [h, x, y, w, a, px, py], esp) {
    const U = m.material.uniforms, e = this.escala / PXM; U.map.value = h.map; U.rel.value = h.rel; U.caja.value.set(x / h.W, 1 - (y + a) / h.H, w / h.W, a / h.H); U.pz.value.set(1.2 / h.z[0], 1.2 / h.z[1]); U.espejo.value = esp; U.alto.value = a * e; Object.assign(m.userData, { esp, h, base: (py - a / 2) * e }); m.scale.set(w * e, a * e, 1); m.position.set((w / 2 - px) * esp * e, m.userData.base, 0); m.visible = true;
  }
  /* dt en segundos; camara: cualquier objeto con position */
  paso(dt, camara) {
    this.t += dt; if (!this.hoja) return; const g = this.g, c = Math.atan2(camara.position.x - g.position.x, camara.position.z - g.position.z), f = vuelta(this.rumbo - c), a = Math.abs(f), A = this.fija != null ? { v: [[90, [String(this.fija)]]], tope: 1.2 } : ACCIONES[this.accion] ?? ACCIONES.quieto;
    /* la vista más cercana al ángulo real, con margen para que no dude en el límite */
    let i = 0, mejor = 9; A.v.forEach(([gr, L], k) => { if (!this.dibujo(L[0])) return; const d = Math.abs(a - gr * RAD) - (k === this.cara && this.accion === this.era ? .1 : 0); if (d < mejor) { mejor = d; i = k; } });
    const [gr, L] = A.v[i], centro = gr === 0 || gr === 180, esp = centro ? (A.tope && gr === 0 ? this.dir : gr === 180 ? A.mano ?? 1 : 1) : a < .12 || a > 3.02 ? this.dir : f > 0 ? -1 : 1; let resto = gr === 180 ? vuelta(f - Math.PI) : centro ? f : f + esp * gr * RAD; if (A.tope) resto = Math.max(-A.tope, Math.min(A.tope, resto));
    const anda = this.accion === 'andar' && this.fija == null, n = L[A.paso ? Math.floor(this.t * this.ritmo * (L.length === 2 ? .5 : 1)) % L.length : 0], d = this.dibujo(n), [M, N] = this.caras; if (!d) return;
    const clave = d[0].map.id + ':' + d[1] + ',' + d[2] + ',' + esp; this.fundido = Math.min(1, this.fundido + dt / .11);
    if (clave !== this.clave) { const sigue = (anda && this.era === 'andar' && i === this.cara && gr === 90) || (this.fija != null && this.corre); if (this.clave && !sigue) { this.pinta(N, this.ultimo, this.dir); N.rotation.y = M.rotation.y; N.renderOrder = 0; M.renderOrder = 1; this.fundido = 0; } this.pinta(M, d, esp); this.clave = clave; this.ultimo = d; this.dir = esp; } this.cara = i; this.era = this.accion;
    g.rotation.y = c; M.rotation.y = resto * this.giro; N.visible = this.fundido < 1; /* el dibujo nuevo entra por encima del viejo, sin que se transparente la sala */ M.material.uniforms.ver.value = Math.min(1, this.fundido * 2); N.material.uniforms.ver.value = Math.min(1, 2 - this.fundido * 2); M.material.depthWrite = this.fundido >= .5; N.material.depthWrite = false;
    const quieta = this.accion === 'mochila' || this.accion === 'bolsa', r = anda || quieta ? 0 : Math.sin(this.t * 1.75) * .5 + .5; for (const q of this.caras) { const U = q.material.uniforms; U.resp.value = quieta ? 0 : r + this.pulso * 6; U.vaiven.value = anda || quieta ? 0 : Math.sin(this.t * .83) * .006; }
    const ciclo = this.t * this.ritmo * (gr === 90 ? Math.PI / 3 : Math.PI / 2); M.position.y = M.userData.base + (anda ? Math.abs(Math.sin(ciclo)) * .018 : 0); M.rotation.z = anda && gr !== 90 ? Math.sin(ciclo) * .014 : 0;
  }
}
