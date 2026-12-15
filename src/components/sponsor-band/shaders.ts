// Sponsor cards: a plain quad and a fragment shader that smears regions of the image along x
// (regional motion blur), taken from the Walking Gallery scene.
export const cardVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const cardFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex; uniform float uBlur, uTime, uSeed, uOpacity;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  void main(){
    float n = noise(vec2(vUv.x * 1.5 + uSeed * 7.3 + uTime * 0.45, vUv.y * 4.2 + uSeed * 3.1));
    n = n * 0.68 + 0.32 * noise(vec2(vUv.x * 3.6 - uTime * 0.25, vUv.y * 10.0 + uSeed));
    float region = smoothstep(0.36, 0.62, n);
    float b = uBlur * (0.08 + 0.92 * region);
    float jitter = hash(gl_FragCoord.xy + uTime) / 30.0;
    vec3 acc = vec3(0.0); float tw = 0.0;
    for (int i = 0; i < 30; i++) {
      float t = float(i) / 29.0 + jitter;
      float w = 1.0 - t * 0.75;
      vec2 uv = vec2(clamp(vUv.x + b * t, 0.0, 1.0), vUv.y);
      acc += texture2D(uTex, uv).rgb * w; tw += w;
    }
    gl_FragColor = vec4(acc / tw, uOpacity);
  }`;
