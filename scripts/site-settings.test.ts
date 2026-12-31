// The owner's settings file (admin/site.ini): what it accepts, what it refuses, and that no page keeps its own copy.
// Also two choices of the owner: AI labs come first everywhere, and every offer is on quotation.
// Author: A.Njock
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fill, price, readSettings, siteValues } from '../src/lib/siteSettings.mjs';

const FILE = readFileSync('admin/site.ini', 'utf8');
const set = (key: string, value: string) => {
  const line = new RegExp(`^${key} *=.*$`, 'm');
  assert.match(FILE, line);
  return FILE.replace(line, () => `${key} = ${value}`);
};
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

test('the file as it stands is valid, in both languages', () => {
  const s = readSettings(FILE);
  for (const lang of ['fr', 'en'] as const) for (const [name, value] of Object.entries(siteValues(s, lang)))
    if (!['phone', 'address', 'hours', 'slogan'].includes(name) && !name.startsWith('from_')) assert.ok(value, `${lang} ${name}`);
});

test('prices are written the way each language writes them', () => {
  assert.equal(price('500000', 'FCFA', 'fr'), '500\u00a0000\u00a0FCFA');
  assert.equal(price('1 250 000', 'FCFA', 'en'), '1,250,000\u00a0FCFA');
  assert.equal(price('', 'FCFA', 'fr'), 'Sur devis');
  assert.equal(price('', 'FCFA', 'en'), 'Price on request');
});

test('an offer without an amount says "Sur devis" and nothing else; a number typed later shows', () => {
  const card = (ini: string, lang: 'fr' | 'en') =>
    fill(readFileSync('src/newlook/home.html', 'utf8'), siteValues(readSettings(ini), lang)).match(/<p class="price-label">.*?<\/p>/)![0].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(card(set('diagnostic', ''), 'fr'), 'Sur devis');
  assert.equal(card(set('diagnostic', ''), 'en'), 'Price on request');
  assert.equal(card(set('diagnostic', '500000'), 'fr'), 'à partir de 500 000 FCFA');
  assert.equal(card(set('diagnostic', '500000'), 'en'), 'from 500,000 FCFA');
});

test('with the three amounts empty, no page and no search text shows a price or a currency', () => {
  const empty = ['diagnostic', 'bootcamp', 'conformite'].reduce((ini, key) => ini.replace(new RegExp(`^${key} *=.*$`, 'm'), `${key} =`), FILE);
  // The figures inside a <figure> are the made-up shops and invoices of the examples, not what we charge
  const shown = (f: string) => readFileSync(f, 'utf8').replace(/<figure[^]*?<\/figure>/g, '').replace(/<(script|svg)\b[^]*?<\/\1>/g, '');
  const money = /FCFA|F\s?CFA|\bXAF\b|\bEUR\b|\bUSD\b|\beuros?\b|\bdollars?\b|[€$£]|\{\{currency|à partir de \d|prix en|you know the price|vous connaissez le prix/i;
  for (const lang of ['fr', 'en'] as const) for (const f of ['index.html', 'src/lib/seoPages.json', ...walk('src/newlook')].filter((f) => /\.(html|json)$/.test(f))) {
    assert.doesNotMatch(shown(f), /\{\{currency/, f);
    assert.doesNotMatch(fill(shown(f), siteValues(readSettings(empty), lang)), money, `${f} ${lang}`);
  }
});

test('AI labs come before businesses: menus, opening, choices, search', () => {
  const first = (text: string, labs: string, businesses: string, where: string) => {
    assert.ok(text.includes(labs) && text.includes(businesses), `${where}: one of the two is missing`);
    assert.ok(text.indexOf(labs) < text.indexOf(businesses), where);
  };
  const page = (name: string) => readFileSync(`src/newlook/${name}.html`, 'utf8');
  for (const name of ['home', 'businesses', 'ai-labs', 'training', 'tools']) for (const link of ['nav-link', 'phone-link'])
    first(page(name), `class="${link}" href="/ai-labs"`, `class="${link}" href="/businesses"`, `${name} ${link}`);
  first(page('home'), '<span>for AI labs</span>', '<span>for companies and public services</span>', 'the two offers');
  const choices = [...page('home').matchAll(/class="choice-link" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(choices, ['/ai-labs', '/businesses', '/training']);
  const { pages } = JSON.parse(readFileSync('src/lib/seoPages.json', 'utf8'));
  assert.ok(Object.keys(pages).indexOf('ai-labs') < Object.keys(pages).indexOf('businesses'), 'the sitemap');
  first(pages.home.fr.description, 'labs IA', 'entreprises', 'home, in French');
  first(pages.home.en.description, 'AI labs', 'companies', 'home, in English');
  for (const [, text] of readFileSync('index.html', 'utf8').matchAll(/(?:name|property)="(?:og:)?description" content="([^"]*)"/g)) first(text, 'labs IA', 'entreprises', 'index.html');
});

test('a French question mark stays with its question', () => {
  assert.equal(siteValues(readSettings(set('question_1_fr', 'Puis-je voter ?')), 'fr').question_1, 'Puis-je voter\u00a0?');
});

test('a mistake is refused, in French, naming the setting', () => {
  for (const [key, value] of [['email', 'ganp.proton.me'], ['whatsapp', '12'], ['whatsapp', ''], ['diagnostic', 'cinq cent mille'], ['ville', ''], ['adresse_du_site', 'ganp.cm/']])
    assert.throws(() => readSettings(set(key, value)), new RegExp(`à corriger[^]*${key}`), `${key}=${value}`);
  assert.throws(() => readSettings(`${FILE}\nemial = x@y.cm`), /emial/);
});

test('a file saved by Windows Notepad reads the same', () => {
  assert.deepEqual(readSettings(`\uFEFF${FILE.replace(/\r?\n/g, '\r\n')}`), readSettings(FILE));
});

test('every name a page asks for exists', () => {
  const values = siteValues(readSettings(FILE), 'fr');
  for (const f of ['index.html', 'src/lib/seoPages.json', ...walk('src/newlook')].filter((f) => /\.(html|json)$/.test(f)))
    assert.doesNotMatch(fill(readFileSync(f, 'utf8'), values), /\{\{/, f);
});

test('no page keeps its own copy of a contact detail or a price', () => {
  const s = readSettings(FILE);
  const copies = [s.contact.email, s.contact.whatsapp.replace(/\D/g, ''), s.site.adresse_du_site, 'kemet-ai.vercel.app'];
  for (const f of ['index.html', 'vite.config.ts', 'scripts/seo-pages.mjs', ...walk('src')].filter((f) => /\.(html|json|tsx?|mjs)$/.test(f))) {
    const text = readFileSync(f, 'utf8');
    for (const c of copies) assert.ok(!text.includes(c), `${f} contains ${c}`);
    assert.doesNotMatch(text, /[57][05]0[\s,.\u00a0]000[\s\u00a0]FCFA/, f);
  }
});

test('every page ends on the same violet band, written once', () => {
  for (const page of ['home', 'businesses', 'ai-labs', 'training', 'tools']) {
    const html = readFileSync(`src/newlook/${page}.html`, 'utf8');
    assert.equal(html.split('<!--closing-->').length, 2, page);
    assert.ok(!html.includes('class="contact"'), page);
  }
});

test('the sign | in the text about Anndal starts a new line', () => {
  assert.equal(siteValues(readSettings(set('texte_fr', 'Un. | Deux.')), 'fr').anndal_text, 'Un.\nDeux.');
});
