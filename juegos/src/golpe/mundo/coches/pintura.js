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
const SOFT = '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.4));reflectedLight.directDiffuse=min(reflectedLight.directDiffuse,vec3(.42));\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect=min(clearcoatSpecularDirect,vec3(.55));\n#endif';
const POS = '#include <begin_vertex>\nvOp=position;vOn=normal;';

function hook(m, uniforms, edit, key) {
  m.userData.u = uniforms;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uT: clock }, uniforms); edit(s); };
  m.customProgramCacheKey = () => key;
  return m;
}
/** Laca: color base con brillo metálico fino, barniz espejo, gotas y suciedad abajo. */
export function paintMaterial({ color, metal = 0.35, rough = 0.34, livery = null }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.25 });
  return hook(m, { uWet: { value: 1 }, ...(livery && { uLivery: { value: livery } }) }, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD_V0).replace('#include <begin_vertex>', POS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DROPS + (livery ? 'uniform sampler2D uLivery;' : ''))
      .replace('#include <map_fragment>', `${livery ? 'if(abs(vOn.x)>.35){vec2 q=vec2((vOn.x>0.?-vOp.z:vOp.z)/3.1+.47,(vOp.y-.36)/.62);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 t=texture2D(uLivery,q);diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a);}}' : ''}
float barro=smoothstep(.62,.12,vOp.y)*(.25+.75*g2(vOp.zy*7.+vOp.x))*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.038,.034),barro);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+barro*.35;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(g1(vOp.xy*900.),g1(vOp.yz*900.),g1(vOp.zx*900.))-.5)*.07);')
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normalize(clearcoatNormal+lluvia(vOp,vOn,smoothstep(11.,3.,length(vViewPosition)))*.42);')
      .replace('#include <lights_fragment_end>', SOFT);
  }, 'laca' + (livery ? 1 : 0));
}
/** Todo lo demás del coche en una sola malla: textura, color, rugosidad y luz van en cada vértice. */
export function bodyMaterial(atlas) {
  const size = new THREE.Vector2(32, 32), m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, envMapIntensity: 1.1 });
  return hook(m, { uWet: { value: 1 }, uFront: { value: 0 }, uRear: { value: 0 }, uSize: { value: size } }, (s) => {
    if (atlas.image) size.set(atlas.image.width, atlas.image.height);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD_V).replace('#include <begin_vertex>', POS + 'vLook=aLook;vRect=aRect;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DROPS + 'varying vec4 vLook;varying vec4 vRect;uniform float uFront,uRear;uniform vec2 uSize;')
      .replace('#include <map_fragment>', `vec2 gx=dFdx(vMapUv)*vRect.zw,gy=dFdy(vMapUv)*vRect.zw;float gm=min(1.,6./max(max(length(gx*uSize),length(gy*uSize)),1e-4));
vec4 tx=textureGrad(map,vRect.xy+fract(vMapUv)*vRect.zw,gx*gm,gy*gm);if(vLook.w>.5&&tx.a<.4)discard;diffuseColor.rgb*=tx.rgb;`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vLook.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vLook.y;')
      .replace('#include <emissivemap_fragment>', `float luz=floor(vLook.z*3.1875+.5);if(luz>.5){float lm=vRect.z*uSize.x>17.?smoothstep(.16,.75,dot(tx.rgb,vec3(.4,.4,.2))):.8;float front=luz>2.5?step(0.,vOp.z):2.-luz;if(abs(vOp.z)<1.5||vOp.y<.42)lm=0.;totalEmissiveRadiance+=lm*mix(vec3(1.,.035,.02)*uRear,vec3(.9,.95,1.)*uFront,front);}`);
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
