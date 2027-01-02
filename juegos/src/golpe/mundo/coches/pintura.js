// Materiales de los coches: laca que refleja la ciudad, gotas de lluvia, barro en los bajos y luces que encienden.
import * as THREE from 'three';

export const clock = { value: 0 };
const HEAD_V = '\nattribute vec4 aLook;attribute vec4 aRect;varying vec4 vLook;varying vec4 vRect;varying vec3 vOp;varying vec3 vOn;';
const HEAD_V0 = '\nvarying vec3 vOp;varying vec3 vOn;';
const DROPS = `
uniform float uT,uWet;uniform mat3 normalMatrix;varying vec3 vOp;varying vec3 vOn;
float g1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float g2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g1(i),g1(i+vec2(1,0)),f.x),mix(g1(i+vec2(0,1)),g1(i+1.),f.x),f.y);}
vec2 gota(vec2 p,float k){vec2 i=floor(p),f=fract(p)-.5;float r=g1(i+k),s=g1(i+k+19.3);vec2 d=f-(vec2(g1(i+3.1+k),g1(i+7.7+k))-.5)*.5;float R=mix(.10,.34,r*r);return d/R*smoothstep(R,R*.7,length(d))*step(.35,s);}
// desvío de la normal por las gotas: quietas arriba, resbalando por los lados
vec3 lluvia(vec3 p,vec3 n,float lejos){if(uWet<.01||lejos<.01)return vec3(0.);vec3 a=abs(n);vec3 o;
if(a.y>.55){vec2 d=gota(p.xz*46.,0.)*.8+gota(p.xz*21.+5.,3.);o=vec3(d.x,0.,d.y);}
else{bool lado=a.x>a.z;vec2 q=lado?p.zy:p.xy;float col=floor(q.x*26.),v=step(.72,g1(vec2(col,1.)))*(.25+g1(vec2(col,2.))*.5);vec2 d=gota(vec2(q.x*26.,q.y*15.+uT*v*9.),1.)+gota(q*44.,7.)*.7;o=lado?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.);}
return normalMatrix*o*uWet*lejos;}
`;
// una farola cercana no debe quemar la chapa
const SOFT = '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.4));reflectedLight.directDiffuse=min(reflectedLight.directDiffuse,vec3(.42));reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(.45));\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect=min(clearcoatSpecularDirect,vec3(.55));clearcoatSpecularIndirect=min(clearcoatSpecularIndirect,vec3(.5));\n#endif';
const POS = '#include <begin_vertex>\nvOp=position;vOn=normal;';

