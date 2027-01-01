/* El escenario 3D: una mesa de estudio con el aparato delante y uno de los fondos de Nsound, desenfocado, detrás.
   Medidas en centímetros. La mesa está en y = 0. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Color, Vector2, Vector3, Box3, Shape, Path, PlaneGeometry, CircleGeometry, RingGeometry, CylinderGeometry,
  ExtrudeGeometry, ShapeGeometry, MeshBasicMaterial, MeshStandardMaterial, MeshPhysicalMaterial, ShaderMaterial, CanvasTexture, TextureLoader, PMREMGenerator, SpotLight, DirectionalLight,
  Raycaster, SRGBColorSpace, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, BackSide, DoubleSide, PCFSoftShadowMap, ACESFilmicToneMapping,
  GLTFLoader, MeshoptDecoder, RoundedBoxGeometry, OrbitControls,
} from './lib/three.js';

/* Cada modelo: medida real, malla de la pantalla, cómo va su textura y arreglo de materiales (los originales venían con acabados de plástico) */
const MODELOS = {
  iphone: { alto: 15, malla: 'pantalla', uv: { cambia: false, fu: false, fv: false }, mat: {}, propio: true },
  galaxy: { alto: 16.3, malla: 'Display_ActiveArea', uv: { cambia: false, fu: false, fv: false }, mat: { Rearcase: { c: 0x33353b, m: 1, r: .32 }, Bezel: { c: 0x2a2c31, m: 1, r: .3 }, Back_Cover_Glass: { c: 0x2b2e36, m: .55, r: .36 }, Antenna_Plastic: { c: 0x26282d, m: .4, r: .5 }, Usb_2: { c: 0x9a9a9a, m: 1, r: .4 }, SAMSUNG_LOGO: { c: 0x8d9099, m: 1, r: .3 } } },
  nitro: { ancho: 36, malla: 'Display', uv: { cambia: false, fu: false, fv: true }, mat: { 'Material.005': { c: 0x8d8d96, m: 0, r: .6 }, Turbo_light: { c: 0xb03a3a, m: 0, r: .5 }, Front_Material: { c: 0x17181c, m: .6, r: .46 } } },
  macbook: { ancho: 35.5, malla: 'screen', uv: { cambia: true, fu: true, fv: true }, mat: { body: { c: 0x9fa2a8, m: 1, r: .4 }, 'Material.028': { c: 0x8a8d93, m: 1, r: .42 }, 'Material.029': { c: 0xb4b7bd, m: 1, r: .32 }, 'black.003': { c: 0x0c0d10, m: .1, r: .5 } } },
};
/* iPhone dibujado por código: marco de aluminio, cristal, meseta de cámaras y botones. Sin logotipos de la marca. */
function rect(w, h, r) { const s = new Shape(), x = w / 2, y = h / 2, k = r * .36; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.bezierCurveTo(x - k, -y, x, -y + k, x, -y + r); s.lineTo(x, y - r); s.bezierCurveTo(x, y - k, x - k, y, x - r, y); s.lineTo(-x + r, y); s.bezierCurveTo(-x + k, y, -x, y - k, -x, y - r); s.lineTo(-x, -y + r); s.bezierCurveTo(-x, -y + k, -x + k, -y, -x + r, -y); return s; }
function telefono(logo) {
  const W = 7.19, H = 15, D = .875, R = 1.42, g = new Group(), M = (o) => new MeshStandardMaterial(o), alu = M({ color: 0xb4b7bd, metalness: 1, roughness: .33 }), oscuro = M({ color: 0x0a0b0e, metalness: .2, roughness: .4 });
  const pon = (geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const bloque = (w, h, r, d, b, mat, x, y, z) => pon(new ExtrudeGeometry(rect(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 8, curveSegments: 40 }).translate(0, 0, b), mat, x, y, z);
  bloque(W, H, R, D, .13, alu, 0, 0, -D / 2);
  pon(new ShapeGeometry(rect(W - .16, H - .16, R - .08), 40), M({ color: 0x030304, roughness: .12, metalness: 0 }), 0, 0, D / 2 + .004);
  const pw = W - .44, ph = H - .44, pg = new ShapeGeometry(rect(pw, ph, R - .22), 40), p = pg.attributes.position, uv = pg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / pw + .5, p.getY(i) / ph + .5);
  const pm = new MeshBasicMaterial(); pm.name = 'pantalla'; pon(pg, pm, 0, 0, D / 2 + .012);
  for (const [s, y, l] of [[-1, 4.55, .7], [-1, 3.05, 1.25], [-1, 1.35, 1.25], [1, 2.5, 2.05], [1, -3.3, 1.3]]) pon(new RoundedBoxGeometry(.12, l, .3, 4, .055), alu, s * (W / 2 + .015), y, 0);   // botones
  for (const y of [5.7, -5.7]) for (const s of [-1, 1]) pon(new RoundedBoxGeometry(.012, .1, D * .84, 2, .005), M({ color: 0x85888f, metalness: .4, roughness: .5 }), s * (W / 2 + .002), y, 0);
  pon(new RoundedBoxGeometry(.85, .03, .3, 3, .012), oscuro, 0, -H / 2, 0);
  const t = new Group(); t.rotation.y = Math.PI; t.position.z = -D / 2; const en = (geo, mat, x, y, z) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); t.add(m); return m; };
  en(new ShapeGeometry(rect(6.1, 8.9, .9), 32), M({ color: 0xc3c6cb, metalness: .25, roughness: .5 }), 0, -1.95, .004);
  const me = bloque(6.55, 3.75, 1.15, .24, .09, alu, 0, 0, 0); g.remove(me); me.position.set(0, 5.18, -.04); t.add(me);
  const cristal = new MeshPhysicalMaterial({ color: 0x05070d, roughness: .06, metalness: .1, clearcoat: 1, clearcoatRoughness: .03 }), aro = M({ color: 0xd0d2d7, metalness: 1, roughness: .2 });
  for (const [x, y] of [[-2.28, 6.08], [-2.28, 4.28], [-.66, 5.18]]) { const c = (rr, h, z, mat) => { const m = en(new CylinderGeometry(rr, rr, h, 56), mat, x, y, z); m.rotation.x = Math.PI / 2; }; c(.8, .22, .28, aro); c(.72, .24, .285, oscuro); c(.56, .25, .285, cristal); c(.24, .255, .285, M({ color: 0x141d3f, roughness: .15, metalness: .4 })); }
  const pt = (rr, x, y, mat) => { const m = en(new CylinderGeometry(rr, rr, .03, 36), mat, x, y, .21); m.rotation.x = Math.PI / 2; }; pt(.27, 2.35, 6.1, M({ color: 0xf3ead6, roughness: .35 })); pt(.27, 2.35, 4.3, cristal); pt(.06, 2.35, 5.2, oscuro);
  en(new PlaneGeometry(2.1, 2.1), new MeshStandardMaterial({ map: logo, transparent: true, metalness: .5, roughness: .35 }), 0, -1.5, .012); g.add(t); return g;
}
const DE = { ios: 'iphone', and: 'galaxy', win: 'nitro', mac: 'macbook' };

