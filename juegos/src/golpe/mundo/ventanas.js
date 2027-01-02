// Ventanas con vida: cada cristal enseña una habitación con fondo, luz, muebles y gente que se mueve.
import * as THREE from 'three';

const clock = { value: 0 };
const fogColor = new THREE.Color(0x1f1a3c);
export const tickWindows = (t) => { clock.value = t; };

const NOISE = 'float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}';
const FOG = 'float fg=smoothstep(55.,230.,length(cameraPosition-vW));c=mix(c,uFog,fg);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n';
const common = { uT: clock, uFog: { value: fogColor } };

const MM = '\n#ifdef USE_INSTANCING\nmat4 mm=modelMatrix*instanceMatrix;\n#else\nmat4 mm=modelMatrix;\n#endif\n';
/** aRoom: ancho, alto y fondo de cada habitación en metros. aSeed: semilla y tipo (0 casa, 1 oficina, 2 club, 3 tienda). */
export const glass = new THREE.ShaderMaterial({
  uniforms: common,
  vertexShader: `attribute vec3 aRoom;attribute vec2 aSeed;varying vec2 vUv;varying vec3 vV,vRoom,vW;varying vec2 vS;void main(){
#ifdef USE_INSTANCING
#define INST 1.
#else
#define INST 0.
#endif
${MM}vUv=uv;vRoom=aRoom;vS=aSeed+vec2(floor(mod(mm[3].x*3.+mm[3].z*5.,97.)),0.)*INST;vec4 w=mm*vec4(position,1.);vW=w.xyz;vV=position-(inverse(mm)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform float uT;uniform vec3 uFog;varying vec2 vUv;varying vec3 vV,vRoom,vW;varying vec2 vS;${NOISE}
vec3 pal(float h){return h<.2?vec3(.78,.55,.38):h<.4?vec3(.62,.66,.74):h<.6?vec3(.80,.72,.58):h<.8?vec3(.56,.40,.48):vec3(.44,.58,.54);}
// persona: cabeza, tronco y piernas
float gente(vec2 p,float a){float s=sin(a)*.05;float d=length((p-vec2(0.,1.62))/vec2(.11,.14))-1.;d=min(d,max(abs(p.x)/.2-1.+max(0.,p.y-1.36)*2.2,max(.82-p.y,p.y-1.5)*6.));d=min(d,max(min(abs(p.x-.09-s*(1.-p.y)),abs(p.x+.09+s*(1.-p.y)))/.075-1.,max(-p.y,p.y-.9)*6.));return smoothstep(.12,-.05,d);}
void main(){vec2 ce=floor(vUv),p=fract(vUv);float kind=floor(vS.y+.5),sd=floor(vS.x*8.+.5)/8.,r=floor(h2(ce+sd*17.3)*512.)/512.,r2=floor(h2(ce*1.7+sd*5.1+9.)*512.)/512.,r3=floor(h2(ce+sd+41.)*512.)/512.;
vec3 R=vRoom,d=normalize(vV),q=vec3(p*R.xy,0.);d.z=min(d.z,-.02);
float tx=((d.x>0.?R.x:0.)-q.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?R.y:0.)-q.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=-R.z/d.z,t=min(tx,min(ty,tz));vec3 h=q+d*t;
float on=step(kind>1.5?.0:kind>.5?.25:.34,h1(floor(uT*.021+r*9.)+r*71.));vec3 wall=kind>2.5?pal(r2)*1.05:kind>1.5?vec3(.20,.10,.26):kind>.5?vec3(.60,.64,.70):pal(r2),c;
if(t==tz){c=wall;vec2 w=h.xy;float lejos=smoothstep(60.,22.,length(cameraPosition-vW));
 if(kind<.5){vec2 m=abs(w-vec2(R.x*(.3+.4*r3),1.75))-vec2(.42,.3);if(max(m.x,m.y)<0.)c=mix(pal(r3),vec3(.1),step(-.05,max(m.x,m.y)));if(r>.5){float s=abs(w.x-R.x*.78);if(s<.5&&w.y<2.05)c=mix(vec3(.30,.20,.15),vec3(.16,.10,.08)+.5*step(.3,fract(w.y*2.6))*pal(h1(floor(w.x*14.)+floor(w.y*2.6)*5.+floor(r*64.))),lejos);}}
 else if(kind<1.5){if(w.y<1.9&&w.y>.15)c=mix(c,vec3(.25,.28,.36)+.3*pal(h1(floor(w.x*2.5)+floor(w.y*1.6)*7.+floor(r*64.)))*lejos,step(.5,r3)*step(.1,fract(w.y*1.6)));}
 else if(kind>2.5){if(w.y<2.3)c=vec3(.20,.14,.11)+mix(vec3(.25),.8*pal(h1(floor(w.x*3.2)+floor(w.y*1.9)*13.+floor(r*64.)))*step(.18,fract(w.y*1.9))*step(.14,fract(w.x*3.2)),lejos);}}
else if(t==tx)c=wall*.72;else if(d.y<0.)c=(kind>1.5&&kind<2.5?vec3(.16,.09,.2):vec3(.36,.24,.17))*(.75+.25*step(.1,fract(h.x*3.)));else{c=vec3(.5);if(kind>.5&&kind<1.5)c+=2.*step(abs(fract(h.z*.5)-.5),.1)*step(.2,p.x);}
// sofá o mostrador a media sala, y la gente
float tm=R.z*.72/-d.z;if(tm<t){vec2 m=(q+d*tm).xy;float top=kind>2.5?1.05:.82;if(abs(m.x-R.x*(.35+.3*r2))<(kind>2.5?1.2:.95)&&m.y<top&&kind<1.5+2.*step(2.5,kind)){c=mix(pal(r)*.6,vec3(.35,.25,.2),step(2.5,kind));t=tm;}}
float n=kind>1.5&&kind<2.5?3.:kind>2.5?2.:step(.52,r3);for(float k=0.;k<3.;k++){if(k>=n)break;float a=h1(r*13.+k*3.7),sp=kind>1.5&&kind<2.5?2.6:.22+.3*a,tp=R.z*(.25+.5*h1(a*7.+k))/-d.z;if(tp>t)continue;vec2 m=(q+d*tp).xy;float x=R.x*(.5+(kind>1.5&&kind<2.5?.3*(k-1.)+.05*sin(uT*3.1+k):.36*sin(uT*sp+a*20.)));m.y-=kind>1.5&&kind<2.5?abs(sin(uT*5.2+k))*.07:0.;c=mix(c,mix(pal(h1(a*31.))*.5,vec3(.75,.55,.42),step(1.48,m.y)),gente(m-vec2(x,0.),uT*sp*8.));}
vec3 L=vec3(.98,.78,.55);if(kind>.5&&kind<1.5)L=vec3(.52,.60,.72);if(kind>1.5&&kind<2.5)L=mix(vec3(1.9,.4,1.5),vec3(.4,.9,2.),.5+.5*sin(uT*2.+ce.x))*(.75+.35*sin(uT*9.));if(kind>2.5)L=vec3(.95,.82,.64);
if(kind<.5&&r3<.2)L=mix(vec3(.35,.5,.9),vec3(.7,.75,1.1),h1(floor(uT*6.)+r));
c*=mix(vec3(.05,.05,.085),L*(1.15-.5*clamp(-h.z/R.z,0.,1.)),on);
// cortinas y marco
if(kind<.5){float cu=.10+.28*r2*step(.35,r);float e=min(p.x,1.-p.x);if(e<cu)c=mix(c,pal(h1(r*5.))*(.5+.25*sin(p.x*R.x*26.))*mix(.13,.95,on),.9);}
float fr=min(min(p.x,1.-p.x)*R.x,min(p.y,1.-p.y)*R.y);c*=smoothstep(.03,.06,fr)*.96+.04;if(kind<1.5)c*=1.-.85*step(abs(p.x-.5)*R.x,.025);
float f=pow(1.-max(-normalize(vV).z,0.),3.);c=mix(c,vec3(.10,.09,.2)+.18*step(.93,h2(floor(vW.xy*vec2(1.3,2.)+vW.z))),.06+.5*f);
${FOG}}`,
});

