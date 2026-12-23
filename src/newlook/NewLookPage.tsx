import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import meta from './meta.json';
import homeHtml from './home.html?raw';
import businessesHtml from './businesses.html?raw';
import aiTeamsHtml from './ai-teams.html?raw';
import trainingHtml from './training.html?raw';

// The new look: four pages written as plain HTML (src/newlook/*.html) with their own stylesheet (public/new/styles.css).
// The stylesheet is attached only while one of these pages is on screen, so it never touches Anndal or the older pages.
const PAGES = { home: homeHtml, businesses: businessesHtml, 'ai-teams': aiTeamsHtml, training: trainingHtml };
export type NewLookName = keyof typeof PAGES;

const SIGNUP_EMAIL = 'ganp@proton.me'; // receives course sign-ups by email

export default function NewLookPage({ name }: { name: NewLookName }) {
  const root = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [, title, description] = meta[name] as [string, string, string];

  // Stylesheet, title and description, put back as they were when the page is left
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/new/styles.css';
    document.head.appendChild(link);
    const oldTitle = document.title;
    const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const oldDesc = desc?.content;
    const oldLang = document.documentElement.lang;
    document.title = title;
    if (desc) desc.content = description;
    document.documentElement.lang = 'en';
    document.documentElement.setAttribute('data-newlook', '');
    return () => {
      link.remove();
      document.title = oldTitle;
      if (desc && oldDesc !== undefined) desc.content = oldDesc;
      document.documentElement.lang = oldLang;
      document.documentElement.removeAttribute('data-newlook');
    };
  }, [title, description]);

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
      menuButton.textContent = open ? 'Close' : 'Menu';
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (menuButton && target.closest('.menu-button')) setMenu(!!phoneMenu?.hidden);
      else if (phoneMenu && target.closest('#phone-menu a')) setMenu(false);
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
        navigate(href);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && phoneMenu && !phoneMenu.hidden) {
        setMenu(false);
        menuButton?.focus();
      }
    };
    const signup = el.querySelector<HTMLFormElement>('#signup');
    const onSubmit = (event: Event) => {
      event.preventDefault();
      if (!signup) return;
      const email = signup.querySelector('input')?.value.trim() ?? '';
      const body = `Please tell me when a course opens. My email: ${email}`;
      window.location.href = `mailto:${SIGNUP_EMAIL}?subject=${encodeURIComponent('Course dates')}&body=${encodeURIComponent(body)}`;
      const note = signup.querySelector('.signup-note');
      if (note) note.textContent = `Your email app should open with a message ready to send. If it does not, write to ${SIGNUP_EMAIL}.`;
    };
    el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    signup?.addEventListener('submit', onSubmit);
    return () => {
      el.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      signup?.removeEventListener('submit', onSubmit);
    };
  }, [name, navigate]);

  // The HTML is our own file, bundled at build time: no visitor input ever goes into it
  return <div ref={root} dangerouslySetInnerHTML={{ __html: PAGES[name] }} />;
}
