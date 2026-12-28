// The owner's settings file (admin/site.ini): what it accepts, what it refuses, and that no page keeps its own copy.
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
    if (!['phone', 'address', 'hours', 'slogan'].includes(name)) assert.ok(value, `${lang} ${name}`);
});

test('prices are written the way each language writes them', () => {
  assert.equal(price('500000', 'FCFA', 'fr'), '500\u00a0000\u00a0FCFA');
  assert.equal(price('1 250 000', 'FCFA', 'en'), '1,250,000\u00a0FCFA');
  assert.equal(price('', 'FCFA', 'fr'), 'Sur devis');
  assert.equal(siteValues(readSettings(set('diagnostic', '')), 'en').from_diagnostic, 'price');
  assert.equal(siteValues(readSettings(set('conformite', '300000')), 'fr').from_compliance, 'à partir de');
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