/** Paño de cristal con habitaciones de rw×rh metros. Se coloca con su matriz dentro de un grupo. */
export function windows(w, h, { rw = 3, rh = 3.2, depth = 4, kind = 0, seed = 1 } = {}) {
  const g = new THREE.PlaneGeometry(w, h), cols = Math.max(1, Math.round(w / rw)), rows = Math.max(1, Math.round(h / rh)), uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows);
  g.setAttribute('aRoom', new THREE.Float32BufferAttribute(Array(4).fill([w / cols, h / rows, depth]).flat(), 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array(4).fill([seed, kind]).flat(), 2));
  return new THREE.Mesh(g, glass);
}

/** De lejos: un solo dibujo para todas las fachadas de la ciudad. aPane: ancho, alto, columnas y filas; aKind: fondo, semilla y tipo. */
const farGlass = new THREE.ShaderMaterial({
  uniforms: common,
  fragmentShader: glass.fragmentShader.replace('void main(){vec2 ce', 'void main(){vec2 fw=fract(vUv);float kw=floor(vS.y+.5);vec2 mw=kw<.5?vec2(.23,.24):kw<1.5?vec2(.045,.11):vec2(.03,.04);if(fw.x<mw.x||fw.x>1.-mw.x||fw.y<mw.y||fw.y>1.-mw.y*.8){vec3 c=mix(vec3(.060,.048,.060),vec3(.12,.085,.075),fract(vS.x*.37))*(kw>.5?vec3(.55,.6,.85):vec3(1.));float fg=smoothstep(55.,230.,length(cameraPosition-vW));gl_FragColor=vec4(mix(c,uFog,fg),1.);\n#include <colorspace_fragment>\nreturn;}vec2 ce'),
  vertexShader: 'attribute vec4 aPane;attribute vec3 aKind;varying vec2 vUv;varying vec3 vV,vRoom,vW;varying vec2 vS;void main(){mat4 mm=modelMatrix*instanceMatrix;vec3 l=vec3(position.xy*aPane.xy,0.);vUv=uv*aPane.zw;vRoom=vec3(aPane.xy/aPane.zw,aKind.x);vS=aKind.yz;vec4 w=mm*vec4(l,1.);vW=w.xyz;vV=l-(inverse(mm)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
});
/** list: { m: matriz, w, h, rw, rh, kind, seed }. */
export function farWindows(list) {
  const g = new THREE.PlaneGeometry(1, 1), mesh = new THREE.InstancedMesh(g, farGlass, list.length), a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 3);
  list.forEach((q, i) => { mesh.setMatrixAt(i, q.m); a.set([q.w, q.h, Math.max(1, Math.round(q.w / q.rw)), Math.max(1, Math.round(q.h / q.rh))], i * 4); b.set([4, q.seed, q.kind], i * 3); });
  g.setAttribute('aPane', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(b, 3)); mesh.frustumCulled = false; return mesh;
}
export const shared = common;

