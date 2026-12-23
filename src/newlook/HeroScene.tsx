import { useCallback, useEffect, useRef, useState } from 'react';
import { Scene } from '../landing/Scene';
import { createStore, type Store } from '../landing/lib/store';

// Behind the home page's opening text: points of light gather into the GANP logo, which then floats on the water.
// Same scene as the earlier landing page, on the site's teal and sized to its panel instead of the window.
// The text stays above it, on a see-through veil (public/new/styles.css: .hero-text).

const INTRO_DELAY = 700; // ms the sphere of points is shown before it starts to become the logo
const TEAL = 0x19404d; // --teal
const DEEP = 0x12323d; // the water, a touch darker

const nothing = () => {};

export default function HeroScene() {
  const box = useRef<HTMLDivElement>(null);
  const store = useRef<Store>(createStore());
  const [ready, setReady] = useState(false);

  // The points lean with the pointer and part around it; positions are measured inside the panel
  useEffect(() => {
    const s = store.current;
    const panel = box.current?.closest<HTMLElement>('.hero-text');
    if (!panel) return;
    const onMove = (e: PointerEvent) => {
      const r = panel.getBoundingClientRect();
      s.mx = (e.clientX - r.left) / r.width - 0.5;
      s.my = (e.clientY - r.top) / r.height - 0.5;
      s.px = e.clientX - r.left;
      s.py = r.bottom - e.clientY;
      s.hover = 1;
    };
    const onLeave = () => (s.hover = 0);
    panel.addEventListener('pointermove', onMove, { passive: true });
    panel.addEventListener('pointerleave', onLeave);
    return () => {
      panel.removeEventListener('pointermove', onMove);
      panel.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const onReady = useCallback(() => {
    store.current.introStart = performance.now() + INTRO_DELAY;
    setReady(true);
  }, []);

  return (
    <div ref={box} className="hero-scene-box" data-ready={ready}>
      <Scene
        store={store}
        onReady={onReady}
        onIntroEnd={nothing}
        panel={{ night: TEAL, deep: DEEP, space: () => box.current?.closest('.hero-text')?.querySelector('.hero-logo-space') ?? null }}
      />
    </div>
  );
}
