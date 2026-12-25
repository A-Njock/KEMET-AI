import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import SEO from './seoPages.json';
import { SITE } from './site';
import { fill } from './siteSettings.mjs';

// Each page's title, description and share tags, in the visitor's language. The same table (seoPages.json) is
// written into the built HTML of every route by scripts/seo-pages.mjs, so search engines and link previews see
// the right tags before any JavaScript runs. The site's address is in admin/site.ini.
export type PageKey = keyof typeof SEO.pages;

const setMeta = (attr: 'name' | 'property', key: string, value: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
};

export function usePageMeta(page: PageKey) {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';

  useEffect(() => {
    const p = SEO.pages[page];
    const { title } = p[lang];
    const description = fill(p[lang].description, SITE[lang]);
    const url = SITE.fr.site + p.path;
    document.title = title;
    document.documentElement.lang = lang;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
  }, [page, lang]);
}