/** Paneles LED: 0 ecualizador, 1 ondas del After, 2 bombillas de marquesina, 3 texto corrido de barras. */
const led = new THREE.ShaderMaterial({
  uniforms: common, transparent: true,
  vertexShader: 'attribute vec4 aLed;attribute vec3 aCol;varying vec2 vUv;varying vec4 vL;varying vec3 vC,vW;void main(){vUv=uv;vL=aLed;vC=aCol;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float uT;uniform vec3 uFog;varying vec2 vUv;varying vec4 vL;varying vec3 vC,vW;${NOISE}
void main(){vec2 g=vL.xy,ce=floor(vUv*g),p=fract(vUv*g);float m=vL.z,d=max(abs(p.x-.5),abs(p.y-.5));vec3 c=vec3(.012,.012,.02);
if(m<.5){float b=.12+.8*abs(sin(uT*3.1+ce.x*.9)*sin(uT*1.7+ce.x*.37+1.));float l=step((ce.y+.5)/g.y,b);c+=l*step(d,.4)*mix(vec3(.15,.45,1.6),vec3(1.7,.15,.4),(ce.y+.5)/g.y);}
else if(m<1.5){float w=sin(ce.x*.55+uT*2.2)+sin(ce.y*.8-uT*1.6)+sin((ce.x+ce.y)*.35+uT*3.);c+=step(d,.43)*mix(vec3(1.5,.1,.9),vec3(.1,.7,1.7),.5+.5*sin(w*1.6+uT))*smoothstep(-.4,1.6,w);}
else if(m<2.5){float k=fract((ce.x+ce.y)*.25-uT*1.6);float r=length(p-.5);c=vC*(.25+1.9*step(.6,k))*smoothstep(.42,.2,r);if(r>.45)discard;}
else{float b=step(.5,h1(floor((vUv.x+uT*.08)*g.x)+ce.y*3.1));c+=b*step(d,.4)*vC*1.3;}
${FOG}}`,
});
export function ledPanel(w, h, cols, rows, mode, color = 0xffffff) {
  const g = new THREE.PlaneGeometry(w, h), c = new THREE.Color(color);
  g.setAttribute('aLed', new THREE.Float32BufferAttribute(Array(4).fill([cols, rows, mode, 0]).flat(), 4));
  g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array(4).fill([c.r, c.g, c.b]).flat(), 3));
  return new THREE.Mesh(g, led);
}
