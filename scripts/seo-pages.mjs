// After `vite build`: give every route its own HTML file with the right title, description, canonical and share
// tags (from src/lib/seoPages.json, in French, the site's default language, unless the page asks for English),
// plus sitemap.xml and robots.txt.
// Vercel serves these real files before its catch-all rewrite to index.html, so search engines and link previews
// see each page's own tags without running JavaScript.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv } from 'vite';
import { fill, readSettings, siteValues } from '../src/lib/siteSettings.mjs';
import { fingerprints, pageRules } from './page-rules.mjs';

const seo = JSON.parse(readFileSync('src/lib/seoPages.json', 'utf8'));
const settings = readSettings(readFileSync('admin/site.ini', 'utf8'));
seo.site = settings.site.adresse_du_site;
const base = readFileSync('dist/index.html', 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const swap = (html, re, value) => {
  if (!re.test(html)) throw new Error(`seo-pages: tag not found in dist/index.html: ${re}`);
  return html.replace(re, value);
};

// What the browser would refuse without a word stops the build here, and the site stays online as it was
const rules = pageRules();
const unknown = fingerprints(base).filter((mark) => !rules['script-src'].includes(mark));
if (unknown.length) throw new Error(`seo-pages: a script of index.html has changed. Put its new fingerprint in script-src of vercel.json, in place of the old one: ${unknown.join(' ')}`);
const service = loadEnv('production', '.').VITE_RAG_BACKEND_URL;
if (/^https?:/.test(service) && !rules['connect-src'].includes(new URL(service).origin)) {
  throw new Error(`seo-pages: the address of the chatbot service has changed. Put it in connect-src of vercel.json: ${new URL(service).origin}`);
}

// Pages kept only for the older code (marked "legacy") now redirect to the new ones: no file, no sitemap line
const live = Object.values(seo.pages).filter((p) => !p.legacy);

for (const page of live) {
  // French by default; a page aimed at foreign visitors sets "prerender": "en" to ship its English tags instead
  const lang = page.prerender === 'en' ? 'en' : 'fr';
  const { title } = page[lang];
  const description = fill(page[lang].description, siteValues(settings, lang));
  const url = seo.site + page.path;
  let html = base;
  html = swap(html, /<html lang="[^"]*"/, `<html lang="${lang}"`);
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = swap(html, /<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(description)}"`);
  html = swap(html, /<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${url}"`);
  html = swap(html, /<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${esc(title)}"`);
  html = swap(html, /<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${esc(description)}"`);
  html = swap(html, /<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${url}"`);
  const dir = page.path === '/' ? 'dist' : `dist${page.path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, html);
}

const today = new Date().toISOString().slice(0, 10);
const urls = live
  .map((p) => `  <url><loc>${seo.site}${p.path}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n');
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${seo.site}/sitemap.xml\n`);
console.log(`seo-pages: ${live.length} pages, sitemap.xml, robots.txt`);
