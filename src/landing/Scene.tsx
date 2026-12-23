import { useEffect, useRef, type MutableRefObject } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene as ThreeScene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { buildLogo } from "./lib/logo";
import { clamp01, mulberry32, smoothstep } from "./lib/random";
import type { Store } from "./lib/store";
import * as glsl from "./lib/shaders";
import styles from "./Scene.module.css";
import { INK, INK_DEPTH, LANDING_THEME, PAPER, PAPER_HIGH, PAPER_LOW } from "./theme";

const BG = 0x0c1b4a; // the site navy
const DEEP = 0x081233; // the water between the rings: the navy, a touch darker
const MAX_PIXEL_RATIO = 1.75;
const SMALL_SCREEN = 700; // fewer logo points below this width (CSS px), decided once at mount
const INTRO_SECONDS = 2.4; // sphere → logo
const GAIN = 1.0; // brightness of each logo point: low enough that overlapping points keep the logo's hues
const CAMERA = { fov: 42, y: 3.1, z: 17, lookY: 3.3, sway: 0.11, bob: 0.045 };
// Narrow screens widen the field of view so HALF_WIDTH world units fit across, and aim lower so the logo sits above
// the copy and the cube between headline and cards. `narrow` runs 0 → 1 as the aspect goes from WIDE to PHONE.
const HALF_WIDTH = 5.6;
const WIDE_ASPECT = 1.1;
const PHONE_ASPECT = 0.5625;
const PHONE_LOOK = { logo: -0.4, cube: 4.6 };
const MORPH = { start: 0.54, length: 0.34 }; // scroll progress over which the logo becomes the cube
const LOGO_Y = -0.38; // the logo group's rest height; it rises CUBE_RISE as it becomes the cube and shrinks
const CUBE_RISE = 3.9;
const CUBE_SHRINK = 0.15;
const CUBE_SPIN = 0.108; // rad/s once the cube has formed
const FOLLOW_Y = 0.035; // rotation easing per 60 fps frame (y, then x and z)
const FOLLOW_XZ = 0.03;
const REDUCED_TIME = 2; // the moment the scene stands still at, with reduced motion
const LOGO_BASE = 0.12; // the logo's base in its group (logo.ts: LOGO_BASE)
const LOGO_H = 6.9; // the logo's height in world units (logo.ts: LOGO_H)
const LOGO_MID = 3.57; // the logo's vertical centre in its group (logo.ts: LOGO_BASE + LOGO_H / 2)

type Props = {
  store: MutableRefObject<Store>;
  onReady: () => void; // first frame drawn
  onIntroEnd: () => void; // the logo has formed (not called with reduced motion: Home reveals the page itself)
  // Set when the scene fills a panel of a page instead of the window: always the glowing version, on these colours
  // `space` is the element the logo is fitted into, wherever the layout puts it
  panel?: { night: number; deep: number; space?: () => Element | null };
};

