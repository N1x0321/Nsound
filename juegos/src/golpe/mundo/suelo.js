// Suelo de la ciudad: calles, jardines, interiores, charcos y reflejos.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { fit } from '../motor/equipo.js';
import { W, H, ROADS, X0, X1, Z0, Z1 } from '../datos/ciudad.js';
import { CITY_GLSL, paintCity, paintPlan } from './ciudad/suelo.js';
import { canvasOf, noiseSeed, hex, tex } from './texturas.js';
import { byId, CLASSIC, rectOf } from '../datos/edificios.js';

function floorMaps(px) {
  const c = canvasOf(W * px, H * px), g = c.getContext('2d'), r = canvasOf(W * 4, H * 4), q = r.getContext('2d'), rnd = noiseSeed;
  const rect = (col, x, z, w, d, wet) => { g.fillStyle = col; g.fillRect(x * px, z * px, w * px, d * px); if (wet !== undefined) { q.fillStyle = `rgb(${wet * 255},0,0)`; q.fillRect(x * 4, z * 4, w * 4, d * 4); } };
  const grid = (x, z, w, d, step, col, lw = 0.04) => { g.fillStyle = col; for (let a = x; a <= x + w + 0.01; a += step) g.fillRect(a * px, z * px, lw * px, d * px); for (let b = z; b <= z + d + 0.01; b += step) g.fillRect(x * px, b * px, w * px, lw * px); };
  rect('#4b4854', 0, 0, W, H, 0.45); grid(0, 0, W, H, 2.5, 'rgba(18,16,26,.55)', 0.06);
  for (let i = 0; i < 500; i++) rect(`rgba(${rnd() > 0.5 ? '0,0,0' : '255,240,255'},${rnd() * 0.06})`, rnd() * W, rnd() * H, 1 + rnd() * 5, 1 + rnd() * 4);
  const road = (x, z, w, d) => rect('#24232d', x, z, w, d, 0.8);
  for (const z of ROADS.h) road(0, z, W, 10); for (const x of ROADS.v) road(x, 0, 10, H);
  const cross = (v, list) => list.some((a) => v > a - 3.4 && v < a + 13.4);
  for (const z of ROADS.h) { for (let x = 0; x < W; x += 0.5) if (!cross(x, ROADS.v)) { rect('#d9a521', x, z - 0.28, 0.5, 0.22); rect('#d9a521', x, z + 10.06, 0.5, 0.22); } for (let x = 1; x < W; x += 5) if (!cross(x, ROADS.v)) rect('#e6e2ea', x, z + 4.92, 2.6, 0.16); }
  for (const x of ROADS.v) { for (let z = 0; z < H; z += 0.5) if (!cross(z, ROADS.h)) { rect('#d9a521', x - 0.28, z, 0.22, 0.5); rect('#d9a521', x + 10.06, z, 0.22, 0.5); } for (let z = 1; z < H; z += 5) if (!cross(z, ROADS.h)) rect('#e6e2ea', x + 4.92, z, 0.16, 2.6); }
  for (const x of ROADS.v) for (const z of ROADS.h) for (let i = 0; i < 9; i++) { rect('#d8d5de', x - 2.9, z + 0.5 + i * 1.06, 2.4, 0.56); rect('#d8d5de', x + 10.5, z + 0.5 + i * 1.06, 2.4, 0.56); rect('#d8d5de', x + 0.5 + i * 1.06, z - 2.9, 0.56, 2.4); rect('#d8d5de', x + 0.5 + i * 1.06, z + 10.5, 0.56, 2.4); }
  // asfalto usado: parches, grietas, aceite, rodadas, alcantarillas, rejillas, flechas y losas guía
  const disc = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x * px, z * px, r * px, 0, 7); g.fill(); }, onRoad = () => (rnd() > 0.45 ? [rnd() * W, ROADS.h[(rnd() * 2) | 0] + 0.6 + rnd() * 8.8, 1] : [ROADS.v[(rnd() * 2) | 0] + 0.6 + rnd() * 8.8, rnd() * H, 0]);
  for (let i = 0; i < 46; i++) { const [x, z, h] = onRoad(), l = 1.4 + rnd() * 3.5, s = 0.8 + rnd(); g.fillStyle = `rgba(${rnd() > 0.5 ? '12,11,18' : '62,60,72'},.5)`; g.fillRect(x * px, z * px, (h ? l : s) * px, (h ? s : l) * px); g.strokeStyle = 'rgba(8,7,12,.8)'; g.lineWidth = 0.05 * px; g.strokeRect(x * px, z * px, (h ? l : s) * px, (h ? s : l) * px); }
  g.strokeStyle = 'rgba(7,6,11,.75)'; g.lineWidth = 0.045 * px; for (let i = 0; i < 110; i++) { let [x, z] = onRoad(), a = rnd() * 6.3; g.beginPath(); g.moveTo(x * px, z * px); for (let j = 0; j < 9; j++) { a += rnd() - 0.5; x += Math.cos(a) * 0.35; z += Math.sin(a) * 0.35; g.lineTo(x * px, z * px); } g.stroke(); }
  for (let i = 0; i < 80; i++) { const [x, z] = onRoad(), r = 0.2 + rnd() * 0.7, l = g.createRadialGradient(x * px, z * px, 0, x * px, z * px, r * px); l.addColorStop(0, 'rgba(5,4,9,.55)'); l.addColorStop(1, 'rgba(5,4,9,0)'); g.fillStyle = l; g.fillRect((x - r) * px, (z - r) * px, 2 * r * px, 2 * r * px); }
  for (const r of ROADS.h) for (const o of [2.3, 3.9, 6.1, 7.7]) rect('rgba(8,7,13,.28)', 0, r + o, W, 0.34); for (const r of ROADS.v) for (const o of [2.3, 3.9, 6.1, 7.7]) rect('rgba(8,7,13,.28)', r + o, 0, 0.34, H);
  for (const [x, z] of [[36, 45.6], [96, 45.2], [20, 43.4], [150, 46.8], [184, 43], [166, 101.4], [112, 101], [40, 99.4], [86, 103], [133.6, 84], [131, 70], [61.6, 78], [59, 26], [133, 18], [61, 134]]) { disc(x, z, 0.42, '#0c0b11'); disc(x, z, 0.37, '#4a4852'); g.strokeStyle = '#1b1a22'; g.lineWidth = 0.035 * px; for (const q of [0.28, 0.18]) { g.beginPath(); g.arc(x * px, z * px, q * px, 0, 7); g.stroke(); } for (let i = -3; i < 4; i++) { rect('rgba(20,19,26,.8)', x + i * 0.09 - 0.012, z - 0.28, 0.024, 0.56); } }
  for (const r of ROADS.h) for (let x = 9; x < W; x += 23) if (!cross(x, ROADS.v)) for (const e of [r + 0.08, r + 9.5]) { rect('#08070c', x, e, 1, 0.42); for (let i = 0; i < 8; i++) rect('#5c5a66', x + 0.04 + i * 0.125, e + 0.03, 0.06, 0.36); }
  const arrow = (x, z, a) => { g.save(); g.translate(x * px, z * px); g.rotate(a); g.fillStyle = 'rgba(224,220,232,.8)'; g.fillRect(-0.09 * px, -0.5 * px, 0.18 * px, 2 * px); g.beginPath(); g.moveTo(0, -1.5 * px); g.lineTo(0.42 * px, -0.45 * px); g.lineTo(-0.42 * px, -0.45 * px); g.fill(); g.restore(); };
  for (const x of ROADS.v) for (const z of ROADS.h) { arrow(x - 8, z + 7.4, Math.PI / 2); arrow(x + 18, z + 2.6, -Math.PI / 2); arrow(x + 2.6, z - 8, Math.PI); arrow(x + 7.4, z + 18, 0); rect('#e6e2ea', x - 3.7, z + 5.2, 0.35, 4.6); rect('#e6e2ea', x + 13.3, z + 0.2, 0.35, 4.6); rect('#e6e2ea', x + 0.2, z - 3.7, 4.6, 0.35); rect('#e6e2ea', x + 5.2, z + 13.3, 4.6, 0.35); for (const e of [-1.5, 10.9]) { rect('#b98d1e', x - 2.9, z + e, 2.4, 0.6, 0.45); rect('#b98d1e', x + 10.5, z + e, 2.4, 0.6, 0.45); } }
  for (const r of ROADS.h) for (const e of [r - 1.75, r + 11.35]) for (let x = 0; x < W; x += 0.3) if (!cross(x, ROADS.v)) rect('rgba(186,150,54,.55)', x, e, 0.24, 0.4);
  for (let i = 0; i < 2600; i++) { const [x, z] = onRoad(); rect(`rgba(${rnd() > 0.5 ? '0,0,0' : '170,165,190'},${0.1 + rnd() * 0.25})`, x, z, 0.06 + rnd() * 0.12, 0.05 + rnd() * 0.1); }
  for (let i = 0; i < 420; i++) { const s = rnd() > 0.5 ? ROADS.h[(rnd() * 2) | 0] + (rnd() > 0.5 ? -3.3 : 10.3) + rnd() * 3 : null; if (s) disc(rnd() * W, s, 0.03 + rnd() * 0.05, ['#6b7a3a', '#8a6a2a', '#1a1a20', '#a8a4b0'][(rnd() * 4) | 0]); }
  // jardín y entrada de la mansión
  rect('#1d3b22', 69, 1, 56, 35.7, 0); for (let i = 0; i < 5000; i++) rect(rnd() > 0.5 ? 'rgba(70,130,60,.35)' : 'rgba(8,26,14,.35)', 69 + rnd() * 56, 1 + rnd() * 35.7, 0.12, 0.3);
  rect('#3a3843', 87.5, 15, 19, 22, 0.75); g.lineWidth = 0.14 * px; g.strokeStyle = '#d8d4c8'; for (const rad of [3.4, 6.6]) { g.beginPath(); g.ellipse(97.5 * px, 27 * px, rad * px, rad * 0.8 * px, 0, 0, 7); g.stroke(); } g.fillStyle = '#1d3b22'; g.beginPath(); g.ellipse(97.5 * px, 27 * px, 3.3 * px, 2.6 * px, 0, 0, 7); g.fill();
  rect('#7d766c', 106.8, 24, 18, 9, 0.5); rect('#1aa7c9', 109, 26.4, 13, 5, 1); rect('#5fe3f5', 109, 26.4, 13, 0.2); rect('#5fe3f5', 109, 31.2, 13, 0.2); rect('#8e1f2c', 82.9, 16, 2.9, 20, 0.05);
  // parque
  rect('#1d3b22', 1, 110, 52, 39, 0); for (let i = 0; i < 4500; i++) rect(rnd() > 0.5 ? 'rgba(70,130,60,.35)' : 'rgba(8,26,14,.35)', 1 + rnd() * 52, 110 + rnd() * 39, 0.12, 0.3);
  rect('#6b6472', 22, 110, 10, 39, 0.5); rect('#6b6472', 1, 123, 52, 10, 0.5); grid(22, 110, 10, 39, 1.25, 'rgba(20,16,30,.4)'); g.fillStyle = '#7a7282'; g.beginPath(); g.arc(27 * px, 128 * px, 9 * px, 0, 7); g.fill();
  // interiores
  const FL = { ladrillo: ['#6d625e', 1.25, 0.5], marmol: ['#2a2b38', 1.5, 0.95], madera: ['#7a4c32', 0.5, 0.4], concreto: ['#34343f', 2, 0.9], chapa: ['#4c4a50', 3, 0.3] };
  for (const b of CLASSIC) {
    const a = rectOf(b, -b.hw, b.hw, 0, b.d), [col, step, wet] = FL[b.wall], neon = hex(b.neon);
    rect(col, a.x, a.z, a.w, a.d, wet);
    if (b.wall === 'madera') for (let z = a.z; z < a.z + a.d; z += 0.3) rect(`rgba(${rnd() > 0.5 ? '0,0,0' : '255,210,160'},${0.04 + rnd() * 0.1})`, a.x, z, a.w, 0.28); else grid(a.x, a.z, a.w, a.d, step, 'rgba(10,8,18,.5)');
    if (b.open && b.id !== 'bodega' && !b.hatch && !b.bunker) { const t = rectOf(b, -1.5, 1.5, -5, b.part ? Math.min(b.part, 8.2) : 8); rect('#c79b4a', t.x, t.z, t.w, t.d, 0.05); const u = rectOf(b, -1.38, 1.38, -5, b.part ? Math.min(b.part, 8.2) : 8); rect('#9c1a26', u.x, u.z, u.w, u.d, 0.05); }
    const e = rectOf(b, -b.in + 0.3, b.in - 0.3, 0.7, (b.part || b.d) - 0.3); g.strokeStyle = neon; g.lineWidth = 0.09 * px; g.strokeRect(e.x * px, e.z * px, e.w * px, e.d * px);
  }
  const dance = rectOf(byId.after, -4.4, 4.8, 2.4, 9.4), cols = ['#ff2f6a', '#3f7bff', '#20d3c2', '#ffc83d', '#a04dff'];
  for (let x = 0; x < 8; x++) for (let z = 0; z < 6; z++) rect(cols[(x * 2 + z * 3) % 5], dance.x + (x * dance.w) / 8 + 0.05, dance.z + (z * dance.d) / 6 + 0.05, dance.w / 8 - 0.1, dance.d / 6 - 0.1, 0.9);
  const t = tex(c); t.generateMipmaps = true;
  const w = new THREE.Texture(r); w.needsUpdate = true;
  return { map: t, wet: w, mini: c };
}

