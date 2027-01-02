import { THREE } from './comun.mjs';
export function tinta(map, { contorno = 0, luz = [-.35, .6, .72], borde = .1, sombra = .74 } = {}) {
  return new THREE.ShaderMaterial({ side: contorno ? THREE.BackSide : THREE.FrontSide, toneMapped: false, uniforms: { map: { value: map }, grueso: { value: contorno }, luz: { value: new THREE.Vector3(...luz).normalize() }, sombra: { value: sombra }, borde: { value: borde } },
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec2 _dibujo; attribute vec4 _tinte; attribute vec3 _lado; varying vec2 vU, vL; varying vec3 vT3; varying float vA, vK; varying vec3 vN, vV; uniform float grueso;
void main() { vU = uv; vL = _dibujo; vK = _lado.x; vT3 = _tinte.rgb; vA = _tinte.a;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 mv = modelViewMatrix * vec4(transformed, 1.); vec3 nv = normalize(normalMatrix * objectNormal); if (grueso > 0.) { float d = clamp(-mv.z, .6, 6.); mv.xyz += normalize(vec3(nv.xy, nv.z * .4)) * grueso * _lado.y * (.35 + d * .22); mv.xyz += normalize(mv.xyz) * _lado.z; } gl_Position = projectionMatrix * mv; vN = nv; vV = normalize(cameraPosition - (modelMatrix * vec4(transformed, 1.)).xyz); if (grueso > 0. && _lado.y <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`, fragmentShader: `varying vec2 vU, vL; varying vec3 vT3; varying float vA, vK; varying vec3 vN, vV; uniform sampler2D map; uniform float grueso, sombra, borde; uniform vec3 luz;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
void main() { vec4 q = mix(texture2D(map, vU), texture2D(map, vL), smoothstep(.35, .65, vK)); if (max(q.a, vA) < .5) discard; vec3 c = mix(q.rgb, lin(vT3), vA); if (grueso > 0.) { gl_FragColor = vec4(c * .05 + vec3(.006, .003, .005), 1.); } else {
vec3 n = normalize(vN); float d = dot(n, luz); float s = smoothstep(-.3, -.22, d); gl_FragColor = vec4(c * mix(vec3(sombra * .92, sombra * .88, sombra), vec3(1.), s), 1.); }
#include <colorspace_fragment>
}` }); }
