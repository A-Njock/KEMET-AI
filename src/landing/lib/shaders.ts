// GLSL for the GANP landing scene (Scene.tsx), adapted from the Moorline template: the tree is now the GANP logo and
// every point carries the colour of the logo pixel it came from (aColor). No tone mapping or colour conversion runs
// on any of it: the composer's last pass is a plain ShaderMaterial, so these colours reach the screen as written.
//
// Palette taken from the logo: slate-teal (0.17, 0.37, 0.44), plum (0.42, 0.32, 0.49), rose (0.85, 0.45, 0.49),
// peach (0.85, 0.63, 0.49).

// The logo: sphere → logo with the intro, logo → cube with the scroll; a faint shimmer; points flee the pointer
export const treeVertex = /* glsl */ `
attribute float aSize, aPhase;
attribute vec3 aTarget, aSphere, aColor;
uniform float uTime, uPixelRatio, uMorph, uIntro, uHover;
uniform vec2 uPointer, uResolution;
varying float vGlow, vDepth;
varying vec3 vColor;

void main() {
  float m = smoothstep(0.0, 1.0, uMorph), intro = smoothstep(0.0, 1.0, uIntro);
  vec3 p = mix(mix(aSphere, position, intro), aTarget, m);
  // The logo is a rigid structure: only a faint shimmer, strongest while the sphere is still forming
  float loose = 1.0 - intro * 0.75;
  p.x += sin(uTime * 0.75 + p.y * 1.65 + aPhase) * 0.02 * loose;
  p.z += sin(uTime * 0.55 + aPhase) * 0.02 * (1.0 - m) * loose;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  // Pointer repulsion, in CSS px: a soft ring around the pointer pushes points outward
  vec2 screen = (gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uResolution;
  vec2 delta = screen - uPointer;
  float dist = length(delta);
  float radius = mix(170.0, 200.0, m);
  float ramp = clamp(1.0 - dist / radius, 0.0, 1.0);
  ramp = ramp * ramp * (3.0 - 2.0 * ramp);
  ramp = pow(max(ramp, 0.0001), mix(1.2, 0.8, m));
  float softCore = mix(mix(0.3, 0.7, m), 1.0, smoothstep(0.0, radius * 0.34, dist));
  float repel = ramp * softCore * uHover * intro;
  gl_Position.xy += normalize(delta + vec2(0.001)) * repel * mix(0.056, 0.072, m) * gl_Position.w;

  vDepth = clamp((-mv.z - 8.0) / 14.0, 0.0, 1.0);
  gl_PointSize = aSize * mix(1.28, 0.72, vDepth) * uPixelRatio * (27.0 / -mv.z) * (1.0 + repel * mix(0.07, 0.22, m));
  vGlow = 0.62 + 0.38 * sin(aPhase + uTime * 1.4);
}`;

// Each point keeps its logo colour: depth only dims it, the bright core lifts it without changing its hue
export const treeFragment = /* glsl */ `
uniform float uGain;
varying float vGlow, vDepth;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float c = smoothstep(0.19, 0.0, d), h = smoothstep(0.5, 0.08, d);
  vec3 col = vColor * mix(1.0, 0.62, vDepth);
  col = mix(col, min(vColor * 1.35 + 0.04, vec3(1.0)), c * 0.5);
  gl_FragColor = vec4(col, (c + h * 0.38) * vGlow * mix(1.0, 0.48, vDepth) * uGain);
}`;

// The reflection: the same points mirrored under the water line, squashed and broken into wavering bands
export const reflectionVertex = /* glsl */ `
attribute float aSize, aPhase;
attribute vec3 aTarget, aSphere, aColor;
uniform float uTime, uMorph, uPixelRatio, uIntro;
varying float vFade, vGlint, vMorph;
varying vec3 vColor;

void main() {
  float m = smoothstep(0.0, 1.0, uMorph);
  vMorph = m;
  float intro = smoothstep(0.0, 1.0, uIntro);
  vec3 p = mix(mix(aSphere, position, intro), aTarget, m);
  p.x += sin(uTime * 0.75 + p.y * 1.65 + aPhase) * 0.018;
  vColor = aColor;
  vec4 world = modelMatrix * vec4(p, 1.0);
  float waterY = -0.58;
  float h = max(0.0, world.y - waterY);
  world.y = waterY - h * 0.66;
  float breakup = sin(h * 7.5 + world.x * 1.7 - uTime * 1.4 + aPhase) * (0.025 + h * 0.018) * mix(1.0, 1.55, m);
  world.x += breakup + sin(world.z * 3.0 + uTime * 0.55) * h * 0.012;
  world.z += cos(world.x * 2.2 - uTime * 0.38 + aPhase) * h * 0.008;
  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  float fade = exp(-h * 0.22) * (1.0 - smoothstep(8.0, 11.0, h));
  float bands = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(h * 8.0 - uTime * 1.3 + aPhase * 0.15), 3.0);
  vFade = fade * bands;
  vGlint = 0.55 + 0.45 * sin(aPhase + uTime * 0.62);
  gl_PointSize = aSize * mix(0.78, 1.416, m) * (0.85 + vGlint * 0.2) * uPixelRatio * (26.0 / -mv.z);
}`;

