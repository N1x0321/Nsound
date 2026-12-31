import { memo, useEffect, useRef } from 'react';
import { FAR, LANE_COLORS, fit, laneX } from './track.js';

// Dirección completa: dentro de una variable de CSS, una relativa se buscaría junto a la hoja de estilos
export const arte = (name) => new URL(`./arte/${name}.webp`, document.baseURI).href;
const TRAILS = 28;

const VERTEX = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

// El fondo es la imagen del artista. Aquí se le da vida: el neón late, una onda de luz sale del fondo con cada
// golpe, el título crece, las zapatillas saltan y las ondas laterales se estiran. La carretera se dibuja encima.
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D art; uniform vec2 size; uniform float top, stretch, hit, vanish, time, song, kick, since, side, energy, boost, muted, pace, play;
uniform vec3 c, c2, road; uniform int lanes; uniform float laneX[5], flash[5]; uniform vec3 lane[5]; uniform vec4 trail[${TRAILS}]; uniform int trails; uniform float sneakers;
const float FAR = ${FAR};
float spot(vec2 p, vec2 at, vec2 r) { return 1. - smoothstep(.55, 1., length((p - at) / r)); }
vec2 move(vec2 p) {
  float s = p.x < .5 ? -1. : 1.;
  float mine = s == side ? 1. : .35;
  vec2 q = p;
  if (sneakers > .5) {
    float a = spot(p, vec2(.5, .165), vec2(.47, .125)); q = mix(q, vec2(.5, .165) + (p - vec2(.5, .165)) / (1. + .06 * kick), a);
    q.y += .03 * kick * mine * spot(p, vec2(.5 + s * .375, .53), vec2(.17, .14));
    q.y += .018 * kick * mine * spot(p, vec2(.5 + s * .25, .39), vec2(.1, .08));
    float w = spot(p, vec2(.5 + s * .37, .4), vec2(.12, .1)); q.y = mix(q.y, .4 + (q.y - .4) / (1. + .55 * kick + .25 * energy), w);
  } else {
    float a = spot(p, vec2(.5, .09), vec2(.42, .12)); q = mix(q, vec2(.5, .09) + (p - vec2(.5, .09)) / (1. + .06 * kick), a);
    float g = spot(p, vec2(.5 + s * .345, .28), vec2(.11, .11)); q = mix(q, vec2(.5 + s * .345, .28) + (p - vec2(.5 + s * .345, .28)) / (1. + .12 * kick * mine), g);
  }
  // el resto flota despacio
  q += .0022 * vec2(sin(time * 1.3 + p.y * 9.), cos(time * 1.1 + p.x * 8.));
  return q;
}
void main() {
  float v = top + uv.y * stretch;
  vec2 p = move(vec2(uv.x, max(v, .004)));
  vec3 col = texture(art, p).rgb;
  vec3 halo = textureLod(art, p, 5.).rgb;
  float light = smoothstep(.28, .85, max(col.r, max(col.g, col.b)));
  float r = length((uv - vec2(.5, vanish + .12)) * vec2(1., size.y / size.x));
  float ring = exp(-pow((r - since * 1.5) * 8., 2.)) * exp(-since * 2.2);
  float glint = .5 + .5 * sin(r * 26. - time * 3.2);
  col *= .78 + .2 * energy + .1 * play;
  col += col * light * (kick * .38 + ring * .9 + glint * .16 + boost * .25);
  col += halo * (kick * .24 + ring * .45 + boost * .2);
  float top_ = max(col.r, max(col.g, col.b)); if (top_ > 1.) col *= mix(1. / top_, 1., .22); // brilla sin quemarse a blanco
  if (v < .0) col *= max(0., 1. + v * 5.);

  float s = (uv.y - vanish) / (hit - vanish);
  if (s > FAR * .9) {
    float X = (uv.x - .5) / s + .5, d = (1. / s - 1.) / (1. / FAR - 1.);
    float px = 1. / (size.x * s), edge = abs(X - .5) - .5;
    float inside = 1. - smoothstep(0., px * 1.5, edge);
    float near = clamp(s, 0., 1.1);
    vec3 ground = road * (.8 + .5 * near) + halo * .1 + c * (.02 + kick * .05);
    for (int i = 0; i < lanes; i++) {
      float half_ = lanes == 3 ? .125 : lanes == 5 ? .08 : .072;
      float m = 1. - smoothstep(half_ - px, half_ + px * 2., abs(X - laneX[i]));
      ground = mix(ground, lane[i], m * (.1 + .3 * near * near + flash[i] * .55 * smoothstep(1.2, 0., d * 2.)));
      ground += lane[i] * flash[i] * m * .25;
    }
    float gd = (d + song / pace) * 7., gw = fwidth(gd);
    float grid = 1. - smoothstep(gw * .6, gw * 1.6, abs(fract(gd) - .5) * 1.);
    float gx = lanes == 3 ? min(abs(X - .34), abs(X - .66)) : lanes == 5 ? min(min(abs(X - .2), abs(X - .4)), min(abs(X - .6), abs(X - .8))) : min(min(abs(X - .221), abs(X - .779)), min(min(abs(X - .4), abs(X - .6)), abs(X - .5)));
    grid = max(grid * step(gw, .5), 1. - smoothstep(px * .5, px * 1.5, gx));
    ground += mix(vec3(.55, .65, .85), c, .4) * grid * (.16 + .22 * near + kick * .15);
    for (int i = 0; i < trails; i++) {
      int l = int(trail[i].x); float from = trail[i].y, len = trail[i].z, on = trail[i].w;
      if (d < from || d > 1.02) continue;
      if (d < from + len) { // nota larga: una barra hasta donde hay que soltar
        float x = abs(X - laneX[l]), bar = 1. - smoothstep(.026, .03, x), rim = bar * smoothstep(.016, .026, x);
        float flow = .5 + .5 * sin((d + song / pace) * 60. + time * on * 14.);
        ground = mix(ground, lane[l] * (.75 + .3 * flow * on) + vec3(.25) * on, bar * .82);
        ground += (lane[l] * .5 + .35) * rim * (.7 + .5 * on) + lane[l] * exp(-x / .05) * (.18 + .5 * on);
        continue;
      }
      float t = (d - from - len) / .2;
      if (t > 1.) continue;
      float w = mix(.03, .012, t), x = abs(X - laneX[l]);
      float core = 1. - smoothstep(w * .55, w, x), glow = exp(-x / w * 1.1);
      float a = (1. - t) * (len > 0. ? .4 : 1.); vec3 tone = sneakers > 1.5 ? mix(vec3(1., .85, .3), vec3(1., .3, .05), t) : lane[l];
      if (sneakers > 1.5) core *= .75 + .25 * sin(t * 30. + time * 26. + x * 200.);
      ground = mix(ground, tone * 1.15 + core * .25, max(core * .85, glow * .35) * a);
    }
    float line = exp(-abs(uv.y - hit) * size.y / 2.2); ground += mix(c, vec3(1.), .45) * line * .8;
    ground += c * exp(-abs(uv.y - hit) * size.y / 14.) * (.12 + .3 * kick);
    float rail = exp(-abs(edge) / (px * 1.6 + .0035)), aura = exp(-abs(edge) / .035);
    vec3 tone = mix(c2, c, clamp(1.4 - near, 0., 1.));
    float solid = inside * smoothstep(FAR * .92, FAR * 1.12, s);
    col = mix(col, ground, solid);
    col += tone * (rail * (1.1 + kick) + aura * (.2 + .35 * kick + ring * .5)) * smoothstep(FAR * .9, FAR * 1.4, s);
  }
  col += c * boost * .3 * pow(abs(uv.x - .5) * 2., 3.);
  float grey = dot(col, vec3(.3, .55, .15));
  col = mix(col, vec3(grey) * .62, muted * .85);
  o = vec4(col, 1.);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function setup(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const cache = {};
  return (name) => (cache[name] ??= gl.getUniformLocation(program, name));
}

/** live() da el estado del momento: { song, pulse, boost, muted, playing, flash, trails }. lanes = 0: solo el escenario. */
function Track({ theme, lanes, pace = 2, live }) {
  const canvas = useRef(null);
  const source = useRef(live);
  source.current = live;

  useEffect(() => {
    const el = canvas.current;
    const gl = el.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' });
    const still = () => { el.style.backgroundImage = `url(${arte('pista-' + theme.id)})`; };
    if (!gl) return still(); // sin WebGL, la imagen fija
    let at;
    try {
      at = setup(gl);
    } catch (e) {
      console.warn(e);
      return still();
    }
    const image = new Image();
    let ready = false;
    image.onload = () => {
      if (gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform3fv(at('c'), rgb(theme.color));
      gl.uniform3fv(at('c2'), rgb(theme.color2));
      gl.uniform3fv(at('road'), rgb(theme.road));
      gl.uniform3fv(at('lane'), LANE_COLORS.flatMap(rgb));
      gl.uniform1fv(at('laneX'), LANE_COLORS.map((_, l) => laneX(l, lanes) ?? 0));
      gl.uniform1i(at('lanes'), lanes);
      gl.uniform1f(at('pace'), pace);
      gl.uniform1f(at('sneakers'), theme.id === 'ryan-castro' ? 2 : theme.zapatillas ? 1 : 0);
      ready = true;
      el.dataset.ready = 'si';
    };
    image.src = arte('pista-' + theme.id);

    // Nitidez según lo que aguante el móvil: si va justo, se baja
    let ratio = Math.min(2, window.devicePixelRatio || 1);
    let box = null;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
      gl.viewport(0, 0, el.width, el.height);
      box = fit(w, h, theme, !lanes);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const lights = document.querySelector('.wall i'); // los focos de los lados laten con la pista
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame;
    let last = 0;
    let slow = 0;
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      if (!ready || !box || gl.isContextLost()) return;
      const gap = now - last;
      last = now;
      slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 40 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.5);
        slow = 0;
        resize();
      }
      const s = source.current();
      const f = (name, value) => gl.uniform1f(at(name), value);
      gl.uniform2f(at('size'), el.width, el.height);
      f('top', box.top); f('stretch', box.stretch); f('hit', box.hit); f('vanish', box.vanish);
      f('time', calm ? 0 : now / 1000); f('song', s.song);
      f('kick', calm ? 0 : s.pulse.kick); f('since', calm ? 9 : s.pulse.since); f('side', s.pulse.side); f('energy', s.pulse.energy);
      f('boost', s.boost ? 1 : 0); f('muted', s.muted ? 1 : 0); f('play', s.playing ? 1 : 0);
      if (lights) lights.style.opacity = s.muted ? 0.05 : (0.3 + 0.2 * s.pulse.energy + (calm ? 0 : 0.5 * s.pulse.kick) + (s.boost ? 0.3 : 0)).toFixed(2);
      gl.uniform1fv(at('flash'), s.flash ?? [0, 0, 0, 0, 0]);
      const trails = (s.trails ?? []).slice(0, TRAILS);
      gl.uniform1i(at('trails'), trails.length);
      if (trails.length) gl.uniform4fv(at('trail'), trails.flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      image.onload = null;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [theme, lanes, pace]);

  return <canvas key={theme.id + lanes} ref={canvas} className="track3d" aria-hidden="true" />;
}

export default memo(Track, (a, b) => a.theme === b.theme && a.lanes === b.lanes && a.pace === b.pace);
