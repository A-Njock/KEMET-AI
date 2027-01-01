import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../lib/seo';
import { EMAIL } from '../lib/contact';
import { SITE } from '../lib/site';
import { escapeHtml, fill } from '../lib/siteSettings.mjs';
import { attachLens } from '../lib/useLens';
import { optional } from '../components/Optional';
import { useMedia } from '../hooks/useMedia';
import FR from './fr.json';
import homeHtml from './home.html?raw';
import aiLabsHtml from './ai-labs.html?raw';
import businessesHtml from './businesses.html?raw';
import trainingHtml from './training.html?raw';
import toolsHtml from './tools.html?raw';
import closingHtml from './closing.html?raw';
import CATALOGUE, { draw } from 'virtual:catalogue';

// The new look: five pages written as plain HTML (src/newlook/*.html) with their own stylesheet (public/new/styles.css).
// The stylesheet is attached only while one of these pages is on screen, so it never touches Anndal or the older pages.
const PAGES = { home: homeHtml, 'ai-labs': aiLabsHtml, businesses: businessesHtml, training: trainingHtml, tools: toolsHtml };
// Every page ends on the same violet band, cube included: written once, in closing.html. The AI labs page asks its own question there
const LABS_CLOSING = closingHtml.replace(/<h2[^]*<\/h2>\s*<p class="contact-intro">[^]*?<\/p>/, '<h2 class="section-title">Tell us which Cameroonian language to collect for you</h2>');
const withClosing = (name: NewLookName) => PAGES[name].replace('<!--closing-->', () => (name === 'ai-labs' ? LABS_CLOSING : closingHtml));
// The woven number shown to AI labs comes from admin/donnees/catalogue.ini, in both languages. Empty while it is not published
const withCatalogue = (html: string, lang: 'fr' | 'en') => html.replace('<!--catalogue-->', () => CATALOGUE[lang]);
export type NewLookName = keyof typeof PAGES;

// The particle logo behind the opening text: loaded after the page, so the words never wait for it
const HeroScene = optional(() => import('./HeroScene'));
// The particle cube (GANP in front, the logo behind) at the left of the violet band
const Cube = optional(() => import('../vision/ParticleArt'));


