export const vertex = /* glsl */ `
uniform sampler2DArray uForms;
uniform ivec2 uGrid;
uniform int uLayerA, uLayerB, uKindA, uKindB;
uniform vec3 uPosA, uPosB, uPointer;
uniform mat3 uRotA, uRotB;
uniform float uScaleA, uScaleB, uDimA, uDimB, uMix, uIntro, uTime, uTone, uDpr, uFocus, uEnergy, uFade;
uniform vec4 uPulse; // xy, age, strength
attribute vec4 aSeed;
varying float vValue, vAlpha, vGlyph, vHot;
varying vec2 vCell;

mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
// 0..1..0 once per beat, for the part whose turn it is
float beat(float t, float i, float n) {
  float x = mod(t - i, n);
  return smoothstep(0., .22, x) * (1. - smoothstep(.85, 1.15, x));
}

// The service figures. Every point knows which part it belongs to, so the
// parts can work: hot (0..1) marks what is live, drawn in cream.
vec3 work(int kind, int part, vec3 p, inout float val, out float hot) {
  float t = uTime;
  hot = 0.;
  if (kind == 5) { // browser: a cursor clicks through the cards
    float c = t * .62;
    if (part >= 3 && part <= 5) {
      float on = beat(c, float(part - 3), 3.);
      p.z += on * .42; p.y += on * .1;
      hot = on;
    } else if (part == 1) {
      float s = fract(t * .28) * 3.4 - 2.2;
      hot = 1. - smoothstep(.0, .2, abs(p.x + p.y * .5 - s));
      p.z += hot * .1;
    } else if (part == 2) { // text types itself out
      float row = floor((.47 - p.y) / .13);
      float k = t < .01 ? 1. : smoothstep(0., .5, mod(t * .3 + 1.2 - row * .12, 1.6));
      p.x = .38 + (p.x - .38) * k;
    } else if (part == 6) {
      float i = floor(c), k = smoothstep(.7, 1., fract(c));
      p.x += mix(mod(i, 3.), mod(i + 1., 3.), k) * .77 - .55;
      float tap = 1. - smoothstep(0., .12, abs(fract(c) - .1));
      p.y += -.34 + sin(k * 3.14159) * .3; p.z += .85 - tap * .2;
      val = uTone; // dark on the cream card, green on the night page
    }
  } else if (kind == 6) { // phone: the feed scrolls, notifications pop
    if (part == 1) {
      float s = t * .3; s = floor(s) + smoothstep(.45, 1., fract(s));
      p.y = -.72 + mod(p.y + .72 + s * .5, 1.5);
      float edge = smoothstep(-.72, -.6, p.y) * (1. - smoothstep(.68, .78, p.y));
      val *= edge;
    } else if (part == 2 || part == 3) {
      float x = mod(t * .45 + (part == 2 ? .5 : 1.5), 2.);
      float up = smoothstep(0., .16, x) * (1. - smoothstep(1.55, 1.75, x));
      up += sin(clamp(x / .5, 0., 1.) * 3.14159) * .16 * up;
      vec3 home = part == 2 ? vec3(.3, .55, .1) : vec3(-.3, -.3, .1);
      p = home + (p - home) * up;
      hot = up;
    } else if (part == 4) hot = 1.;
  } else if (kind == 7) { // database: drives spin against each other, data climbs through
    if (part >= 1 && part <= 3) {
      float i = float(part - 1), dir = mod(i, 2.) * 2. - 1.;
      p.y += (i - 1.) * (.09 + .09 * sin(t * .9));
      p.xz = turn(dir * (t * .7 + sin(t * .9 + i) * .5)) * p.xz;
      float a = atan(p.z, p.x);
      hot = pow(.5 + .5 * cos(a - t * 2.6 * dir + i * 2.), 14.) * step(.62, length(p.xz));
      val += beat(t * .8, 2. - i, 3.) * .3;
    } else if (part == 4 || part == 5) {
      p.xz = turn((part == 4 ? 1. : -1.) * t * 1.1) * p.xz;
      p.y += sin(atan(p.z, p.x) * 2. + t) * .08;
      hot = step(.9, val);
    } else if (part == 6) {
      p.y = -1.05 + mod(p.y + 1.05 + t * .55, 2.1);
      hot = 1.;
    }
  } else { // hub: signals run from the core out to every node
    float r = length(p), k = fract(t * .55);
    if (part == 1) {
      float w = 1. - smoothstep(0., .16, abs(r - .25 - k * .85));
      hot = w; p *= 1. + w * .02;
    } else if (part == 2) {
      float hit = exp(-6. * fract(k - .88)) * step(.01, t);
      vec3 c = normalize(p);
      p += c * hit * .1; hot = hit;
    } else if (part == 3) {
      p *= 1. + .28 * exp(-7. * k) * step(.01, t) + .03 * sin(p.y * 30. + t * 4.);
      hot = .75;
    } else if (part == 5) {
      p.xy = turn(t * .9) * p.xy; p.yz = turn(t * .6) * p.yz;
    } else if (part == 6) {
      p.xy = turn(-t * .7) * p.xy; p.xz = turn(t * .8) * p.xz;
    }
  }
  return p;
}

vec3 place(int layer, int kind, vec3 pos, float scale, mat3 rot, out float val, out float hot) {
  hot = 0.;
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
  } else if (kind >= 5) {
    int part = int(floor(val / 2.));
    val -= float(part) * 2.;
    p = work(kind, part, p, val, hot);
    // Faint values vanish on orange, so ink starts well down the ramp
    if (val > .02) val = mix(val, .38 + val * .62, uTone);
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
  float va, vb, ha, hb;
  vec3 a = place(uLayerA, uKindA, uPosA, uScaleA, uRotA, va, ha);
  vec3 b = place(uLayerB, uKindB, uPosB, uScaleB, uRotB, vb, hb);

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

  // Each point is either cream or ink: blending the two turns grey
  vHot = step(fract(aSeed.y * 7.3) * .9 + .05, mix(ha, hb, m));
  float bold = mix(uKindA >= 5 ? 1. : 0., uKindB >= 5 ? 1. : 0., m);
  vValue = mix(va, vb, m) + shock * .4 + f * .25;
  bool photo = (uKindA == 4 && m < .5) || (uKindB == 4 && m > .5);
  vGlyph = aSeed.w > .955 && !photo ? 1. : 0.;
  vCell = floor(vec2(fract(aSeed.x * 91.7), fract(aSeed.z * 57.3)) * 8.);

  float scale = mix(uScaleA, uScaleB, m);
  float px = vGlyph > .5 ? 9. + aSeed.z * 9. : (1.35 + aSeed.z * 1.1) * clamp(scale * .55, .85, 1.7);
  px *= 1. + bold * (.3 + vHot * .35);
  if (vGlyph > .5) px *= mix(1., clamp(scale * .45, .5, 1.), bold);
  gl_PointSize = px * uDpr * 10. / -mv.z;

  float twinkle = .82 + .18 * sin(uTime * 1.6 + aSeed.x * 60.);
  vAlpha = mix(uDimA, uDimB, m) * twinkle * mix(.35, 1., k) * uFade * smoothstep(1., 4., -mv.z);
  if (photo) vAlpha *= .25 + vValue * .9;
}`

export const fragment = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uLow, uMid, uHigh;
uniform float uTone;
varying float vValue, vAlpha, vGlyph, vHot;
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
  c = mix(c, vec3(1., .96, .88), clamp(vHot, 0., 1.));
  // Premultiplied. Alpha 0 adds light (dark page); alpha 1 lays down ink (orange page).
  gl_FragColor = vec4(c * a, a * mix(.12, 1., uTone));
}`
