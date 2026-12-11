import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Cursor } from '../landing/Cursor';
import { Features } from '../landing/Features';
import { Hero } from '../landing/Hero';
import { LogoRing } from '../landing/LogoRing';
import { Nav } from '../landing/Nav';
import { Scene } from '../landing/Scene';
import { smoothstep } from '../landing/lib/random';
import { createStore, type Store } from '../landing/lib/store';
import '../landing/landing.css';
import { ACCENT, INK, LANDING_THEME, PAPER } from '../landing/theme';
import { usePageMeta } from '../lib/seo';

// The landing page: a sphere of points grows into the GANP logo standing in water; scrolling orbits glass cards
// around it, then folds it into a turning cube with "GANP" on its face, and the features come in with a slim footer.
// No loading screen: the sphere shows from the first frame. The previous landing page is kept in archive/src/pages/HomeClassic.tsx.

const INTRO_DELAY = 250; // ms from the scene's first frame to the sphere starting to become the logo
const REDUCED_REVEAL = 400; // ms: with reduced motion the page appears as the curtain finishes fading
const HERO_OUT = [0.1, 0.28]; // scroll progress over which the hero copy fades and lifts away
const FEATURES_IN = [0.76, 0.9]; // …and over which the features screen (and the footer strip) come in

// Fonts the page and the cube's wordmark need before the first frame
const FONTS = ['400 1em "Figtree"', '700 1em "Figtree"', '500 1em "Cormorant Garamond"'];

export default function Home() {
  const { i18n } = useTranslation();
  usePageMeta('home');
  const isFr = i18n.language.startsWith('fr');
  const store = useRef<Store>(createStore());
  const [fontsReady, setFontsReady] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // The scene mounts once the fonts are in (the cube's wordmark is drawn in Figtree). Scrolling stays locked until
  // its first frame, a fraction of a second, so the logo's intro can't be scrolled past before it starts.
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.landing = 'true';
    html.dataset.theme = LANDING_THEME;
    html.dataset.accent = ACCENT;
    const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
    html.style.setProperty('--paper', hex(PAPER));
    if (INK !== null) html.style.setProperty('--ink', hex(INK));
    html.dataset.loading = 'true';
    const restoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    let live = true;
    Promise.all(FONTS.map((f) => document.fonts.load(f)))
      .catch((err) => console.error('Fonts failed to load', err))
      .then(() => {
        if (live) setFontsReady(true);
      });
    return () => {
      live = false;
      history.scrollRestoration = restoration;
      delete html.dataset.landing;
      delete html.dataset.theme;
      delete html.dataset.accent;
      html.style.removeProperty('--paper');
      html.style.removeProperty('--ink');
      delete html.dataset.loading;
      delete html.dataset.intro;
    };
  }, []);

  // Scroll and pointer. Progress runs over the scene's scroll block only, so the footer can follow it.
  useEffect(() => {
    const s = store.current;
    const hero = heroRef.current!;
    const features = featuresRef.current!;
    const block = scrollRef.current!;
    function onScroll() {
      const max = block.offsetHeight - window.innerHeight;
      s.p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      const out = smoothstep(HERO_OUT[0], HERO_OUT[1], s.p);
      hero.style.opacity = String(1 - out);
      hero.style.transform = out ? `translateY(calc(${-out} * var(--hero-shift)))` : '';
      hero.style.visibility = out > 0.999 ? 'hidden' : '';
      const fin = smoothstep(FEATURES_IN[0], FEATURES_IN[1], s.p);
      features.dataset.visible = String(fin > 0.01);
      features.dataset.inview = String(fin > 0.18);
    }
    function onPointer(e: PointerEvent) {
      s.mx = e.clientX / window.innerWidth - 0.5;
      s.my = e.clientY / window.innerHeight - 0.5;
      s.px = e.clientX;
      s.py = window.innerHeight - e.clientY;
      s.hover = 1;
    }
    const onLeave = () => (s.hover = 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const revealPage = useCallback(() => {
    document.documentElement.dataset.intro = 'ready';
  }, []);

  // The scene drew its first frame: unlock scrolling and start the sphere → logo intro
  const onSceneReady = useCallback(() => {
    const s = store.current;
    document.documentElement.dataset.loading = 'false';
    s.introStart = performance.now() + INTRO_DELAY;
    if (s.reduced) window.setTimeout(revealPage, REDUCED_REVEAL);
  }, [revealPage]);

  return (
    <div className="landing">
      {fontsReady && <Scene store={store} onReady={onSceneReady} onIntroEnd={revealPage} />}
      <Hero ref={heroRef} isFr={isFr} />
      <LogoRing store={store} />
      <Features ref={featuresRef} />
      <Nav />
      <div ref={scrollRef} className="landing-scroll" aria-hidden="true" />
      <Cursor />
    </div>
  );
}
