// WebGL 1: the Notre Vision background. A field crossed by slow silk in the logo's colours (theme.ts): light on a dark
// base, or ink on paper. Scroll progress moves the view forward and shifts the silk from the first tint to the third;
// near the end a glow gathers at the centre, behind the GANP mark. The pointer shifts the layers in depth.
import type { SilkColours } from './theme';


const VERT = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform float uTime;
uniform float uProgress;
uniform vec2 uPointer;
uniform vec3 uBase, uTintA, uTintB, uTintC, uGlow;
uniform float uInk; // 1: ink on paper; 0: light on a dark base

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(13.7, 8.4); a *= 0.5; }
  return v;
}

void main() {
  vec2 p = vUv - 0.5;
  p.x *= uResolution.x / uResolution.y;
  float t = uTime * 0.035;
  float prog = uProgress;

  // Travel forward: the field slowly zooms in as the visitor scrolls
  float zoom = mix(1.0, 0.45, prog);
  vec2 far = p * zoom * 2.0 + uPointer * 0.025;
  vec2 near = p * zoom * 2.0 + uPointer * 0.06;

  vec2 warp = vec2(fbm(far * 1.2 + vec2(t, -t) + prog * 1.6), fbm(far * 1.2 + vec2(-t, t * 0.7) + 5.2 - prog * 1.2));
  float field = fbm(near * 1.5 + warp * 1.9 + vec2(0.0, prog * 0.8));

  vec3 tint = mix(uTintA, uTintB, smoothstep(0.25, 0.6, prog));
  tint = mix(tint, uTintC, smoothstep(0.6, 0.95, prog));

  float light = pow(smoothstep(0.3, 0.9, field), 1.5);
  // Fine silk threads following the field
  float threads = pow(1.0 - abs(sin((field + warp.y * 0.45) * 21.0)), 10.0) * smoothstep(0.3, 0.8, field);
  // The glow gathering at the centre near the end
  float glow = exp(-length(p) * 3.2) * smoothstep(0.55, 0.95, prog);
  float edge = smoothstep(0.35, 1.1, length(p));

  vec3 col;
  if (uInk > 0.5) {
    // Ink on paper: the silk is printed in the tint, fading to bare paper at the edges
    col = mix(uBase, tint, clamp(light * 0.5 + threads * 0.22, 0.0, 0.62) * (1.0 - 0.55 * edge));
    col = mix(col, uGlow, glow * 0.4);
  } else {
    col = uBase;
    col += tint * light * 0.9;
    col += mix(tint, vec3(1.0), 0.35) * threads * 0.3;
    col += uGlow * glow * 0.75;
    col *= 1.0 - 0.6 * edge; // vignette
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export class SilkRenderer {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  buffer: WebGLBuffer;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uProgress: WebGLUniformLocation | null;
  uPointer: WebGLUniformLocation | null;

  constructor(canvas: HTMLCanvasElement, colours: SilkColours) {
    this.canvas = canvas;
    // preserveDrawingBuffer: the glass cards copy this canvas every frame
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
    this.program = program;
    gl.useProgram(program);

    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.uRes = gl.getUniformLocation(program, 'uResolution');
    this.uTime = gl.getUniformLocation(program, 'uTime');
    this.uProgress = gl.getUniformLocation(program, 'uProgress');
    this.uPointer = gl.getUniformLocation(program, 'uPointer');
    const set3 = (name: string, v: number[]) => gl.uniform3fv(gl.getUniformLocation(program, name), v);
    set3('uBase', colours.base);
    set3('uTintA', colours.tints[0]);
    set3('uTintB', colours.tints[1]);
    set3('uTintC', colours.tints[2]);
    set3('uGlow', colours.glow);
    gl.uniform1f(gl.getUniformLocation(program, 'uInk'), colours.ink);
  }

  // Drawing buffer = CSS size x min(devicePixelRatio, 2) (1.5 on phones, to keep the shader light)
  resize(maxDpr: number) {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.round(r.width * dpr);
    const h = Math.round(r.height * dpr);
    if (w && h && (this.canvas.width !== w || this.canvas.height !== h)) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return w > 0 && h > 0;
  }

  draw(time: number, progress: number, px: number, py: number) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uTime, time);
    gl.uniform1f(this.uProgress, progress);
    gl.uniform2f(this.uPointer, px, py);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
