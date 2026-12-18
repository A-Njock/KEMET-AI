import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import styles from "./Nav.module.css";
import { WHATSAPP } from "../lib/contact";
import { useLens } from "../lib/useLens";

// The landing page's header. Below 1024 px the centred link pill doesn't fit, so a menu button opens the same links in
// a panel (with the language switch on phones, where the header row has no room for it).
export function Nav() {
  const { t, i18n } = useTranslation();
  const isFr = i18n.language.startsWith("fr");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const linksRef = useLens<HTMLElement>();
  const ctaRef = useLens<HTMLAnchorElement>();
  const links = [
    { to: "/solutions", label: t("nav_solutions") },
    { to: "/ai-engineering", label: t("nav_data") },
    { to: "/outils", label: t("nav_tools") },
    { to: "/formations", label: t("nav_trainings") },
    { to: "/about", label: t("nav_about") },
  ];
  const switchLang = () => i18n.changeLanguage(isFr ? "en" : "fr");
  const langLabel = isFr ? "Switch to English" : "Passer en français";

  // Closes on Escape, on a click outside the header, and when the screen grows past the menu's breakpoint
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <header ref={rootRef} className={styles.root}>
      <Link className={styles.logo} to="/">
        <img src="/ganp-logo-multicolor.png" width={42} height={34} alt="" />
        <span>GANP</span>
      </Link>
      <nav ref={linksRef} className={styles.links} aria-label="Main">
        {links.map((l) => (
          <Link key={l.to} to={l.to}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className={styles.right}>
        <button type="button" className={`${styles.lang} ${styles.langTop}`} onClick={switchLang} aria-label={langLabel}>
          {isFr ? "EN" : "FR"}
        </button>
        {/* The site's contact channel (same WhatsApp link as the footer) */}
        <a ref={ctaRef} className={styles.demo} href={WHATSAPP} target="_blank" rel="noopener noreferrer">
          {isFr ? "Contactez-nous" : "Contact us"}
        </a>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="landing-menu"
          aria-label={open ? (isFr ? "Fermer le menu" : "Close menu") : isFr ? "Ouvrir le menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={styles.burger} data-open={open} aria-hidden="true" />
        </button>
      </div>
      <nav id="landing-menu" className={styles.menu} data-open={open} aria-label="Menu" hidden={!open}>
        {links.map((l) => (
          <Link key={l.to} to={l.to} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        <button type="button" className={styles.menuLang} onClick={switchLang} aria-label={langLabel}>
          {isFr ? "English" : "Français"}
        </button>
      </nav>
    </header>
  );
}