export function Scene({ store, onReady, onIntroEnd, panel }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onIntroEnd });
  callbacks.current = { onReady, onIntroEnd };
  const night = panel?.night ?? BG;
  const deep = panel?.deep ?? DEEP;
  const inPanel = !!panel;
  const spaceRef = useRef(panel?.space);
  spaceRef.current = panel?.space;

  useEffect(() => {
    const root = rootRef.current!;
    const s = store.current;
    let disposed = false;
    let raf = 0;
    let cleanup: (() => void) | null = null;

    // StrictMode mounts twice: a fresh canvas per mount, so the second renderer never inherits the first one's context
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.setAttribute("aria-hidden", "true");
    root.prepend(canvas);

    // Without WebGL (or without the logo image) the page still loads: the preloader finishes and the copy shows
    function fallback(err: unknown) {
      console.error("Landing scene unavailable", err);
      callbacks.current.onReady();
      const id = window.setInterval(() => {
        if (performance.now() > s.introStart) (window.clearInterval(id), callbacks.current.onIntroEnd());
      }, 100);
      cleanup = () => window.clearInterval(id);
    }

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    } catch (err) {
      fallback(err);
      return () => (cleanup?.(), canvas.remove());
    }

    buildLogo(window.innerWidth < SMALL_SCREEN)
      .then((data) => {
        if (!disposed) cleanup = start(renderer, data);
      })
      .catch((err) => {
        if (!disposed) fallback(err);
      });

    function start(renderer: WebGLRenderer, data: Awaited<ReturnType<typeof buildLogo>>) {
      const light = LANDING_THEME === "light" && !inPanel;
      const dpr = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
      renderer.setPixelRatio(dpr);
      renderer.outputColorSpace = SRGBColorSpace;

      const scene = new ThreeScene();
      // Taken as written: the post pass does no colour conversion, so an sRGB hex would come out darker
      scene.background = new Color().setHex(night, LinearSRGBColorSpace);
      const camera = new PerspectiveCamera(CAMERA.fov, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, CAMERA.y, CAMERA.z);

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const aberration = new ShaderPass({
        uniforms: {
          tDiffuse: { value: null },
          uResolution: { value: new Vector2(window.innerWidth, window.innerHeight) },
          uStrength: { value: 2 },
          uLight: { value: light ? 1 : 0 },
          uPaper: { value: new Color().setHex(PAPER, LinearSRGBColorSpace) },
          uNight: { value: new Color().setHex(night, LinearSRGBColorSpace) },
          uInk: { value: new Color().setHex(INK ?? 0, LinearSRGBColorSpace) },
          uMono: { value: INK === null ? 0 : 1 },
          uDepth: { value: INK_DEPTH },
          uPaperLow: { value: new Color().setHex(PAPER_LOW, LinearSRGBColorSpace) },
          uPaperHigh: { value: new Color().setHex(PAPER_HIGH, LinearSRGBColorSpace) },
          uHorizon: { value: 0.3 },
        },
        vertexShader: glsl.planeVertex,
        fragmentShader: glsl.aberrationFragment,
      });
      composer.addPass(aberration);

      const disposables: { dispose(): void }[] = [];
      const material = (m: ShaderMaterial) => (disposables.push(m), m);
      const geometry = <T extends BufferGeometry>(g: T) => (disposables.push(g), g);
      const additive = { transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending } as const;

      // Uniforms shared by several materials
      const uTime = { value: 0 };
      const uMorph = { value: 0 };
      const uIntro = { value: s.reduced ? 1 : 0 };
      const uPixelRatio = { value: renderer.getPixelRatio() };
      const uPointer = { value: new Vector2(-1000, -1000) };
      const uResolution = { value: new Vector2(window.innerWidth, window.innerHeight) };
      const uHover = { value: 0 };
      const uGain = { value: GAIN };

      // The logo and its reflection share one geometry
      const logo = new Group();
      logo.position.y = LOGO_Y;
      scene.add(logo);
      const logoGeo = geometry(new BufferGeometry());
      logoGeo.setAttribute("position", new Float32BufferAttribute(data.position, 3));
      logoGeo.setAttribute("aTarget", new Float32BufferAttribute(data.target, 3));
      logoGeo.setAttribute("aSphere", new Float32BufferAttribute(data.sphere, 3));
      logoGeo.setAttribute("aColor", new Float32BufferAttribute(data.color, 3));
      logoGeo.setAttribute("aSize", new Float32BufferAttribute(data.size, 1));
      logoGeo.setAttribute("aPhase", new Float32BufferAttribute(data.phase, 1));
      const logoPoints = new Points(
        logoGeo,
        material(
          new ShaderMaterial({
            ...additive,
            uniforms: { uTime, uPixelRatio, uMorph, uIntro, uPointer, uResolution, uHover, uGain },
            vertexShader: glsl.treeVertex,
            fragmentShader: glsl.treeFragment,
          }),
        ),
      );
      logoPoints.renderOrder = 20;
      logoPoints.frustumCulled = false;
      logo.add(logoPoints);
      const reflection = new Points(
        logoGeo,
        material(
          new ShaderMaterial({
            ...additive,
            uniforms: { uTime, uMorph, uPixelRatio, uIntro, uGain },
            vertexShader: glsl.reflectionVertex,
            fragmentShader: glsl.reflectionFragment,
          }),
        ),
      );
      reflection.renderOrder = 4;
      reflection.frustumCulled = false;
      logo.add(reflection);

      // Water
      const water = new Mesh(
        geometry(new PlaneGeometry(42, 26, 220, 140).rotateX(-Math.PI / 2)),
        material(
          new ShaderMaterial({
            uniforms: { uTime, uDeep: { value: new Color().setHex(deep, LinearSRGBColorSpace) } },
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
            vertexShader: glsl.waterVertex,
            fragmentShader: glsl.waterFragment,
          }),
        ),
      );
      water.position.y = -0.66;
      water.renderOrder = 0;
      scene.add(water);

      const rnd = mulberry32(7);

      // Ripple sparks: 2100 points in six bands
      const RIPPLES = 2100;
      const rippleGeo = geometry(new BufferGeometry());
      const ripple = { angle: [] as number[], band: [] as number[], jitter: [] as number[], size: [] as number[], phase: [] as number[] };
      for (let i = 0; i < RIPPLES; i++) {
        ripple.angle.push(rnd() * Math.PI * 2);
        ripple.band.push(i % 6);
        ripple.jitter.push((rnd() - 0.5) * 0.42);
        ripple.size.push((0.75 + rnd() * 1.65) * 1.2);
        ripple.phase.push(rnd() * 20);
      }
      rippleGeo.setAttribute("position", new Float32BufferAttribute(new Float32Array(RIPPLES * 3), 3));
      rippleGeo.setAttribute("aAngle", new Float32BufferAttribute(ripple.angle, 1));
      rippleGeo.setAttribute("aBand", new Float32BufferAttribute(ripple.band, 1));
      rippleGeo.setAttribute("aJitter", new Float32BufferAttribute(ripple.jitter, 1));
      rippleGeo.setAttribute("aSize", new Float32BufferAttribute(ripple.size, 1));
      rippleGeo.setAttribute("aPhase", new Float32BufferAttribute(ripple.phase, 1));
      const ripples = new Points(
        rippleGeo,
        material(
          new ShaderMaterial({
            ...additive,
            depthTest: true,
            uniforms: { uTime, uPixelRatio },
            vertexShader: glsl.rippleVertex,
            fragmentShader: glsl.rippleFragment,
          }),
        ),
      );
      ripples.renderOrder = 3;
      ripples.frustumCulled = false;
      scene.add(ripples);

      // Glow and light shaft behind the logo
      const atmosphere = new Mesh(
        geometry(new PlaneGeometry(18, 12)),
        material(new ShaderMaterial({ ...additive, uniforms: { uTime }, vertexShader: glsl.planeVertex, fragmentShader: glsl.atmosphereFragment })),
      );
      atmosphere.position.set(0, 3.5, -3.5);
      atmosphere.renderOrder = -2;
      scene.add(atmosphere);
      const beam = new Mesh(
        geometry(new PlaneGeometry(4.5, 12)),
        material(new ShaderMaterial({ ...additive, vertexShader: glsl.planeVertex, fragmentShader: glsl.beamFragment })),
      );
      beam.position.set(0, 2.6, -2.8);
      beam.renderOrder = -1;
      scene.add(beam);

      // Stars: 950 in a wide box behind the scene
      const STARS = 950;
      const star = { pos: [] as number[], size: [] as number[], phase: [] as number[] };
      for (let i = 0; i < STARS; i++) {
        star.pos.push((rnd() - 0.5) * 34, 1 + rnd() * 16, -5 - rnd() * 13);
        star.size.push(0.45 + rnd() * 1.25);
        star.phase.push(rnd() * 20);
      }
      const starLogo = { value: new Vector2(0, 0.2) };
      const starAspect = { value: 1 };
      const starGeo = geometry(new BufferGeometry());
      starGeo.setAttribute("position", new Float32BufferAttribute(star.pos, 3));
      starGeo.setAttribute("aSize", new Float32BufferAttribute(star.size, 1));
      starGeo.setAttribute("aPhase", new Float32BufferAttribute(star.phase, 1));
      const stars = new Points(
        starGeo,
        material(
          new ShaderMaterial({
            ...additive,
            depthTest: true,
            uniforms: { uTime, uPixelRatio, uLogo: starLogo, uAspect: starAspect, uFalloff: { value: light ? 1 : 0 } },
            vertexShader: glsl.starVertex,
            fragmentShader: glsl.starFragment,
          }),
        ),
      );
      stars.renderOrder = 1;
      scene.add(stars);

      // Bokeh: 42 large faint discs in front
      const BOKEH = 42;
      const bokeh = { pos: [] as number[], size: [] as number[], phase: [] as number[] };
      for (let i = 0; i < BOKEH; i++) {
        bokeh.pos.push((rnd() - 0.5) * 24, -1 + rnd() * 11, 5 + rnd() * 4);
        bokeh.size.push(10 + rnd() * 24);
        bokeh.phase.push(rnd() * 20);
      }
      const bokehGeo = geometry(new BufferGeometry());
      bokehGeo.setAttribute("position", new Float32BufferAttribute(bokeh.pos, 3));
      bokehGeo.setAttribute("aSize", new Float32BufferAttribute(bokeh.size, 1));
      bokehGeo.setAttribute("aPhase", new Float32BufferAttribute(bokeh.phase, 1));
      const bokehPoints = new Points(
        bokehGeo,
        material(new ShaderMaterial({ ...additive, uniforms: { uTime, uPixelRatio }, vertexShader: glsl.bokehVertex, fragmentShader: glsl.bokehFragment })),
      );
      bokehPoints.renderOrder = 30;
      scene.add(bokehPoints);

      let narrow = 0;
      const logoMid = new Vector3();
      // Sized to the fixed root (the viewport without a classic scrollbar); CSS keeps the canvas at 100%
      function resize() {
        const w = root.clientWidth;
        const h = root.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        const tanHalf = Math.max(Math.tan((CAMERA.fov / 2) * (Math.PI / 180)), HALF_WIDTH / CAMERA.z / camera.aspect);
        camera.fov = 2 * Math.atan(tanHalf) * (180 / Math.PI);
        const space = spaceRef.current?.();
        if (space) {
          // Zoom until the logo is as tall as its space, then slide the picture so the logo sits in the middle of it
          const box = root.getBoundingClientRect();
          const r = space.getBoundingClientRect();
          const unit = Math.min(r.height / LOGO_H, r.width / (LOGO_H * 1.3)); // px per world unit at the logo
          camera.fov = 2 * Math.atan(h / (2 * CAMERA.z * unit)) * (180 / Math.PI);
          const x = r.left + r.width / 2 - box.left;
          const y = r.top + r.height / 2 - box.top;
          camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h);
        }
        camera.updateProjectionMatrix();
        // In a panel the logo stays in the middle; on the landing page a narrow screen lifts it above the copy
        narrow = inPanel ? 0 : clamp01((WIDE_ASPECT - camera.aspect) / (WIDE_ASPECT - PHONE_ASPECT));
        starAspect.value = camera.aspect;
        // As many stars as the screen has room for: all of them at 1440×900, about a third on a phone
        starGeo.setDrawRange(0, Math.round(STARS * Math.min(1, Math.max(0.3, (w * h) / (1440 * 900)))));
        renderer.setSize(w, h, false);
        composer.setSize(w, h);
        aberration.uniforms.uResolution.value.set(w, h);
        uResolution.value.set(w, h);
      }
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(root);
      // Nothing is drawn while the scene is scrolled out of view
      let onScreen = true;
      const watcher = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
      watcher.observe(root);

      renderer.compile(scene, camera);

      const t0 = performance.now();
      let last = t0;
      let cubeSpin = 0;
      let readySent = false;
      let introSent = false;

      function frame(now: number) {
        raf = requestAnimationFrame(frame);
        if (!onScreen || !canvas.clientWidth || !canvas.clientHeight) return;
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        const t = s.reduced ? REDUCED_TIME : (now - t0) / 1000;
        const p = s.p;
        const m = clamp01((p - MORPH.start) / MORPH.length);

        // Intro: sphere → logo, from the moment the preloader starts to leave + 0.5 s
        if (!s.reduced) {
          const raw = clamp01((now - s.introStart) / (INTRO_SECONDS * 1000));
          uIntro.value = raw * raw * (3 - 2 * raw);
          if (raw >= 1 && !introSent) {
            introSent = true;
            callbacks.current.onIntroEnd();
          }
        }

        // Once the cube has formed it keeps turning; whole turns are dropped when it unforms, so it doesn't unwind
        if (m > 0.995 && !s.reduced) cubeSpin += CUBE_SPIN * dt;
        if (m < 0.9 && cubeSpin >= Math.PI * 2) {
          const turns = Math.floor(cubeSpin / (Math.PI * 2));
          cubeSpin -= turns * Math.PI * 2;
          logo.rotation.y -= turns * Math.PI * 2;
        }
        if (m < 0.5) cubeSpin = 0;

        uTime.value = t;
        uMorph.value = m;
        uPointer.value.set(s.px, s.py);
        uHover.value = s.hover;
        logo.position.y = LOGO_Y + m * CUBE_RISE;
        logo.scale.setScalar(1 - m * CUBE_SHRINK);
        // The logo faces the viewer and only leans with the pointer; the morph spins it into the cube
        const turn = s.mx * 0.22 * (1 - m) + m * Math.PI * 4 + m * 0.55 + cubeSpin * smoothstep(0.9, 1, m);
        const ky = 1 - Math.pow(1 - FOLLOW_Y, dt * 60);
        const kxz = 1 - Math.pow(1 - FOLLOW_XZ, dt * 60);
        logo.rotation.y += (turn - logo.rotation.y) * ky;
        logo.rotation.x += (s.my * 0.035 * (1 - m) + m * 0.34 - logo.rotation.x) * kxz;
        logo.rotation.z += (m * 0.08 - logo.rotation.z) * kxz;

        const mid = Math.sin(m * Math.PI); // peaks halfway through the morph
        aberration.uniforms.uStrength.value = 1.4 + mid * 3.15;
        camera.position.z = CAMERA.z - p * 0.7 - mid * 0.182 + Math.sin(t * 0.34) * CAMERA.sway;
        camera.position.y = CAMERA.y + Math.sin(t * 0.21) * CAMERA.bob;
        const phoneLook = PHONE_LOOK.logo + (PHONE_LOOK.cube - PHONE_LOOK.logo) * smoothstep(0, 1, m);
        camera.lookAt(0, CAMERA.lookY + (phoneLook - CAMERA.lookY) * narrow, 0);
        camera.updateMatrixWorld();
        // Where the logo's centre lands on screen: the phone card ring circles it (LogoRing)
        logoMid.set(0, logo.position.y + LOGO_MID * logo.scale.y, 0).project(camera);
        s.ringCy = (1 - logoMid.y) / 2;
        starLogo.value.set(logoMid.x, logoMid.y);
        logoMid.set(0, logo.position.y + LOGO_BASE * logo.scale.y, 0).project(camera);
        s.logoBase = (1 - logoMid.y) / 2;
        // The waterline stays on the water even when the logo rises into the cube
        logoMid.set(0, LOGO_Y + LOGO_BASE, 0).project(camera);
        aberration.uniforms.uHorizon.value = (logoMid.y + 1) / 2;

        composer.render();
        if (!readySent && !disposed) {
          readySent = true;
          callbacks.current.onReady();
        }
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
        watcher.disconnect();
        disposables.forEach((d) => d.dispose());
        aberration.dispose();
        composer.dispose();
      };
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [store, night, deep, inPanel]);

  return (
    <div ref={rootRef} className={inPanel ? styles.panel : styles.root}>
      {!inPanel && <div className={styles.vignette} aria-hidden="true" />}
    </div>
  );
}
