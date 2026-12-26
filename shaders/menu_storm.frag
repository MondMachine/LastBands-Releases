precision highp float;

uniform sampler2D art;
uniform sampler2D lightning;
uniform sampler2D depth;
uniform vec2 crop;
uniform vec2 origin;
uniform vec2 shift;
uniform float smoke;
uniform float time;
varying vec2 place;

const float RESTING = 0.5;
const float STRIKE = 2.6;
const float CLOUDS = 1.5;
const float FOCUS = 0.45;
const float DRIFT = 0.09;
const vec3 HOT = vec3(0.72, 1.0, 0.70);

float hash(float n) {
  return fract(sin(n * 91.345 + 3.1) * 47453.5453);
}

float noise(float x) {
  return mix(hash(floor(x)), hash(floor(x) + 1.0), smoothstep(0.0, 1.0, fract(x)));
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = smoothstep(0.0, 1.0, fract(p));
  float n = dot(cell, vec2(1.0, 57.0));
  return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}

float flash(float now, float every, float id) {
  float turn = floor(now / every);
  float t = now - turn * every - hash(turn + id * 17.0) * (every - 1.6);
  if (t < 0.0) return 0.0;
  float first = smoothstep(0.0, 0.05, t) * exp(-t * 5.0);
  float again = smoothstep(0.34, 0.40, t) * exp(-max(t - 0.40, 0.0) * 3.2) * 0.8;
  return max(first, again);
}

vec2 current(vec2 uv) {
  vec2 p = uv * vec2(7.0, 5.0);
  return vec2(0.6 + noise(p) - 0.5, 1.4 * (noise(p + 31.0) - 0.5));
}

void main() {
  vec2 screen = origin + place * crop;
  vec2 uv = screen;
  for (int i = 0; i < 5; i++) uv = screen - shift * (texture2D(depth, uv).r - FOCUS);

  vec3 mask = texture2D(lightning, uv).rgb;
  float open = mask.b * (1.0 - smoothstep(0.1, 0.45, texture2D(depth, uv).r));
  vec2 flow = current(uv) * smoke * open;
  float a = fract(time * DRIFT);
  float b = fract(time * DRIFT + 0.5);
  vec3 still = texture2D(art, uv).rgb;
  vec3 moving = mix(texture2D(art, uv - flow * (a - 0.5) * 2.0).rgb, texture2D(art, uv - flow * (b - 0.5) * 2.0).rgb, abs(a - 0.5) * 2.0);
  float haze = smoothstep(0.02, 0.10, still.g - max(still.r, still.b)) * (1.0 - max(mask.r, mask.g));
  vec3 base = mix(still, moving, haze);

  vec2 now = vec2(flash(time, 4.3, 1.0), flash(time + 1.9, 5.7, 2.0));
  vec2 run = vec2(noise(uv.y * 60.0 - time * 9.0), noise(uv.y * 60.0 - time * 10.0 + 40.0));
  vec2 level = RESTING + 0.55 * run * run + now * STRIKE;
  vec2 bolt = mask.rg;
  vec3 color = base * (1.0 + dot(bolt, level - 1.0));
  color += HOT * dot(bolt * bolt, now) * 0.55;
  vec2 p = uv * vec2(16.0 / 9.0, 1.0);
  vec2 near = exp(-vec2(length(p - vec2(0.41, 0.17)), length(p - vec2(1.15, 0.14))) * 3.2);
  float green = smoothstep(0.0, 0.12, base.g - max(base.r, base.b));
  color += base * green * mask.b * dot(near, now) * CLOUDS;
  gl_FragColor = vec4(max(color, 0.0), 1.0);
}