export const reflectionFragment = /* glsl */ `
uniform float uGain;
varying float vFade, vGlint, vMorph;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = smoothstep(mix(0.2, 0.11, vMorph), 0.0, d), halo = smoothstep(0.5, mix(0.055, 0.015, vMorph), d);
  vec3 treeCol = vColor * mix(0.5, 0.95, core + vGlint * 0.2);
  vec3 cubeCol = vColor * mix(0.4, 0.75, halo);
  vec3 col = mix(treeCol, cubeCol, vMorph);
  float a = (core * mix(1.0, 0.28, vMorph) + halo * mix(0.38, 0.82, vMorph)) * vFade * mix(0.5, 0.27, vMorph);
  gl_FragColor = vec4(col, a * uGain);
}`;

// The water: a plane with rings spreading from the logo, a specular glint and a moving shimmer
export const waterVertex = /* glsl */ `
uniform float uTime;
varying vec3 vP;
varying float vH;

float wave(vec2 p) {
  float r = length(p);
  return sin(r * 3.1 - uTime * 1.8) * 0.12 * exp(-r * 0.065) + sin(p.x * 1.35 + uTime * 0.7) * 0.045
    + sin(p.y * 1.8 - uTime * 0.55) * 0.035;
}

void main() {
  vec3 p = position;
  float h = wave(p.xz);
  p.y += h;
  vP = p;
  vH = h;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

export const waterFragment = /* glsl */ `
uniform float uTime;
varying vec3 vP;
varying float vH;

void main() {
  float e = 0.06;
  float hx = sin(length(vP.xz + vec2(e, 0.0)) * 3.1 - uTime * 1.8) * 0.12;
  float hz = sin(length(vP.xz + vec2(0.0, e)) * 3.1 - uTime * 1.8) * 0.12;
  vec3 n = normalize(vec3(vH - hx, e, vH - hz));
  vec3 l = normalize(vec3(-0.35, 1.0, 0.25));
  float spec = pow(max(dot(reflect(-l, n), normalize(vec3(0.0, 1.0, 0.6))), 0.0), 36.0);
  float wave = 0.5 + 0.5 * sin(length(vP.xz) * 4.0 - uTime * 1.7);
  float rings = pow(wave, 14.4);
  float halo = pow(wave, 5.5);
  float fade = exp(-length(vP.xz) * 0.1);
  float shimmer = pow(max(0.0, sin(vP.x * 2.8 + uTime * 0.85) * cos(vP.z * 4.2 - uTime * 0.62)), 18.0) * fade;
  // The logo's gradient across the water: slate-teal on the left, rose on the right
  vec3 tint = mix(vec3(0.17, 0.37, 0.44), vec3(0.85, 0.45, 0.49), smoothstep(-9.0, 9.0, vP.x));
  vec3 col = mix(vec3(0.03, 0.07, 0.2), tint * 0.75, rings * 0.5 + spec); // site navy, a touch darker
  col += tint * (shimmer * 0.3 + spec * 0.24 + halo * fade * 0.045);
  gl_FragColor = vec4(col, 0.48 + fade * 0.18 + rings * 0.11 + halo * fade * 0.025 + shimmer * 0.13);
}`;

// Ripple sparks: six rings of points riding outward on the water, born at the logo, dissolving at the edge
export const rippleVertex = /* glsl */ `
attribute float aAngle, aBand, aJitter, aSize, aPhase;
uniform float uTime, uPixelRatio;
varying float vAlpha, vSpark;
varying vec3 vTint;

void main() {
  float cycle = mod(aBand * 2.25 + uTime * 0.48, 13.5);
  float r = 0.7 + cycle + aJitter;
  float angle = aAngle + sin(uTime * 0.12 + aPhase) * 0.012;
  vec3 p = vec3(cos(angle) * r, -0.51, sin(angle) * r);
  p.y += sin(r * 3.1 - uTime * 1.8) * 0.105 * exp(-r * 0.06);
  float flick = 0.68 + 0.32 * sin(aPhase + uTime * 0.75);
  vAlpha = smoothstep(0.3, 1.6, cycle) * (1.0 - smoothstep(9.5, 13.5, cycle)) * flick;
  vSpark = pow(flick, 3.0);
  vTint = mix(vec3(0.17, 0.37, 0.44), vec3(0.85, 0.45, 0.49), smoothstep(-7.0, 7.0, p.x));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * (1.0 + vSpark * 0.32) * uPixelRatio * (25.0 / -mv.z);
}`;

export const rippleFragment = /* glsl */ `
varying float vAlpha, vSpark;
varying vec3 vTint;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = smoothstep(0.18, 0.0, d), halo = smoothstep(0.5, 0.06, d);
  vec3 col = mix(vTint * 0.55, min(vTint * 1.4 + 0.05, vec3(1.0)), core + vSpark * 0.2);
  gl_FragColor = vec4(col, (core + halo * 0.38) * vAlpha * 0.72);
}`;

// Shared by the flat planes behind the logo
export const planeVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// A soft plum glow behind the logo
export const atmosphereFragment = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * vec2(1.1, 1.45);
  float radial = exp(-dot(p, p) * 8.0);
  float mist = 0.86 + 0.14 * sin(uTime * 0.18 + vUv.y * 5.0);
  gl_FragColor = vec4(0.42, 0.32, 0.49, radial * mist * 0.16);
}`;

