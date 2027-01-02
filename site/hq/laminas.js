/* Personajes de Nsound: el dibujo original tal cual, con relieve y dirección. No es un cartel que sigue a la cámara:
   tiene rumbo, enseña frente, perfil o espalda según desde dónde se mire, y su mapa de relieve le da volumen al rodearlo.

     import { Lamina, cargaLaminas } from './laminas.js';
     const datos = await cargaLaminas('img/chico/'), chico = new Lamina(THREE, datos, 'rayo');
     escena.add(chico.g); chico.rumbo = 0; chico.accion = 'andar'; cada fotograma: chico.paso(dt, camara); chico.vestir('verano'); */

export const ROPAS = { rayo: 'Sudadera del rayo', base: 'Varsity', sudadera: 'Sudadera negra', bomber: 'Bomber con capucha', vaquera: 'Camuflaje', cuero: 'Chaqueta verde', elegante: 'Jersey crema', paja: 'Sombrero de paja', rayas: 'Camisa de rayas', verano: 'Verano', abrigo: 'Abrigo largo' };
export async function cargaLaminas(ruta) { const r = await fetch(ruta + 'laminas.json'); if (!r.ok) throw new Error('láminas ' + r.status); return { ruta, hojas: await r.json() }; }

const PXM = 469;                                   // 469 píxeles de lámina = 1 metro (1,79 m de alto)
const vuelta = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
/* qué dibujo toca en cada acción: de frente, de lado (mirando a la izquierda) y de espaldas */
const ACCIONES = {
  quieto: { frente: ['lata'], lado: ['w4'], espalda: ['esp'] }, bebe: { frente: ['bebe'], lado: ['w4'], espalda: ['esp'] }, movil: { frente: ['movil'], lado: ['w4'], espalda: ['esp'] },
  andar: { frente: ['f0', 'f1'], lado: ['w0', 'w1', 'w2', 'w3', 'w4', 'w5'], espalda: ['e0', 'e1'], paso: 1 },
  arcade: { frente: ['lata'], lado: ['senala'], espalda: ['juega'] }, baile: { frente: ['baile'], solo: 1 }, mando: { frente: ['mando'], solo: 1 }, relax: { frente: ['relax'], solo: 1 }, cuclillas: { lado: ['cuclillas'], solo: 1 }
};
const REPUESTO = { f0: 'lata', f1: 'lata', e0: 'esp', e1: 'esp', senala: 'w0', baile: 'lata', cuclillas: 'lata', juega: 'esp' };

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
let malla = null;
export class Lamina {
  constructor(THREE, datos, hoja, { mitad = false, sombra = null, giro = .55, luz = 0xd9cfe0 } = {}) {
    Object.assign(this, { THREE, datos, mitad, giro, g: new THREE.Group(), rumbo: 0, accion: 'quieto', t: Math.random() * 9, ritmo: 8, pulso: 0, vista: 'frente', dir: 1, clave: '', hojas: {}, hoja: null, pide: null, fija: null, escala: 1, listo: false });
    malla ??= new THREE.PlaneGeometry(1, 1, 22, 40); this.caras = [0, 1].map(i => { const m = new THREE.Mesh(malla, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, fog: true, toneMapped: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: null }, rel: { value: null }, caja: { value: new THREE.Vector4(0, 0, 1, 1) }, pz: { value: new THREE.Vector2() }, espejo: { value: 1 }, hondo: { value: .1 }, resp: { value: 0 }, vaiven: { value: 0 }, alto: { value: 1.8 }, ver: { value: 1 }, luz: { value: new THREE.Color(luz) }, bordeA: { value: new THREE.Color(0x4a7bff) }, bordeB: { value: new THREE.Color(0xff4a5e) } } })); m.visible = false; m.renderOrder = i; m.frustumCulled = false; m.userData.solid = uv => this.toca(m, uv); this.g.add(m); return m; }); this.sombra = sombra; if (sombra) this.g.add(sombra); this.vestir(hoja);
  }
  async carga(id) {
    const T = this.THREE, L = new T.ImageLoader(), img = await Promise.all([L.loadAsync(this.datos.ruta + id + '.webp'), L.loadAsync(this.datos.ruta + id + '-z.webp')]), k = this.mitad ? .5 : 1, lienzo = (i, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: w < 400 }); x.drawImage(i, 0, 0, w, h); return c; };
    const map = new T.Texture(k < 1 ? lienzo(img[0], img[0].width * k, img[0].height * k) : img[0]); map.colorSpace = T.SRGBColorSpace; map.anisotropy = this.mitad ? 2 : 8; map.needsUpdate = true; const rel = new T.Texture(img[1]); rel.needsUpdate = true; rel.generateMipmaps = false; rel.minFilter = T.LinearFilter; const s = lienzo(img[0], 256, Math.round(256 * img[0].height / img[0].width)); return { map, rel, z: [img[1].width, img[1].height], alfa: s.getContext('2d').getImageData(0, 0, s.width, s.height), ...this.datos.hojas[id] };
  }
  /* cambia de ropa: la nueva entra cuando ya está cargada, y la anterior se libera */
  async vestir(id) { this.pide = id; const h = await this.carga(id); if (this.pide !== id) { h.map.dispose(); h.rel.dispose(); return false; } const v = this.hoja; this.hoja = h; this.id = id; this.clave = ''; this.caras[1].visible = false; this.pinta(this.caras[0], this.ultimo ?? Object.keys(h.p)[0], this.dir); this.listo = true; if (v) { v.map.dispose(); v.rel.dispose(); } return true; }
  toca(m, uv) { const h = this.hoja; if (!h || !uv || !m.visible) return false; const c = m.material.uniforms.caja.value, u = m.userData.esp < 0 ? 1 - uv.x : uv.x, A = h.alfa, x = Math.floor((c.x + u * c.z) * A.width), y = Math.floor((1 - (c.y + uv.y * c.w)) * A.height); return (A.data[(y * A.width + x) * 4 + 3] ?? 0) > 70; }
  pinta(m, pose, esp) {
    const h = this.hoja; let p = h.p[pose] ?? h.p[REPUESTO[pose]] ?? h.p.lata; if (!p) return; const [x, y, w, a, px, py] = p, U = m.material.uniforms, e = this.escala / PXM; U.map.value = h.map; U.rel.value = h.rel; U.caja.value.set(x / h.W, 1 - (y + a) / h.H, w / h.W, a / h.H); U.pz.value.set(1.2 / h.z[0], 1.2 / h.z[1]); U.espejo.value = esp; U.alto.value = a * e; m.userData.esp = esp; m.scale.set(w * e, a * e, 1); m.position.set((w / 2 - px) * esp * e, (py - a / 2) * e, 0); m.visible = true;
  }
  /* dt en segundos; camara: cualquier objeto con position */
  paso(dt, camara) {
    this.t += dt; const h = this.hoja; if (!h) return; const g = this.g, c = Math.atan2(camara.position.x - g.position.x, camara.position.z - g.position.z), f = vuelta(this.rumbo - c), a = Math.abs(f); let pose, esp = this.dir, resto;
    if (this.fija != null) { pose = String(this.fija); esp = f > .12 ? -1 : f < -.12 ? 1 : this.dir; resto = vuelta(f - (esp < 0 ? Math.PI / 2 : -Math.PI / 2)); if (Math.abs(resto) > 1.2) resto = Math.sign(resto) * 1.2; }
    else {
      const A = ACCIONES[this.accion] ?? ACCIONES.quieto; /* con margen, para que no parpadee justo en el límite */ const m = .1, v = this.vista; if (A.solo) this.vista = 'frente'; else if (v === 'frente' ? a > .84 + m : v === 'espalda' ? a < 2.3 - m : a < .84 - m || a > 2.3 + m) this.vista = a < .84 ? 'frente' : a > 2.3 ? 'espalda' : 'lado';
      const L = A[this.vista] ?? A.lado ?? A.frente; if (A.solo) { esp = this.dir; resto = Math.max(-.7, Math.min(.7, f)); } else if (this.vista === 'lado') { esp = f > 0 ? -1 : 1; resto = f - Math.sign(f) * Math.PI / 2; } else { esp = 1; resto = this.vista === 'frente' ? f : vuelta(f - Math.PI); }
      pose = L[A.paso ? Math.floor(this.t * this.ritmo * (L.length === 2 ? .5 : 1)) % L.length : 0];
    }
    const [M, N] = this.caras, clave = pose + esp; this.fundido = Math.min(1, (this.fundido ?? 1) + dt / .11);
    if (clave !== this.clave) { const anda = this.fija != null ? this.corre : this.accion === 'andar' && this.vista === this.antes && this.vista === 'lado'; if (this.clave && !anda) { this.pinta(N, this.ultimo, this.dir); N.rotation.y = M.rotation.y; N.renderOrder = 0; M.renderOrder = 1; this.fundido = 0; } this.pinta(M, pose, esp); this.clave = clave; this.ultimo = pose; this.dir = esp; this.antes = this.vista; }
    g.rotation.y = c; M.rotation.y = resto * this.giro; N.visible = this.fundido < 1; M.material.uniforms.ver.value = this.fundido < 1 ? .15 + .85 * this.fundido : 1; N.material.uniforms.ver.value = 1 - this.fundido * .55;
    const anda = this.accion === 'andar' && this.fija == null, r = Math.sin(this.t * (anda ? 0 : 1.75)) * .5 + .5, s = anda ? 0 : Math.sin(this.t * .83) * .006; for (const q of this.caras) { const U = q.material.uniforms; U.resp.value = r + this.pulso * 6; U.vaiven.value = s; }
    const paso = anda ? Math.abs(Math.sin(this.t * this.ritmo * (this.vista === 'lado' ? Math.PI / 3 : Math.PI / 2))) : 0; M.position.y = (M.userData.y ??= 0) + this.base(M) + paso * .018; M.position.x += 0; if (anda && this.vista !== 'lado') M.rotation.z = Math.sin(this.t * this.ritmo * Math.PI / 2) * .014; else M.rotation.z = 0;
  }
  base(m) { const p = this.hoja.p[this.ultimo] ?? this.hoja.p[REPUESTO[this.ultimo]] ?? this.hoja.p.lata, e = this.escala / PXM; return p ? (p[5] - p[3] / 2) * e : m.position.y; }
}
