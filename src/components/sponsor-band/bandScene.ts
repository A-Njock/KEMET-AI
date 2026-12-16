import * as THREE from 'three';
import { cardFrag, cardVert } from './shaders';
import { sponsorTexture, type BandSponsor } from './cardTexture';

const { clamp } = THREE.MathUtils;
const FOV = 20;
const CARD_RATIO = 2.6;               // card width over height: about two of the earlier cards side by side
const mod = (a: number, n: number) => ((a % n) + n) % n;
const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));

type CardMaterial = THREE.ShaderMaterial & {
  uniforms: { uTex: { value: THREE.Texture | null }; uBlur: { value: number }; uTime: { value: number };
              uSeed: { value: number }; uOpacity: { value: number } };
};

export interface BandOptions {
  sponsors: BandSponsor[];
  photoUrl: (photo: string) => string;
  rotateSeconds: number;              // time each company holds the spot before the next arrives
  reducedMotion: boolean;
  onSpot: (index: number | null, hovered: boolean) => void;
}

export interface Band {
  destroy: () => void;
}

/** The Walking Gallery strip: sponsor cards drift past. The half-body figure is a picture laid over it by the page. */
export function createBand(stage: HTMLElement, canvas: HTMLCanvasElement, o: BandOptions): Band {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);

  const n = o.sponsors.length;
  const textures = o.sponsors.map((s) => sponsorTexture(s, o.photoUrl(s.photo)));
  const geo = new THREE.PlaneGeometry(1, 1);
  const pool: THREE.Mesh<THREE.PlaneGeometry, CardMaterial>[] = [];

  const L = { W: 1, H: 1, m: 12, cw: 1, ch: 1, gap: 1, gb: 1, charH: 1, pitch: 1, d: 1, cz: 1, k: 1, spotX: 1, pool: 0 };
  function layout() {
    L.W = Math.max(280, stage.clientWidth);
    L.H = Math.max(60, stage.clientHeight);
    L.charH = L.H * 0.92;
    L.ch = L.H * 0.86;                            // tall cards, filling the strip (its own size is set by the page)
    L.cw = L.ch * CARD_RATIO;
    L.gap = L.cw * 0.1;
    L.gb = L.H * 0.04;
    L.pitch = L.cw + L.gap;
    L.d = L.H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    L.cz = L.H * 0.9;
    L.k = (L.d - L.cz) / L.d;
    L.spotX = L.W * 0.36;                         // the card whose details are shown
    renderer.setSize(L.W, L.H, false);
    camera.aspect = L.W / L.H;
    camera.position.set(0, 0, L.d);
    camera.far = L.d * 3;
    camera.updateProjectionMatrix();
    const need = Math.ceil(L.W / L.pitch) + 2;
    while (pool.length < need) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: cardVert, fragmentShader: cardFrag, transparent: true,
        uniforms: { uTex: { value: null }, uBlur: { value: 0 }, uTime: { value: 0 }, uSeed: { value: 0 }, uOpacity: { value: 1 } },
      }) as CardMaterial;
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
      pool.push(mesh);
    }
    pool.forEach((m, i) => (m.visible = i < need));
    L.pool = need;
  }

  /* state */
  const st = { offset: 0, v: 0, sv: 0, blur: 0, px: -1, py: -1, inside: false, pinned: null as number | null,
               pinnedUntil: 0, spot: -1, hovered: false, dragging: false };
  const cardLeft = (k: number) => L.m + k * L.pitch - st.offset;
  const driftSpeed = () => (o.reducedMotion ? 0 : Math.max(13, L.pitch / Math.max(8, o.rotateSeconds)));
  function hitCard(x: number, y: number): number | null {
    if (y < L.H - L.gb - L.ch || y > L.H - L.gb) return null;
    const k = Math.floor((x - L.m + st.offset) / L.pitch);
    return x - cardLeft(k) <= L.cw ? k : null;
  }

  /* input */
  const rect = () => stage.getBoundingClientRect();
  const onMove = (e: PointerEvent) => {
    const r = rect();
    st.px = e.clientX - r.left; st.py = e.clientY - r.top; st.inside = true;
    if (st.dragging) {
      const dx = e.movementX;
      st.offset -= dx;
      st.sv = clamp(-dx * 60, -2600, 2600);
    }
  };
  const onLeave = () => { st.inside = false; st.dragging = false; };
  const onDown = (e: PointerEvent) => {
    st.dragging = e.pointerType !== 'mouse' || e.buttons === 1;
    const r = rect();
    const k = hitCard(e.clientX - r.left, e.clientY - r.top);
    if (e.pointerType !== 'mouse') {
      st.pinned = k;                              // a tap holds a company for a few seconds on touch screens
      st.pinnedUntil = performance.now() + 7000;
    }
  };
  const onUp = () => { st.dragging = false; };
  const onWheel = (e: WheelEvent) => {            // only a sideways gesture moves the gallery; the page keeps its scroll
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      st.sv = clamp(st.sv + e.deltaX * 9, -2600, 2600);
    }
  };
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerleave', onLeave);
  stage.addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp);
  stage.addEventListener('wheel', onWheel, { passive: false });
  const resizer = new ResizeObserver(layout);
  resizer.observe(stage);
  layout();

  /* loop */
  const clock = new THREE.Clock();
  let raf = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const now = performance.now();
    const time = clock.elapsedTime;
    if (st.pinned != null && now > st.pinnedUntil) st.pinned = null;

    st.sv *= Math.exp(-3.2 * dt);
    const moving = Math.abs(st.sv) > 70;
    const hoverK = st.inside && !st.dragging ? hitCard(st.px, st.py) : null;
    const hold = st.pinned ?? hoverK;
    st.v = damp(st.v, hold != null && !moving ? 0 : driftSpeed(), 4, dt);
    st.offset += (st.v + st.sv) * dt;
    st.blur = damp(st.blur, clamp(st.sv / 2600, -1, 1) * 0.3, 9, dt);

    // which card is in the spot (or held) decides the details shown above the band
    const spotK = hold ?? Math.floor((L.spotX - L.m + st.offset) / L.pitch);
    const spotIndex = n ? mod(spotK, n) : -1;
    if (spotIndex !== st.spot || (hold != null) !== st.hovered) {
      st.spot = spotIndex;
      st.hovered = hold != null;
      o.onSpot(n ? spotIndex : null, st.hovered);
    }

    const kStart = Math.ceil((st.offset - L.m - L.cw) / L.pitch);
    const cy = -L.H / 2 + L.gb + L.ch / 2;
    for (let i = 0; i < L.pool; i++) {
      const k = kStart + i;
      const mesh = pool[i];
      const u = mesh.material.uniforms;
      u.uTex.value = n ? textures[mod(k, n)] : null;
      u.uSeed.value = mod(k, 97) * 0.618;
      u.uTime.value = time;
      u.uBlur.value = st.blur;
      const target = k === spotK ? 1 : 0.62;
      u.uOpacity.value = damp(u.uOpacity.value, target, 8, dt);
      mesh.position.set(cardLeft(k) + L.cw / 2 - L.W / 2, cy, 0);
      mesh.scale.set(L.cw, L.ch, 1);
    }

    renderer.render(scene, camera);
  }
  tick();

  return {
    destroy: () => {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('wheel', onWheel);
      removeEventListener('pointerup', onUp);
      textures.forEach((t) => t.dispose());
      geo.dispose();
      pool.forEach((m) => m.material.dispose());
      renderer.dispose();
    },
  };
}