export async function creaEscena({ canvas, caja, carga, pantallas, flojo, denso, calma, falla }) {
  await MeshoptDecoder.ready;
  const R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' });
  R.outputColorSpace = SRGBColorSpace; R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const aniso = Math.min(16, R.capabilities.getMaxAnisotropy()), esc = new Scene(); esc.background = new Color(0x0b0c10);
  const cam = new PerspectiveCamera(26, 1, 1, 600), mando = new OrbitControls(cam, canvas);
  Object.assign(mando, { enableDamping: !calma, dampingFactor: .08, enablePan: false, rotateSpeed: .55, zoomSpeed: .6, minPolarAngle: .75, maxPolarAngle: 1.56, minAzimuthAngle: -1.05, maxAzimuthAngle: 1.05 });
  let toca = true;                                   // hay que volver a dibujar
  mando.addEventListener('change', () => { toca = true; });

  /* ---------- Fondo desenfocado, como si la cámara enfocara al aparato ---------- */
  const FW = 256, FH = 144, lienzo = document.createElement('canvas'); lienzo.width = FW; lienzo.height = FH; const lg = lienzo.getContext('2d', { willReadFrequently: true }); lg.fillStyle = '#12131a'; lg.fillRect(0, 0, FW, FH);
  const texF = new CanvasTexture(lienzo); texF.minFilter = LinearFilter; texF.generateMipmaps = false;
  const disco = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 14) disco.push([x, y]);
  function desenfoca(img) {                          // desenfoque de objetivo: un disco en el que las luces pesan más; se calcula una sola vez por fondo
    lg.imageSmoothingQuality = 'high'; lg.drawImage(img, 0, 0, FW, FH); const o = lg.getImageData(0, 0, FW, FH), a = o.data, s = new Uint8ClampedArray(a.length);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { let r = 0, g = 0, b = 0, n = 0; for (const [dx, dy] of disco) { const q = (Math.min(FH - 1, Math.max(0, y + dy)) * FW + Math.min(FW - 1, Math.max(0, x + dx))) * 4, l = 40 + (a[q] + a[q + 1] + a[q + 2]) * .9; r += a[q] * l; g += a[q + 1] * l; b += a[q + 2] * l; n += l; } const p = (y * FW + x) * 4; s[p] = r / n; s[p + 1] = g / n; s[p + 2] = b / n; s[p + 3] = 255; }
    lg.putImageData(new ImageData(s, FW, FH), 0, 0); texF.needsUpdate = true;
  }
  const matF = new ShaderMaterial({
    uniforms: { t: { value: texF }, m: { value: new Vector2(FW, FH) } }, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 m;
      vec3 suave(vec2 p){vec2 q=p*m+.5,i=floor(q),f=fract(q);f=f*f*f*(f*(f*6.-15.)+10.);return texture2D(t,(i+f-.5)/m).rgb;}
      void main(){vec2 e=.7/m;vec3 c=(suave(u)*2.+suave(u+e)+suave(u-e)+suave(u+vec2(e.x,-e.y))+suave(u+vec2(-e.x,e.y)))/6.;
      float v=smoothstep(.95,.2,distance(u,vec2(.5,.52)));float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)/255.;gl_FragColor=vec4(c*(.26+.6*v)+g,1.);}` });
  const pared = new Mesh(new PlaneGeometry(320, 180), matF); pared.position.set(0, 58, -150); pared.renderOrder = -5; esc.add(pared);
  const imagenes = {}, trae = (k) => imagenes[k] || (imagenes[k] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `fondos/${k}.webp`; }));

  /* ---------- Luz: un foco principal suave y dos contraluces del color del fondo ---------- */
  const foco = new SpotLight(0xfff4e8, 3.1, 0, .5, .9, 0); foco.position.set(-34, 74, 58); foco.target.position.set(0, 4, 0); foco.castShadow = true;
  foco.shadow.mapSize.set(flojo ? 1024 : 2048, flojo ? 1024 : 2048); foco.shadow.radius = 7; foco.shadow.bias = -.0005; foco.shadow.normalBias = .06; foco.shadow.camera.near = 30; foco.shadow.camera.far = 190;
  const izq = new DirectionalLight(0xffffff, 1.5), der = new DirectionalLight(0xffffff, 1.3); izq.position.set(-60, 26, -40); der.position.set(60, 26, -40); esc.add(foco, foco.target, izq, der);
  const pm = new PMREMGenerator(R), entornos = {};
  function entorno(k, img, a, b) {                   // reflejos: cajas de luz de estudio más los colores del fondo elegido
    if (entornos[k]) return entornos[k];
    const s = new Scene(); s.background = new Color(0x14161c); const plano = (w, h, p, c, f, map) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(f), side: DoubleSide, map: map || null })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); return m; };
    plano(30, 9, [0, 17, 5], 0xfff6ec, 5.5); plano(5, 20, [-17, 5, 7], 0xffffff, 3.2); plano(4, 18, [18, 4, 4], 0xffffff, 2); plano(6, 16, [-16, 3, -9], a, 4); plano(6, 16, [16, 3, -9], b, 4); plano(70, 34, [0, 4, 25], 0x767c8c, .62); plano(26, 9, [4, 11, 22], 0xf4f6ff, 1.2); plano(40, 40, [0, -11, 0], 0x1c1714, 1);
    let tx = null; if (img) { tx = new CanvasTexture(img); tx.colorSpace = SRGBColorSpace; plano(38, 21, [0, 6, -20], 0xffffff, 1.6, tx); }
    const r = pm.fromScene(s, .02).texture; tx?.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return (entornos[k] = r);
  }

  /* ---------- La mesa y lo que hay encima ---------- */
  const veta = (() => {                               // madera oscura dibujada: vetas largas y finas
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#3a312b'; g.fillRect(0, 0, 1024, 512); let z = 7; const az = () => (z = (z * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 520; i++) { const y = az() * 512, o = az(); g.strokeStyle = o > .5 ? `rgba(18,14,12,${.04 + az() * .13})` : `rgba(128,110,96,${.02 + az() * .07})`; g.lineWidth = .5 + az() * 2.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * .006 + i) * (2 + o * 5)); g.stroke(); }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = aniso; return t;
  })();
  const mesa = new Mesh(new PlaneGeometry(220, 92), new MeshStandardMaterial({ map: veta, color: 0xa39a93, roughness: .44, metalness: 0, envMapIntensity: .8 })); mesa.rotation.x = -Math.PI / 2; mesa.position.set(0, 0, 8); mesa.receiveShadow = true; veta.repeat.set(1.5, 1); esc.add(mesa);
  const canto = new Mesh(new PlaneGeometry(220, .16), new MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); canto.position.set(0, .08, -38); esc.add(canto);   // tira de luz fija al borde de la mesa
  const halo = new Mesh(new PlaneGeometry(220, 26), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: .3, map: (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.35, 'rgba(255,255,255,.28)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 4, 64); return new CanvasTexture(c); })() })); halo.rotation.x = -Math.PI / 2; halo.position.set(0, .03, -25); esc.add(halo);
  const negro = new MeshStandardMaterial({ color: 0x24262d, roughness: .58, metalness: .15 }), metal = new MeshStandardMaterial({ color: 0x8e9198, roughness: .34, metalness: 1 }), goma = new MeshStandardMaterial({ color: 0x0b0b0d, roughness: .85 }), cono = new MeshStandardMaterial({ color: 0x1d1e24, roughness: .55, metalness: .2, side: DoubleSide });
  const sombra = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  function altavoz(x, z, ry) {
    const g = new Group(), c = new Mesh(new RoundedBoxGeometry(15, 24, 17, 4, 1), negro); c.position.y = 12.6; g.add(c); const aro = (y, r) => { const f = new Mesh(new CylinderGeometry(r * .95, r * .34, 1.5, 48, 1, true), cono); f.rotation.x = Math.PI / 2; f.position.set(0, y, 7.9); const a = new Mesh(new RingGeometry(r * .93, r * 1.09, 56), metal); a.position.set(0, y, 8.66); const h = new Mesh(new CircleGeometry(r * .36, 32), goma); h.position.set(0, y, 7.4); g.add(f, a, h); };
    aro(9, 5); aro(18.6, 2.5); g.position.set(x, 0, z); g.rotation.y = ry; return sombra(g);
  }
  const altavoces = [altavoz(-37, -12, .3), altavoz(37, -12, -.3)]; esc.add(...altavoces);
  const marca = new TextureLoader().load('logo.webp', () => { toca = true; }); marca.colorSpace = SRGBColorSpace; marca.anisotropy = aniso;
  const taza = new Group(); { const p = new Mesh(new CylinderGeometry(4, 3.7, 9, 48, 1, true), new MeshPhysicalMaterial({ color: 0x24262e, roughness: .4, clearcoat: .5, clearcoatRoughness: .2, side: DoubleSide })); p.position.y = 4.6; const f = new Mesh(new CircleGeometry(3.9, 40), new MeshStandardMaterial({ color: 0x1c0e08, roughness: .2 })); f.rotation.x = -Math.PI / 2; f.position.y = 7.9; const b = new Mesh(new CircleGeometry(3.7, 40), negro); b.rotation.x = -Math.PI / 2; b.position.y = .1; const asa = new Shape(); asa.absarc(0, 0, 2.7, 0, 7); asa.holes.push(new Path().absarc(0, 0, 1.9, 0, 7)); const a = new Mesh(new ExtrudeGeometry(asa, { depth: .9, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, curveSegments: 28 }), p.material); a.position.set(4.7, 4.7, -.45);
    const l = new Mesh(new PlaneGeometry(4.6, 4.6), new MeshStandardMaterial({ transparent: true, roughness: .4, map: marca })); l.position.set(0, 4.7, 4.06); taza.add(p, f, b, a, l); sombra(taza); l.castShadow = false; } esc.add(taza);

  /* ---------- Aparatos ---------- */
  const giro = new Group(); esc.add(giro);
  const soporte = new Group(); { const alu = new MeshStandardMaterial({ color: 0x4a4c52, roughness: .42, metalness: 1 }); const b = new Mesh(new RoundedBoxGeometry(7, .45, 8, 4, .2), alu); b.position.set(0, .23, -1.9); const l = new Mesh(new RoundedBoxGeometry(4.4, .55, .4, 4, .18), alu); l.position.set(0, 1.12, 1.28); const e = new Mesh(new RoundedBoxGeometry(2.6, 5, .5, 4, .22), alu); e.position.set(0, 2.9, -1.62); e.rotation.x = -.21; const t = new Mesh(new RoundedBoxGeometry(4.4, .4, 1.6, 3, .16), alu); t.position.set(0, .82, .6); soporte.add(b, l, e, t); sombra(soporte); }
  const GL = new GLTFLoader(); GL.setMeshoptDecoder(MeshoptDecoder); const listos = {};
  const medida = (o) => { o.updateWorldMatrix(true, true); return new Box3().setFromObject(o); };
  function texturaDe(P) { if (P.tex) return P.tex; const t = P.tex = new CanvasTexture(P.cv); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; t.minFilter = LinearFilter; t.generateMipmaps = false; return t; }
  function ponPantalla(m, P, a) {                    // el lienzo se ajusta al mapa UV de la malla de cada modelo
    const uv = m.geometry.attributes.uv; let u0 = 9, v0 = 9, u1 = -9, v1 = -9; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const f = (u, v) => { let x = (u - u0) / (u1 - u0 || 1), y = (v - v0) / (v1 - v0 || 1); if (a.cambia) [x, y] = [y, x]; return [a.fu ? 1 - x : x, a.fv ? 1 - y : y]; }, c = f(0, 0), p = f(1, 0), q = f(0, 1), t = texturaDe(P);
    t.matrixAutoUpdate = false; t.matrix.set(p[0] - c[0], q[0] - c[0], c[0], p[1] - c[1], q[1] - c[1], c[1], 0, 0, 1);
    m.material = new MeshBasicMaterial({ map: t, toneMapped: false }); m.castShadow = false; m.userData.uv = f; m.userData.lugar = (h) => { const [x, y] = f(h.x, h.y); return [x * P.W, (1 - y) * P.H]; };
  }
  function marcoDe(m) {                              // esquina superior izquierda de la pantalla y sus dos lados, en el espacio de la escena
    const a = m.geometry.attributes, f = m.userData.uv, L = []; for (let i = 0; i < a.uv.count; i++) { const [x, y] = f(a.uv.getX(i), a.uv.getY(i)); L.push([x, 1 - y, new Vector3().fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld)]); }
    // pantallas rectangulares: bastan las esquinas (el modelo del Mac trae la webcam en la misma malla y falsearía el ajuste)
    const pico = (x, y) => L.find((q) => Math.hypot(q[0] - x, q[1] - y) < .01), A = pico(0, 0), B = pico(1, 0), C = pico(0, 1); if (A && B && C) return { x: B[2].clone().sub(A[2]), y: C[2].clone().sub(A[2]), o: A[2].clone() };
    // ajuste por mínimos cuadrados: posición = o + x·lado + y·alto, con todos los vértices
    let n = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0; const p = new Vector3(), px = new Vector3(), py = new Vector3(); for (const [x, y, v] of L) { n++; sx += x; sy += y; xx += x * x; yy += y * y; xy += x * y; p.add(v); px.addScaledVector(v, x); py.addScaledVector(v, y); }
    const mx = sx / n, my = sy / n, a11 = xx - n * mx * mx, a22 = yy - n * my * my, a12 = xy - n * mx * my, det = a11 * a22 - a12 * a12 || 1; px.addScaledVector(p, -mx); py.addScaledVector(p, -my);
    const x = px.clone().multiplyScalar(a22 / det).addScaledVector(py, -a12 / det), y = py.clone().multiplyScalar(a11 / det).addScaledVector(px, -a12 / det); return { x, y, o: p.multiplyScalar(1 / n).addScaledVector(x, -mx).addScaledVector(y, -my) };
  }
  function trae3D(k) {
    return listos[k] || (listos[k] = (MODELOS[DE[k]].propio ? Promise.resolve({ scene: telefono(marca) }) : GL.loadAsync(`m/${DE[k]}.glb`)).then((gl) => {
      const D = MODELOS[DE[k]], o = gl.scene, P = pantallas[k]; let malla = null;
      o.traverse((m) => { if (m.isLight) m.visible = false; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; const M = m.material, a = D.mat[M.name]; if (M.name === D.malla && !malla) malla = m; if (a) { M.color.setHex(a.c); M.metalness = a.m; M.roughness = a.r; M.metalnessMap = M.roughnessMap = null; if (M.name === 'Rim_Buttons') M.normalMap = null; M.needsUpdate = true; } if (M.map) M.map.anisotropy = aniso; });
      if (!malla) throw new Error('El modelo no tiene pantalla');
      const g = new Group(); g.add(o); const b = medida(g).getSize(new Vector3()); o.scale.multiplyScalar(D.alto ? D.alto / b.y : D.ancho / b.x); const c = medida(g), n = c.getCenter(new Vector3());
      const r = new Group(); r.add(g); if (D.alto) { o.position.sub(n); g.position.set(0, D.alto / 2, 0); r.rotation.x = -.21; r.position.set(0, 1.2, .65); } else o.position.set(o.position.x - n.x, o.position.y - c.min.y, o.position.z - n.z);
      const raiz = new Group(); raiz.add(r); if (D.alto) raiz.add(soporte.clone()); ponPantalla(malla, P, D.uv); raiz.updateWorldMatrix(true, true);
      const q = new Box3().setFromObject(malla); return { raiz, malla, P, movil: !!D.alto, centro: q.getCenter(new Vector3()), tam: q.getSize(new Vector3()), marco: marcoDe(malla) };
    }).catch((e) => { delete listos[k]; throw e; }));
  }

  /* ---------- Cámara: encuadra la pantalla en el hueco que haya ---------- */
  let act = null, ficha = null, turno = 0, girado = 0, destino = 0, W = 1, H = 1; const meta = { p: new Vector3(), t: new Vector3(), on: false };
  const esquina = new Vector3();
  function mundo(x, y) { const m = act.marco; return esquina.copy(m.o).addScaledVector(m.x, x / act.P.W).addScaledVector(m.y, y / act.P.H).clone(); }
  function encuadra(ya) {
    if (!act) return; const mv = act.movil, bajo = matchMedia('(max-width:820px)').matches, t = Math.tan(cam.fov * Math.PI / 360), cl = act.P.clave, k = (bajo || (!mv && W < 800)) && cl; let d, el;
    if (k) {                                          // de cerca: la ventana o el aviso ocupa el ancho
      const [x, y, w, h] = k, c = mundo(x + w / 2, y + h / 2), an = act.marco.x.length() * w / act.P.W * (mv ? 1.16 : 1.1), al = act.marco.y.length() * h / act.P.H * 1.26;
      d = Math.max(an / (2 * t * cam.aspect), al / (2 * t)); meta.t.copy(c); meta.t.y -= d * t * .055; el = mv ? .2 : .12;
    } else if (cl && !mv) {                            // ordenador con un paso en marcha: la pantalla entera, bien grande
      d = Math.max(act.tam.x * 1.09 / (2 * t * cam.aspect), act.tam.y * 1.2 / (2 * t)); meta.t.set(0, act.centro.y - act.tam.y * .07, act.centro.z); el = .13;
    } else { const alto = mv ? 17 : act.tam.y + 16, ancho = mv ? 11 : act.tam.x + 11; d = Math.max(alto / (2 * t * .9), ancho / (2 * t * cam.aspect * .95)); meta.t.set(0, mv ? 8.9 : act.centro.y - 4.2, mv ? 0 : act.centro.z * .4); el = mv ? .1 : .2; }
    meta.p.set(meta.t.x, meta.t.y + Math.sin(el) * d, meta.t.z + Math.cos(el) * d); mando.minDistance = Math.min(d * .5, 12); mando.maxDistance = Math.max(d * 1.6, 60); meta.on = true;
    if (ya || calma) { cam.position.copy(meta.p); mando.target.copy(meta.t); meta.on = false; mando.update(); } toca = true;
  }
  mando.addEventListener('start', () => { meta.on = false; });
  function talla() { const r = caja.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); R.setPixelRatio(flojo ? Math.min(denso, 1.5) : denso); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); encuadra(true); }
  new ResizeObserver(talla).observe(caja);

  async function viste(f) {                          // cambia el fondo, los colores y los reflejos
    ficha = f; const img = await trae(f.fondo); if (ficha !== f) return; if (img) desenfoca(img);
    const px = (x) => { const q = lg.getImageData(x, 14, 60, 112).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < q.length; i += 40) { const l = Math.max(q[i], q[i + 1], q[i + 2]); r += q[i] * l; g += q[i + 1] * l; b += q[i + 2] * l; n += l; } const c = new Color(); c.setRGB(r / n / 255 || 0, g / n / 255 || 0, b / n / 255 || 0, SRGBColorSpace); const m = Math.max(c.r, c.g, c.b, .001); return c.multiplyScalar(1 / m); };
    const a = px(14), b = px(182); izq.color.copy(a); der.color.copy(b); canto.material.color.set(f.color); halo.material.color.set(f.color); esc.environment = entorno(f.fondo, img, a, b); toca = true;
  }
  async function muestra(k, f) {
    const mio = ++turno; if (ficha !== f) viste(f); const tarda = setTimeout(() => { if (mio === turno) carga.classList.remove('no'); }, 120);
    try {
      const n = await trae3D(k); if (mio !== turno) return; const cambia = act !== n;
      if (cambia) { if (act) giro.remove(act.raiz); act = n; giro.add(n.raiz); destino = girado = 0; giro.rotation.y = 0; altavoces[0].visible = n.movil; altavoces[1].visible = false; altavoces[0].position.set(-22, 0, -36); taza.position.set(n.movil ? 13 : 31, 0, n.movil ? -24 : -13); taza.rotation.y = -.5; R.shadowMap.needsUpdate = true; }
      n.P.dibuja(); n.P.tex.needsUpdate = true; encuadra(cambia); toca = true;
      if (k === 'ios') setTimeout(() => trae3D('win').catch(() => 0), 1500);   // los pasos de Sideloadly se hacen en el ordenador
    } catch (e) { console.warn('No se pudo cargar el modelo:', e.message); if (mio === turno) falla(); }
    finally { clearTimeout(tarda); if (mio === turno) carga.classList.add('no'); }
  }

  /* ---------- Tocar la pantalla ---------- */
  const rayo = new Raycaster(), pt = new Vector2(); let abajo = null;
  const punto = (e) => { if (!act) return null; const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); rayo.setFromCamera(pt, cam); const h = rayo.intersectObject(giro, true).find((x) => x.object.material?.opacity !== 0 && !x.object.material?.transparent); return h && h.object === act.malla && Math.abs(giro.rotation.y) < 1.2 ? act.malla.userData.lugar(h.uv) : null; };
  canvas.addEventListener('pointerdown', (e) => { abajo = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => { if (abajo && Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 9) { const p = punto(e); if (p) act.P.toca(...p); } abajo = null; });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') return; const p = punto(e); canvas.style.cursor = p && act.P.sobre(...p) ? 'pointer' : 'grab'; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); vivo = false; falla(); });

  /* ---------- Bucle: si nada cambia, no gasta ---------- */
  let vivo = true, t0 = performance.now(), ultima = 0;
  function cuadro(t) {
    if (!vivo) return; requestAnimationFrame(cuadro); if (document.hidden) return; const dt = Math.min(.1, (t - t0) / 1000); t0 = t;
    if (meta.on) { const k = 1 - Math.exp(-dt * 6); cam.position.lerp(meta.p, k); mando.target.lerp(meta.t, k); toca = true; if (cam.position.distanceTo(meta.p) < .03) meta.on = false; }
    if (Math.abs(destino - girado) > .001) { girado += (destino - girado) * (calma ? 1 : 1 - Math.exp(-dt * 6)); giro.rotation.y = girado; toca = true; R.shadowMap.needsUpdate = true; }
    if (act) { act.P.avanza(dt); if (act.P.sucia || (act.P.viva() && t - ultima > (flojo ? 90 : 48))) { ultima = t; act.P.dibuja(); act.P.tex.needsUpdate = true; toca = true; } }
    mando.update(); if (toca) { toca = false; R.render(esc, cam); }
  }
  talla(); R.shadowMap.needsUpdate = true; requestAnimationFrame(cuadro);
  return {
    muestra, ambiente: () => { toca = true; }, centra: () => { destino = 0; encuadra(false); },
    gira: () => { destino = destino ? 0 : Math.PI; return !!destino; },
    foto: (ok) => { R.render(esc, cam); canvas.toBlob((b) => b && ok(b), 'image/png'); },
  };
}