// A faint rose light shaft behind the logo
export const beamFragment = /* glsl */ `
varying vec2 vUv;
void main() {
  float x = abs(vUv.x - 0.5) * 2.0;
  float shaft = pow(max(0.0, 1.0 - x), 4.0) * sin(vUv.y * 3.14159);
  gl_FragColor = vec4(0.85, 0.45, 0.49, shaft * 0.045);
}`;

// Stars: white, twinkling
export const starVertex = /* glsl */ `
attribute float aSize, aPhase;
uniform float uTime, uPixelRatio;
uniform vec2 uLogo; // the logo's centre on screen, in clip space
uniform float uAspect;
uniform float uFalloff; // 1: stars fade out the farther they are from the logo
varying float vGlow;
void main() {
  float twinkle = 0.5 + 0.5 * sin(aPhase + uTime * 0.34);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * 1.85 * (0.86 + twinkle * 0.3) * uPixelRatio * (28.0 / -mv.z);
  vGlow = 0.42 + 0.58 * twinkle;
  // Measured in units of the screen's shorter side, so a tall phone fades as soon as a wide screen does
  vec2 fromLogo = (gl_Position.xy / gl_Position.w - uLogo) * vec2(uAspect, 1.0) / min(uAspect, 1.0);
  vGlow *= mix(1.0, 1.0 - smoothstep(0.25, 1.15, length(fromLogo)), uFalloff);
}`;

export const starFragment = /* glsl */ `
varying float vGlow;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = smoothstep(0.22, 0.0, d), halo = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vec3(1.0), (core + halo * 0.68) * vGlow);
}`;

// Bokeh: a few big, very faint peach discs in front of everything
export const bokehVertex = /* glsl */ `
attribute float aSize, aPhase;
uniform float uTime, uPixelRatio;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.11 + aPhase) * 0.35;
  p.y += cos(uTime * 0.08 + aPhase) * 0.2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPixelRatio * (18.0 / -mv.z);
  vAlpha = 0.035 + 0.025 * sin(uTime * 0.17 + aPhase);
}`;

export const bokehFragment = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(0.85, 0.55, 0.52, smoothstep(0.5, 0.05, d) * vAlpha);
}`;

// Post: a chromatic fringe (teal / rose) that grows toward the edges (stronger mid-morph)
export const aberrationFragment = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uStrength;
uniform float uLight; // 1: print the scene as ink on paper
uniform vec3 uPaper;
uniform vec3 uNight; // the dark background the scene is rendered on
uniform vec3 uInk;
uniform float uMono; // 1: print everything in uInk instead of each pixel's own hue
uniform float uDepth; // with uMono 0: brightness of each pixel's own hue
uniform vec3 uPaperLow; // the water: a touch deeper than the paper
uniform vec3 uPaperHigh; // the sky: a touch lighter
uniform float uHorizon; // the waterline's height on screen (uv, 0 at the bottom)
varying vec2 vUv;

void main() {
  vec2 center = vUv - 0.5;
  float radial = pow(clamp(length(center) * 1.75, 0.0, 1.0), 1.2);
  vec2 dir = length(center) > 0.0001 ? normalize(center) : vec2(0.0);
  vec2 offset = dir * (uStrength * radial) / uResolution;
  vec3 base = texture2D(tDiffuse, vUv).rgb;
  float plusLum = dot(texture2D(tDiffuse, vUv + offset).rgb, vec3(0.299, 0.587, 0.114));
  float minusLum = dot(texture2D(tDiffuse, vUv - offset).rgb, vec3(0.299, 0.587, 0.114));
  float edge = abs(plusLum - minusLum);
  vec3 fringe = mix(vec3(0.1, 0.45, 0.6), vec3(0.95, 0.3, 0.42), step(minusLum, plusLum));
  vec3 color = base + fringe * edge * 1.65;
  color.g = max(0.0, color.g - edge * 0.72);
  if (uLight > 0.5) {
    // How far the pixel rises above the night: empty sky is 0, the brightest particles about 1
    vec3 lift = max(color - uNight, vec3(0.0));
    float glow = max(max(lift.r, lift.g), lift.b);
    // Its own hue, deepened into ink
    vec3 ink = uMono > 0.5 ? uInk : lift / max(glow, 0.0001) * uDepth;
    // Water below the waterline, easing into a lighter sky above it
    vec3 paper = mix(uPaperLow, uPaper, smoothstep(uHorizon - 0.05, uHorizon + 0.03, vUv.y));
    paper = mix(paper, uPaperHigh, smoothstep(uHorizon, 1.0, vUv.y));
    color = mix(paper, ink, smoothstep(0.06, 0.5, glow)); // faint stars fade into the paper
  }
  gl_FragColor = vec4(color, 1.0);
}`;