export const LIGHTS = 6;
function groundShader(u) {
  return {
    name: 'suelo',
    uniforms: { ...u, color: { value: new THREE.Color(1, 1, 1) }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vP;void main(){vR=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tDiffuse,tMap,tWet;uniform vec3 uFog;uniform vec3 uLp[${LIGHTS}];uniform vec3 uLc[${LIGHTS}];uniform float uT,uRef,uBeam;uniform vec3 uCar;uniform vec2 uDir;varying vec4 vR;varying vec3 vP;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.28+n(p*4.3+3.)*.15+n(p*8.7)*.07;}
vec2 rip(vec2 p){vec2 s=vec2(0);for(int k=0;k<2;k++){vec2 q=p*(1.4+float(k)*.8)+float(k)*5.3,i=floor(q),f=fract(q)-.5;float a=fract(uT*.8+h(i+float(k)*17.));vec2 d=f-(vec2(h(i+3.1),h(i+9.7))-.5)*.5;float l=length(d);s+=d/(l+.01)*sin((l-a*.45)*55.)*smoothstep(.07,0.,abs(l-a*.45))*(1.-a);}return s;}
${CITY_GLSL}
void main(){vec3 c;float wet,agua=0.;float gr=n(vP.xz*vec2(21.,7.))*.6+n(vP.xz*31.)*.4;
if(vP.x>0.&&vP.x<${W}.&&vP.z>0.&&vP.z<${H}.){vec2 uv=vec2(vP.x/${W}.,1.-vP.z/${H}.);c=texture2D(tMap,uv).rgb;wet=texture2D(tWet,uv).r;}else ciudad(vP,c,wet,agua,gr);
float g=n(vP.xz*26.)*.5+n(vP.xz*9.)*.5;c*=.72+.56*g;
float calle=step(.7,wet)*step(wet,.85);float ch=smoothstep(.50,.60,fbm(vP.xz*.16))*max(calle,step(.4,wet)*step(wet,.47)*.8);c*=1.-.45*ch;
vec3 lz=vec3(.42,.38,.60);for(int i=0;i<${LIGHTS};i++){vec3 d=uLp[i]-vP;float q=dot(d,d);lz+=uLc[i]*(d.y/sqrt(q))/(1.+q*.09);}
if(uBeam>.01){vec3 q=vP-uCar;float a=dot(q.xz,uDir),l=dot(q.xz,vec2(uDir.y,-uDir.x)),d=max(a,0.);float w=.9+d*.42;float k=smoothstep(w,w*.35,abs(l-.0))*smoothstep(.4,3.,d)*smoothstep(34.,6.,d);k+=.35*smoothstep(1.1,.2,abs(abs(l)-.65-d*.1))*smoothstep(.2,1.5,d)*smoothstep(16.,2.,d);lz+=vec3(2.5,2.7,3.)*k*uBeam;}c*=lz;
vec2 ola=vec2(0.);if(agua>.01){vec2 q=vP.xz*.22;float s1=n(q+vec2(uT*.22,-uT*.35)),s2=n(q*2.3-vec2(uT*.4,uT*.2)),s3=n(q*6.1+uT*.7);ola=vec2(s1-.5+(s2-.5)*.6,s2-.5+(s3-.5)*.7)*agua;float cresta=abs(n(q*3.1+vec2(uT*.3,-uT*.2))-.5)*2.;c*=.86+.3*s2;c+=vec3(.022,.045,.06)*(smoothstep(.16,.02,cresta)+.35*smoothstep(.5,.9,s3))*agua;float orilla=smoothstep(.985,.6,agua)*step(.56,agua);c+=vec3(.35,.4,.42)*orilla*(.4+.6*smoothstep(.45,.6,s3))*(.6+.4*sin(uT*.9+vP.x*.08));}
if(uRef>0.){vec3 V=normalize(cameraPosition-vP);float fr=.25+.75*pow(1.-max(V.y,0.),3.);vec2 r=vR.xy/vR.w;r+=(n(vP.xz*6.)-.5)*.012*(1.-ch)+rip(vP.xz)*.0022*ch*calle+ola*.05;
vec3 e=texture2D(tDiffuse,r).rgb*.4;float b=mix(.011,.003,max(ch,step(.88,wet)));for(int i=1;i<4;i++){float k=float(i)*b;e+=texture2D(tDiffuse,r+vec2(0.,k)).rgb*.1+texture2D(tDiffuse,r-vec2(0.,k)).rgb*.1;}
c+=e*wet*fr*mix(.5,.9,ch)*uRef;}
float f=smoothstep(55.,190.,length(cameraPosition-vP));c=mix(c,uFog,f);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  };
}

export function buildGround(scene, low, pool) {
  const maps = floorMaps(fit.floor);
  const city = paintCity(fit.city);
  const uniforms = { tCity: { value: city.map }, tKind: { value: city.kind }, tMap: { value: maps.map }, tWet: { value: maps.wet }, uFog: { value: scene.fog.color }, uT: { value: 0 }, uRef: { value: low ? 0 : 1 }, uBeam: { value: 0 }, uCar: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector2(0, 1) }, uLp: { value: pool.map(() => new THREE.Vector3()) }, uLc: { value: pool.map(() => new THREE.Color(0)) } };
  const gg = new THREE.PlaneGeometry(2000, 1700), sh = groundShader(uniforms);
  const ground = low ? new THREE.Mesh(gg, new THREE.ShaderMaterial(sh)) : new Reflector(gg, { shader: sh, textureWidth: 960, textureHeight: 540, clipBias: 0.002, multisample: 0 });
  ground.rotation.x = -Math.PI / 2; ground.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2); scene.add(ground);
  const gu = ground.material.uniforms;
  if (!low) for (const k of ['tMap', 'tWet', 'tCity', 'tKind']) gu[k].value = uniforms[k].value;
  // el plano general lleva encima el casco antiguo en alta resolución
  const plan = paintPlan(city.canvas), pg = plan.getContext('2d'); pg.globalAlpha = 0.85; pg.drawImage(maps.mini, -X0 * fit.plan, -Z0 * fit.plan, W * fit.plan, H * fit.plan); pg.globalAlpha = 1;
  // en la tarjeta ya están: fuera los lienzos grandes
  for (const t of [maps.map, maps.wet, city.map, city.kind]) t.onUpdate = () => { const c = t.image; t.onUpdate = null; if (c?.getContext) setTimeout(() => { c.width = c.height = 1; }, 0); };
  return { ground, maps: { ...maps, plan }, gu };
}
