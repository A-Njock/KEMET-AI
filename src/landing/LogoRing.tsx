import { useEffect, useRef, type MutableRefObject } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { whatsapp } from "../lib/contact";
import { clamp01, smoothstep } from "./lib/random";
import type { Store } from "./lib/store";
import styles from "./LogoRing.module.css";
import { LANDING_THEME } from "./theme";
import { TOOLS, isExternal, type Tool } from "./tools";

const SHOW = { in: 0.19, out: 0.55, fade: 0.12 }; // scroll progress: fade in from `in`, out from `out`, each over `fade`
const ORBIT = { rx: 0.39, ry: 0.33, maxRx: 650, maxRy: 285, cy: 0.52 }; // fractions of the window; max in design px
const EDGE = 8; // px: on narrow screens the orbit shrinks so the nearest cards stay this far inside the window
const SPIN = 0.13; // rad/s
const SCROLL_TURN = 5.8; // rad over the whole scene
const DEPTH = 300; // design px between the nearest and farthest card
// Phones and tablets (below this width): the ring is centred on the logo (measured by Scene) and tall enough that the
// cards pass above and below it
const NARROW = 1024;
const NARROW_RY = 0.22; // fraction of the window height
// Phones (below this width): no orbit; the text cards loop downward in a column under the logo
const PHONE = 700;
// top/bottom: px between the logo's base / the window's bottom and the loop; speed: loops per second; scroll: loops
// over the whole scroll; edge: share of the path over which a card tips in or away
const COLUMN = { top: 34, bottom: 56, pitch: 2.1, speed: 0.045, scroll: 1.2, edge: 0.14 }; // pitch: card heights apart

// Glass cards orbiting the logo while it stands: what GANP does, with the logo mark between them
export function LogoRing({ store }: { store: MutableRefObject<Store> }) {
  const { t, i18n } = useTranslation();
  const isFr = i18n.language.startsWith("fr");
  const tool = (id: string) => TOOLS.find((x) => x.id === id)!;
  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  // A label, a tool (its logo, linking to it) or null (the GANP mark)
  const items: (string | Tool | null)[] = [
    t("ring_training"),
    tool("anndal"),
    null,
    tool("diwasa"),
    t("ring_automation"),
    t("ring_clients"),
    t("ring_selfhost"),
    t("ring_decisions"),
  ];

  useEffect(() => {
    const s = store.current;
    const root = rootRef.current!;
    const allCards = [...root.querySelectorAll<HTMLElement>("[data-card]")];
    const textCards = allCards.filter((c) => !c.hasAttribute("data-mark"));
    const cards = allCards;
    const probe = probeRef.current!;
    const t0 = performance.now();
    let raf = 0;
    let shown = true;
    const cardHalf = () => (textCards[0].offsetWidth / 2) * 1.06; // the nearest card's half width (scale 1.06)

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const p = s.p;
      const vis = clamp01((p - SHOW.in) / SHOW.fade) * (1 - clamp01((p - SHOW.out) / SHOW.fade));
      if (vis <= 0) {
        if (shown) allCards.forEach((c) => ((c.style.opacity = "0"), (c.style.pointerEvents = "none")));
        shown = false;
        return;
      }
      shown = true;
      const u = probe.offsetWidth / 100; // one design px in CSS px
      const w = root.clientWidth;
      const h = root.clientHeight;
      if (w < PHONE) {
        // A vertical loop: the text cards flow down from under the logo, evenly spaced, tipping in at the top and
        // tipping away at the bottom before coming round again
        const t = s.reduced ? 0 : (now - t0) / 1000;
        allCards.forEach((c) => {
          if (c.hasAttribute("data-mark")) c.style.opacity = "0";
        });
        const top = h * s.logoBase + COLUMN.top;
        const span = Math.max(h - COLUMN.bottom - top, 1); // the visible stretch
        const n = textCards.length;
        const path = n * textCards[0].offsetHeight * COLUMN.pitch; // the whole loop; any part past `span` is hidden
        textCards.forEach((card, i) => {
          const loop = (((i / n + t * COLUMN.speed + p * COLUMN.scroll) % 1) + 1) % 1;
          const f = (loop * path) / span; // 0 = under the logo, 1 = bottom of the stretch, beyond = hidden
          const enter = smoothstep(0, COLUMN.edge, f);
          const leave = 1 - smoothstep(1 - COLUMN.edge, 1, f);
          const o = vis * enter * leave;
          card.style.opacity = String(o);
          card.style.pointerEvents = o > 0.5 ? "auto" : "none";
          card.style.zIndex = "10";
          card.style.transform =
            `translate(-50%, -50%) translate3d(${w * 0.5}px, ${top + f * span}px, 0) ` +
            `rotateX(${(1 - enter) * 75 - (1 - leave) * 75}deg) scale(${0.9 + 0.1 * Math.min(enter, leave)})`;
        });
        return;
      }
      const narrow = w < NARROW;
      const rx = Math.min(w * ORBIT.rx, ORBIT.maxRx * u, w / 2 - cardHalf() - EDGE);
      const ry = narrow ? h * NARROW_RY : Math.min(h * ORBIT.ry, ORBIT.maxRy * u);
      const cy = narrow ? s.ringCy : ORBIT.cy;
      const t = s.reduced ? 0 : (now - t0) / 1000;
      cards.forEach((card, i) => {
        const a = (i / cards.length) * Math.PI * 2 + t * SPIN + p * SCROLL_TURN;
        const depth = (Math.sin(a) + 1) / 2; // 1 = nearest (bottom of the orbit), 0 = behind the logo
        const x = w * 0.5 + Math.cos(a) * rx;
        const y = h * cy + Math.sin(a) * ry;
        const o = vis * smoothstep(0.3, 0.64, depth);
        card.style.opacity = String(o);
        card.style.pointerEvents = o > 0.5 ? "auto" : "none"; // only the cards in front can be clicked
        card.style.zIndex = String(Math.round(depth * 20));
        card.style.transform =
          `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${(depth - 0.5) * DEPTH * u}px) ` +
          `rotateY(${Math.cos(a) * -28}deg) scale(${0.68 + depth * 0.38})`;
      });
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [store]);

  return (
    <div ref={rootRef} className={styles.root} aria-label="GANP">
      <div ref={probeRef} className={styles.probe} />
      {items.map((item, i) => {
        if (item && typeof item === "object") {
          // A tool: its logo, a link to it (the tool itself, or a WhatsApp message while it has no address yet)
          const href =
            item.href ?? whatsapp(isFr ? `Bonjour, je souhaite demander l’accès à ${item.name}.` : `Hello, I would like to request access to ${item.name}.`);
          const logo = LANDING_THEME === "light" ? (item.logoLight ?? item.logo) : item.logo;
          const body = logo ? <img className={styles.toolLogo} src={logo} alt={item.name} style={item.logoScale ? { transform: `scale(${Math.min(item.logoScale, 1.15)})` } : undefined} /> : <span className={styles.label}>{item.name}</span>;
          return isExternal(href) ? (
            <a key={i} className={`${styles.card} ${styles.tool}`} data-card="" href={href} target="_blank" rel="noopener noreferrer">
              {body}
            </a>
          ) : (
            <Link key={i} className={`${styles.card} ${styles.tool}`} data-card="" to={href}>
              {body}
            </Link>
          );
        }
        return (
          <div key={i} className={styles.card} data-card="" data-mark={item ? undefined : ""}>
            {item ? <span className={styles.label}>{item}</span> : <img src="/ganp-logo-multicolor.png" width={46} height={37} alt="" />}
          </div>
        );
      })}
    </div>
  );
}