// The pages are written in English; fr.json gives the French for each piece of text, title and WhatsApp message.
// Anything missing from it would show in English.
function toFrench(html: string): string {
  const table = FR as Record<string, string>;
  const fr = (text: string) => table[text.trim()] ?? text;
  return html
    .replace('data-bank>In English<', '>En anglais<')
    .replace(/(<svg[\s\S]*?<\/svg>)|>([^<]+)</g, (all, svg, text) => (svg || !text.trim() ? all : `>${text.replace(text.trim(), () => fr(text))}<`))
    .replace(/ (alt|aria-label|placeholder)="([^"]+)"/g, (_, name, text) => ` ${name}="${fr(text)}"`)
    .replace(/\?text=([^"]+)"/g, (_, text) => `?text=${encodeURIComponent(fr(decodeURIComponent(text)))}"`);
}

// Contact details, prices and short texts come from admin/site.ini. The optional lines show only when they are filled in
function withSettings(html: string, lang: 'fr' | 'en'): string {
  const values = SITE[lang];
  const phone = values.phone && `<a href="tel:${values.phone.replace(/[^\d+]/g, '')}">${escapeHtml(values.phone)}</a>`;
  const more = [phone, escapeHtml(values.address), escapeHtml(values.hours)].filter(Boolean).join('<br>');
  return fill(html.replace('<div class="contact-more"></div>', () => (more ? `<p class="contact-more">${more}</p>` : '')), values, escapeHtml);
}

// One stylesheet for the five pages: kept while going from one to the next, removed when none is on screen
let sheet: HTMLLinkElement | null = null;
let users = 0;

// Which of the two places the logo takes behind the opening text, drawn once per visit: the right one three times in four
const LOGO_PLACE = Math.random() < 0.25 ? 'centre' : 'right';
// And how "votre langue" is drawn in the title: in white, or cut out of the Ndop cloth, one time in two
const TITLE_LOOK = Math.random() < 0.5 ? 'white' : 'ndop';

let opened = false; // true once the first page of the visit is on screen
let refocusLang = false; // after a language change the button is a new element: give it the keyboard focus back

export default function NewLookPage({ name }: { name: NewLookName }) {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  usePageMeta(name);
  return <Page key={lang} name={name} isFr={lang === 'fr'} setLang={(l) => i18n.changeLanguage(l)} />;
}

function Page({ name, isFr, setLang }: { name: NewLookName; isFr: boolean; setLang: (lang: 'fr' | 'en') => void }) {
  const root = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [styled, setStyled] = useState(() => !!sheet?.sheet);
  const html = useMemo(() => ({ __html: withSettings(withCatalogue(isFr ? toFrench(withClosing(name)) : withClosing(name), isFr ? 'fr' : 'en'), isFr ? 'fr' : 'en') }), [name, isFr]);
  const [sceneSlot, setSceneSlot] = useState<Element | null>(null);
  const [cubeSlot, setCubeSlot] = useState<Element | null>(null);
  const cubeFits = useMedia('(min-width: 701px)');   // same limit as .cube-cloth in styles.css: a phone does not load the cube
  useEffect(() => {
    root.current?.querySelector('.hero-text')?.setAttribute('data-logo', LOGO_PLACE);
    root.current?.querySelector('.hero-title')?.setAttribute('data-look', TITLE_LOOK);
    const button = root.current?.querySelector<HTMLButtonElement>('.lang-button');
    if (!button) return;
    button.textContent = isFr ? 'EN' : 'FR';
    button.lang = isFr ? 'en' : 'fr';
    button.setAttribute('aria-label', isFr ? 'Switch to English' : 'Passer en français');
    if (refocusLang) button.focus({ preventScroll: true });
    refocusLang = false;
  }, [name, isFr]);
  // The example card is glass: its thick edge bends the cloth behind it (Chrome, Edge, Android; frosted elsewhere)
  useEffect(() => {
    const lens = root.current?.querySelector<HTMLElement>('.glass-lens');
    if (lens) return attachLens(lens, { strength: 90, corner: 38, bezel: 46, finish: 'blur(0.4px) saturate(140%) brightness(1.08)' });
  }, [name, isFr]);
  useEffect(() => {
    setSceneSlot(root.current?.querySelector('.hero-scene') ?? null);
    setCubeSlot(root.current?.querySelector('.cube-slot') ?? null);
  }, [name]);

  // The page stays hidden until its stylesheet is in, so it never flashes unstyled
  useEffect(() => {
    users++;
    if (!sheet) {
      sheet = document.createElement('link');
      sheet.rel = 'stylesheet';
      sheet.href = '/new/styles.css';
      document.head.appendChild(sheet);
    }
    const link = sheet;
    const show = () => setStyled(true);
    if (link.sheet) show();
    link.addEventListener('load', show);
    link.addEventListener('error', show);
    return () => {
      link.removeEventListener('load', show);
      link.removeEventListener('error', show);
      users--;
      window.setTimeout(() => {
        if (users || !sheet) return;
        sheet.remove();
        sheet = null;
      });
    };
  }, []);

  // The woven number of the AI labs page, drawn once its stylesheet is in. If it cannot be drawn, the page shows its table
  useEffect(() => {
    const woven = styled && root.current?.querySelector<HTMLElement>('.woven');
    if (!woven || !draw) return;
    try {
      return draw(woven);
    } catch (error) {
      console.error(error);
      woven.classList.add('plain');
    }
  }, [styled, name, isFr]);

  // A link such as /ai-labs#contact opened from an email: the browser looks for its section before we have written the page
  const { hash } = useLocation();
  useEffect(() => {
    if (!styled || opened) return;
    opened = true;
    if (hash && !window.scrollY) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
  }, [styled, hash]);

  // Phone menu, examples tabs, course sign-up, and links inside the site that move without a reload
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const menuButton = el.querySelector<HTMLButtonElement>('.menu-button');
    const phoneMenu = el.querySelector<HTMLElement>('#phone-menu');
    const setMenu = (open: boolean) => {
      if (!menuButton || !phoneMenu) return;
      phoneMenu.hidden = !open;
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.textContent = open ? (isFr ? 'Fermer' : 'Close') : 'Menu';
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (menuButton && target.closest('.menu-button')) setMenu(!!phoneMenu?.hidden);
      else if (phoneMenu && target.closest('#phone-menu a')) setMenu(false);
      if (target.closest('.lang-button')) {
        refocusLang = true;
        setLang(isFr ? 'en' : 'fr');
        return;
      }
      const tab = target.closest<HTMLElement>('.example-tab');
      if (tab) {
        el.querySelectorAll('.example-tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
        el.querySelectorAll<HTMLElement>('.example-panel').forEach((p) =>
          p.setAttribute('aria-hidden', String(p.dataset.panel !== tab.dataset.example)),
        );
      }
      const a = target.closest('a');
      const href = a?.getAttribute('href');
      if (a && href && href.startsWith('/') && !event.metaKey && !event.ctrlKey && !event.shiftKey && a.target !== '_blank') {
        event.preventDefault();
        // an example question is asked as soon as the chat opens
        if (a.classList.contains('question-link')) navigate(href, { state: { ask: a.textContent?.trim() } });
        // a link to the page we are already on goes back to its top
        else if (href === window.location.pathname) window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        else navigate(href);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && phoneMenu && !phoneMenu.hidden) {
        setMenu(false);
        menuButton?.focus();
      }
    };
    // Email lists: the course dates, and the tools that are not open yet (the form names its tool)
    const onSubmit = (event: Event) => {
      const form = (event.target as HTMLElement).closest<HTMLFormElement>('.signup');
      if (!form) return;
      event.preventDefault();
      const email = form.querySelector('input')?.value.trim() ?? '';
      const tool = form.dataset.tool;
      const what = tool ? (isFr ? `${tool} ouvre` : `${tool} opens`) : isFr ? 'une formation ouvre' : 'a course opens';
      const subject = tool ? `${tool} : ${isFr ? 'liste d’attente' : 'waiting list'}` : isFr ? 'Dates des formations' : 'Course dates';
      const body = isFr ? `Merci de me prévenir quand ${what}. Mon email : ${email}` : `Please tell me when ${what}. My email: ${email}`;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const note = form.querySelector('.signup-note');
      if (note) {
        note.textContent = isFr
          ? `Votre messagerie devrait s’ouvrir avec un message prêt à envoyer. Sinon, écrivez à ${EMAIL}.`
          : `Your email app should open with a message ready to send. If it does not, write to ${EMAIL}.`;
      }
    };
    el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    el.addEventListener('submit', onSubmit);
    return () => {
      el.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      el.removeEventListener('submit', onSubmit);
    };
  }, [name, navigate, isFr, setLang]);

  // The HTML is our own file, bundled at build time: no visitor input ever goes into it
  return (
    <>
      <div ref={root} style={styled ? undefined : { visibility: 'hidden' }} dangerouslySetInnerHTML={html} />
      {sceneSlot && createPortal(<HeroScene />, sceneSlot)}
      {cubeSlot && cubeFits && createPortal(<Cube shape="cube" phones />, cubeSlot)}
    </>
  );
}