function hook(m, uniforms, edit, key) {
  m.userData.u = uniforms;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uT: clock }, uniforms); edit(s); };
  m.customProgramCacheKey = () => key;
  return m;
}
/** Laca: color base con brillo metálico fino, barniz espejo, gotas y suciedad abajo. */
export function paintMaterial({ color, metal = 0.35, rough = 0.34, tones = false }) {
  const m = new THREE.MeshPhysicalMaterial({ color, vertexColors: tones, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.25 });
  return hook(m, { uWet: { value: 1 } }, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD_V0).replace('#include <begin_vertex>', POS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DROPS)
      .replace('#include <map_fragment>', `float barro=smoothstep(.62,.12,vOp.y)*(.25+.75*g2(vOp.zy*7.+vOp.x))*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.038,.034),barro);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+barro*.35;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(g1(vOp.xy*900.),g1(vOp.yz*900.),g1(vOp.zx*900.))-.5)*.07);')
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normalize(clearcoatNormal+lluvia(vOp,vOn,smoothstep(11.,3.,length(vViewPosition)))*.42);')
      .replace('#include <lights_fragment_end>', SOFT);
  }, 'laca');
}
/** Todo lo demás del coche en una sola malla: textura, color, rugosidad y luz van en cada vértice. */
export function bodyMaterial(atlas) {
  const size = new THREE.Vector2(32, 32), m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, envMapIntensity: 1.1 });
  return hook(m, { uWet: { value: 1 }, uFront: { value: 0 }, uRear: { value: 0 }, uSiren: { value: new THREE.Vector2() }, uSize: { value: size } }, (s) => {
    if (atlas.image) size.set(atlas.image.width, atlas.image.height);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD_V).replace('#include <begin_vertex>', POS + 'vLook=aLook;vRect=aRect;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DROPS + 'varying vec4 vLook;varying vec4 vRect;uniform float uFront,uRear;uniform vec2 uSiren;uniform vec2 uSize;')
      .replace('#include <map_fragment>', `vec2 gx=dFdx(vMapUv)*vRect.zw,gy=dFdy(vMapUv)*vRect.zw;float gm=min(1.,6./max(max(length(gx*uSize),length(gy*uSize)),1e-4));
vec4 tx=textureGrad(map,vRect.xy+fract(vMapUv)*vRect.zw,gx*gm,gy*gm);if(vLook.w>.5&&tx.a<.4)discard;diffuseColor.rgb*=tx.rgb;`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vLook.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vLook.y;')
      .replace('#include <emissivemap_fragment>', `float luz=floor(vLook.z*6.375+.5);if(luz>3.5)totalEmissiveRadiance+=luz<4.5?vec3(1.,.03,.04)*uSiren.x:vec3(.05,.22,1.)*uSiren.y;else if(luz>.5){float lm=vRect.z*uSize.x>17.?smoothstep(.16,.75,dot(tx.rgb,vec3(.4,.4,.2))):.8;float front=luz>2.5?step(0.,vOp.z):2.-luz;if(abs(vOp.z)<1.5||vOp.y<.42)lm=0.;totalEmissiveRadiance+=lm*mix(vec3(1.,.035,.02)*uRear,vec3(.9,.95,1.)*uFront,front);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', SOFT);
  }, 'resto');
}
/** Cristal: tinte propio, reflejo fuerte de canto y gotas. */
export function glassMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.03, metalness: 0, envMapIntensity: 1.6, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02 });
  return hook(m, { uWet: { value: 1 } }, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD_V0).replace('#include <begin_vertex>', POS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DROPS)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nvec3 gt=lluvia(vOp,vOn,smoothstep(12.,3.,length(vViewPosition)));clearcoatNormal=normalize(clearcoatNormal+gt*.5);')
      .replace('#include <opaque_fragment>', 'float canto=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);diffuseColor.a=min(1.,diffuseColor.a+canto*.5+length(gt)*.16);\n#include <opaque_fragment>');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', SOFT);
  }, 'cristal');
}

/**
 * Vehículo de calle. Sus mapas dicen qué es cada cosa: pintura (metalizada, con barniz espejo), lunas, goma, plástico y cromo.
 * De cerca usa textura y relieve; de lejos, el color de cada vértice.
 */
