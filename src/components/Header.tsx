import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useState, useEffect, useRef } from 'react';
import { WHATSAPP } from '../lib/contact';
import { useLens } from '../lib/useLens';
import { chooseDark, useDark } from '../lib/theme';

interface HeaderProps {
  theme?: 'light' | 'dark';
  simple?: boolean;
  chatMode?: boolean;
  dark?: boolean; // the page starts with a dark band: light text until the header turns solid on scroll
  overlay?: boolean; // the header stays transparent while scrolling (pages with their own full-screen scene)
}

// One header for the whole site. Its sizes, pills and wine CTA mirror the landing page's nav
// (src/landing/Nav.module.css); the styles live in src/index.css under .site-header.
export default function Header({ simple = false, chatMode = false, dark = false, overlay = false }: HeaderProps) {
  const { t, i18n } = useTranslation();
  const fr = i18n.language.startsWith('fr');
  const [isScrolled, setIsScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const linksRef = useLens<HTMLElement>();
  const ctaRef = useLens<HTMLAnchorElement>();
  const { pathname } = useLocation();
  const isCurrent = (to: string) => pathname === to || pathname.startsWith(to + '/');
  const navLinks = [
    { to: '/solutions', label: t('nav_solutions') },
    { to: '/ai-engineering', label: t('nav_data') },
    { to: '/outils', label: t('nav_tools') },
    { to: '/formations', label: t('nav_trainings') },
    { to: '/about', label: t('nav_about') },
  ];

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The menu panel closes on Escape, on a tap outside, and when the screen grows to desktop width
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      mq.removeEventListener('change', onMq);
    };
  }, [open]);

  const toggleLanguage = () => i18n.changeLanguage(fr ? 'en' : 'fr');
  const solid = isScrolled && !overlay;
  const night = useDark() && chatMode;                  // Anndal in dark mode
  const onDark = night || (dark && !solid);
  const logo = (part: string) => `/tools/anndal-${part}${night ? '-dark' : ''}.svg`;

  return (
    <header ref={rootRef} className="site-header" data-dark={onDark} data-solid={solid}>
      {/* Logo: on the chatbot page, Anndal's symbol and lettering, then "by GANP.AI" linking to the landing page */}
      {chatMode ? (
        <div className="sh-brand flex items-center gap-2 sm:gap-3">
          <img src={logo('symbol')} alt="" className="h-8 sm:h-12 w-auto flex-shrink-0" />
          {/* Phones: "by GANP.AI" sits under the lettering; wider screens: beside it */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-0.5 sm:gap-3">
            <img src={logo('wordmark')} alt="Anndal" className="h-4 sm:h-6 w-auto self-start" />
            <Link
              to="/"
              className="text-xs sm:text-base font-semibold leading-none text-royal hover:text-royal-light underline-offset-4 hover:underline transition-colors"
            >
              by GANP.AI
            </Link>
          </div>
        </div>
      ) : (
        <Link to="/" className="sh-logo" aria-label="GANP">
          <img src="/ganp-logo-multicolor.png" width={42} height={34} alt="" />
          <span>GANP</span>
        </Link>
      )}

      {/* Page links: a centred glass pill, as on the landing page */}
      {!simple && (
        <nav ref={linksRef} className="sh-links" aria-label={fr ? 'Navigation principale' : 'Main navigation'}>
          {navLinks.map(({ to, label }) => (
            <Link key={to} to={to} aria-current={isCurrent(to) ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
      )}

      <div className="sh-right">
        {chatMode && (
          <Link to="/" className="sh-pill">
            {fr ? 'Menu' : 'Main Menu'}
          </Link>
        )}

        <button type="button" className={`sh-pill sh-lang${chatMode ? ' sh-keep' : ''}`} onClick={toggleLanguage} aria-label={fr ? 'Switch to English' : 'Passer en français'}>
          {fr ? 'EN' : 'FR'}
        </button>

        {chatMode && (
          <button
            type="button"
            className="sh-pill sh-theme"
            onClick={() => chooseDark(!night)}
            aria-label={night ? (fr ? 'Passer en mode clair' : 'Switch to light mode') : (fr ? 'Passer en mode sombre' : 'Switch to dark mode')}
            title={night ? (fr ? 'Mode clair' : 'Light mode') : (fr ? 'Mode sombre' : 'Dark mode')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {night
                ? <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
                : <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />}
            </svg>
          </button>
        )}

        {!chatMode && (
          <a ref={ctaRef} className="sh-cta" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
            {fr ? 'Contactez-nous' : 'Contact us'}
          </a>
        )}

        {!simple && (
          <button
            type="button"
            className="sh-pill sh-menu-button"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={fr ? 'Menu' : 'Menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sh-burger" data-open={open} />
          </button>
        )}
      </div>

      {!simple && (
        <nav id="site-menu" className="sh-menu" data-open={open} hidden={!open}>
          {navLinks.map(({ to, label }) => (
            <Link key={to} to={to} aria-current={isCurrent(to) ? 'page' : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          <button type="button" className="sh-menu-lang" onClick={toggleLanguage}>
            {fr ? 'English' : 'Français'}
          </button>
        </nav>
      )}
    </header>
  );
}
