export const vertex = /* glsl */ `
uniform sampler2DArray uForms;
uniform ivec2 uGrid;
uniform int uLayerA, uLayerB, uKindA, uKindB;
uniform vec3 uPosA, uPosB, uPointer;
uniform mat3 uRotA, uRotB;
uniform float uScaleA, uScaleB, uDimA, uDimB, uMix, uIntro, uTime, uTone, uDpr, uFocus, uEnergy, uFade;
uniform vec4 uPulse; // xy, age, strength
attribute vec4 aSeed;
varying float vValue, vAlpha, vGlyph;
varying vec2 vCell;

vec3 place(int layer, int kind, vec3 pos, float scale, mat3 rot, out float val) {
  int id = gl_VertexID;
  vec4 d = texelFetch(uForms, ivec3(id % uGrid.x, id / uGrid.x, layer), 0);
  vec3 p = d.xyz;
  val = d.w;
  if (kind == 1) {
    p.y += sin(p.x * 2.1 + uTime * .55) * .10 + sin(p.z * 2.7 - uTime * .42 + p.x * .8) * .10;
    val += (p.y + .62) * 1.6;
  } else if (kind == 2) {
    if (val > 1.5) val -= 2.;
    else {
      float a = uTime * .42 / pow(length(p.xz), 1.5);
      p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
    }
  } else if (kind == 3) {
    float on = 1. - smoothstep(0., .9, abs((.8 - p.y) / .4 - uFocus));
    p.xz *= 1. + on * .22;
    val = mix(val * .32, val + .1, on);
  } else if (kind == 4) {
    val = mix(val, 1. - val, uTone);
  }
  return pos + rot * p * scale;
}

// Divergence-free-ish drift, cheap enough for every point
vec3 swirl(vec3 p) {
  return vec3(
    sin(p.y * 1.7 + uTime * .5) + cos(p.z * 1.3 - uTime * .3),
    sin(p.z * 1.5 + uTime * .4) + cos(p.x * 1.6 + uTime * .35),
    sin(p.x * 1.4 - uTime * .45) + cos(p.y * 1.2 + uTime * .25));
}

void main() {
  float va, vb;
  vec3 a = place(uLayerA, uKindA, uPosA, uScaleA, uRotA, va);
  vec3 b = place(uLayerB, uKindB, uPosB, uScaleB, uRotB, vb);

  // Each point leaves at its own moment, so shapes unravel instead of sliding
  float m = smoothstep(aSeed.x * .45, aSeed.x * .45 + .55, uMix);
  float air = sin(m * 3.14159);
  vec3 p = mix(a, b, m) + swirl(mix(a, b, .5) + aSeed.yzw * 2.) * air * .55;

  // Load: gathers out of scattered dust
  float k = smoothstep(aSeed.y * .5, aSeed.y * .5 + .5, uIntro);
  p = mix((aSeed.yzw - .5) * vec3(22., 13., 9.), p, k);

  // The pointer parts the field; a click sends a ring through it
  vec2 d = p.xy - uPointer.xy;
  float f = exp(-dot(d, d) * 2.6) * uEnergy;
  p.xy += (normalize(d + 1e-4) * .34 + vec2(-d.y, d.x) * .7) * f;
  p.z += f * .5 * aSeed.z;
  vec2 q = p.xy - uPulse.xy;
  float ringD = (length(q) - uPulse.z * 5.) / .5;
  float shock = exp(-ringD * ringD) * uPulse.w;
  p.xy += normalize(q + 1e-4) * shock * .5;

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;

  vValue = mix(va, vb, m) + shock * .4 + f * .25;
  bool photo = (uKindA == 4 && m < .5) || (uKindB == 4 && m > .5);
  vGlyph = aSeed.w > .955 && !photo ? 1. : 0.;
  vCell = floor(vec2(fract(aSeed.x * 91.7), fract(aSeed.z * 57.3)) * 8.);

  float scale = mix(uScaleA, uScaleB, m);
  float px = vGlyph > .5 ? 9. + aSeed.z * 9. : (1.35 + aSeed.z * 1.1) * clamp(scale * .55, .85, 1.7);
  gl_PointSize = px * uDpr * 10. / -mv.z;

  float twinkle = .82 + .18 * sin(uTime * 1.6 + aSeed.x * 60.);
  vAlpha = mix(uDimA, uDimB, m) * twinkle * mix(.35, 1., k) * uFade * smoothstep(1., 4., -mv.z);
  if (photo) vAlpha *= .25 + vValue * .9;
}`

export const fragment = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uLow, uMid, uHigh;
uniform float uTone;
varying float vValue, vAlpha, vGlyph;
varying vec2 vCell;

void main() {
  float a;
  if (vGlyph > .5) {
    a = texture2D(uAtlas, (vCell + vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)) / 8.).r;
  } else {
    a = smoothstep(.5, .12, length(gl_PointCoord - .5));
  }
  a *= vAlpha;
  if (a < .01) discard;
  float v = clamp(vValue, 0., 1.);
  vec3 c = v < .5 ? mix(uLow, uMid, v * 2.) : mix(uMid, uHigh, v * 2. - 1.);
  // Premultiplied. Alpha 0 adds light (dark page); alpha 1 lays down ink (orange page).
  gl_FragColor = vec4(c * a, a * mix(.12, 1., uTone));
}`