export function streetMaterial(map, paint, relief) {
  const near = !!map, m = near ? new THREE.MeshPhysicalMaterial({ map, normalMap: relief, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5 }) : new THREE.MeshStandardMaterial({ metalness: 1, roughness: 1, envMapIntensity: 1.35 }), ref = new THREE.Vector3(...(paint || [9, 9, 9]).map((v) => v ** 2.2));
  hook(m, { uWet: { value: 1 }, uFront: { value: 0 }, uRear: { value: 0 }, uSiren: { value: new THREE.Vector2() }, uPaint: { value: new THREE.Color(1, 1, 1) }, uMix: { value: 0 }, uRef: { value: ref } }, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${HEAD_V0}attribute float aGlow;varying float vGlow;${near ? '' : 'attribute vec4 aTone;varying vec4 vTone;'}`).replace('#include <begin_vertex>', POS + `vGlow=aGlow;${near ? '' : 'vTone=aTone;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${DROPS}varying float vGlow;${near ? '' : 'varying vec4 vTone;'}uniform float uFront,uRear,uMix;uniform vec2 uSiren;uniform vec3 uPaint,uRef;`)
      .replace('#include <map_fragment>', `vec4 tx=${near ? 'texture2D(map,vMapUv)' : 'vec4(pow(vTone.rgb,vec3(2.2)),vTone.a)'};float rug=clamp((tx.a*255.-64.)/191.,0.,1.),lum=dot(tx.rgb,vec3(.3,.5,.2)),met=${near ? 'texture2D(normalMap,vNormalMapUv).b' : '0.'};
float luna=smoothstep(.24,.15,rug)*smoothstep(.06,.02,lum),chapa=smoothstep(.17,.24,rug)*smoothstep(.56,.44,rug)*(1.-luna),goma=smoothstep(.6,.85,rug);
if(uMix>.5){float l=max(.001,lum),L=dot(uRef,vec3(.3,.5,.2));float k=smoothstep(.42,.2,length(tx.rgb/l-uRef/L)*.5)*smoothstep(.16,.4,l/L);tx.rgb=mix(tx.rgb,uPaint*min(1.35,l/L),k);}
// la pintura de verdad es más oscura y honda: el brillo lo ponen el metal y el barniz
tx.rgb=mix(tx.rgb,pow(tx.rgb,vec3(1.16))*.74,chapa);tx.rgb=mix(tx.rgb,vec3(.006,.007,.01),luna);tx.rgb*=mix(1.,.72,smoothstep(.5,.62,rug)*smoothstep(.2,.08,lum));tx.rgb=mix(tx.rgb,min(tx.rgb,vec3(.028)),goma*smoothstep(.12,.04,lum));
float barro=smoothstep(.62,.12,vOp.y)*(.25+.75*g2(vOp.zy*7.+vOp.x))*.5;diffuseColor.rgb*=mix(tx.rgb,vec3(.045,.038,.034),barro*(1.-luna));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(max(rug,.3),.3,chapa),.03,luna)+barro*.3;roughnessFactor=mix(roughnessFactor,.95,goma*smoothstep(.12,.04,lum));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(max(met,chapa*mix(.52,.12,smoothstep(.45,.8,lum))),0.,max(luna,goma))*(1.-barro*.8);')
      .replace('#include <normal_fragment_maps>', `${near ? 'vec3 dt=texture2D(normalMap,vNormalMapUv).xyz,rel;rel.xy=(dt.xy*2.-1.)*mix(1.,.55,chapa);rel.z=sqrt(max(0.,1.-dot(rel.xy,rel.xy)));normal=normalize(tbn*rel);normal=normalize(normal+(vec3(g1(vOp.xy*900.),g1(vOp.yz*900.),g1(vOp.zx*900.))-.5)*.08*chapa);' : ''}${near ? '' : 'normal=normalize(normal+lluvia(vOp,vOn,smoothstep(11.,3.,length(vViewPosition)))*.3);'}`)
      .replace('#include <clearcoat_normal_fragment_maps>', near ? '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.35)+lluvia(vOp,vOn,smoothstep(11.,3.,length(vViewPosition)))*.42);' : '#include <clearcoat_normal_fragment_maps>')
      .replace('#include <lights_physical_fragment>', near ? '#include <lights_physical_fragment>\nmaterial.clearcoat*=max(chapa,luna)*(1.-barro*.9);' : '#include <lights_physical_fragment>')
      .replace('#include <emissivemap_fragment>', 'if(vGlow>3.5)totalEmissiveRadiance+=vec3(.05,.22,1.)*uSiren.y;else if(vGlow>2.5)totalEmissiveRadiance+=vec3(1.,.03,.04)*uSiren.x;else if(vGlow>1.5)totalEmissiveRadiance+=vec3(1.,.035,.02)*uRear*smoothstep(1.5,2.,vGlow);else if(vGlow>.5)totalEmissiveRadiance+=vec3(.9,.95,1.)*uFront*.6;')
      .replace('#include <lights_fragment_end>', `${SOFT}\nreflectedLight.indirectSpecular*=mix(1.,.3,luna);reflectedLight.directSpecular*=mix(1.,.5,luna);${near ? '\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=mix(1.,.34,luna);clearcoatSpecularDirect*=mix(1.,.6,luna);\n#endif\n' : ''}`);
  }, near ? 'calle' : 'calle-lejos');
  return m;
}
