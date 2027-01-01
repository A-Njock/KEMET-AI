// The woven number of the AI labs page: what the owner types in catalogue.ini, what a visitor may see, and that the drawing
// counts right whatever the amounts are. The values below are invented for the tests and shown nowhere.
// Author: A.Njock
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogueHtml, catalogueStop, drawingOf, readCatalogue, type Drawing } from '../src/lib/catalogue.ts';
import { bricksOf, hems, layout, motif, shape, worthOf } from '../src/newlook/cloth.ts';
import { catalogueModule } from './catalogue-plugin.ts';

const FILE = readFileSync('admin/donnees/catalogue.ini', 'utf8');
type Amounts = (number | string)[];
const texts = ['source', 'consentement', 'limites', 'licence'].flatMap((k) => [`${k}_fr = ${k} fr`, `${k}_en = ${k} en`]).join('\n');
const language = (name: string, [voix = '', texte = '', traduction = '', correction = '']: Amounts, more = '') =>
  `[langue]\nnom = ${name}\nregion_fr = Ouest\nregion_en = West\nvoix = ${voix}\ntexte = ${texte}\ntraduction = ${traduction}\ncorrection = ${correction}\n${more}\n`;
const file = (languages: string, { publier = 'oui' } = {}) => `[publication]\npublier = ${publier}\n[general]\n${texts}\n${languages}`;
const TWO = language('Un', [40, 12000]) + language('Deux', ['', '3 000', 500]);
const problems = (text: string) => readCatalogue(text).problems.join('\n');
const sent = (html: string) => JSON.parse(html.match(/data-catalogue="([^"]*)"/)![1].replace(/&quot;/g, '"').replace(/&#123;/g, '{').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')) as Drawing;

test('the file online is a blank form or a finished one: nothing a visitor sees is half filled or invented', () => {
  const c = readCatalogue(FILE);
  assert.equal(catalogueStop(c), '');
  for (const lang of ['fr', 'en'] as const) assert.ok(!/Exemple|Example|\[/.test(catalogueHtml(c, lang).replace(/data-catalogue="[^"]*"/, '')));
});

test('a blank form shows nothing to a visitor; our own computer draws invented amounts and says so', () => {
  const blank = readCatalogue(file(language('Un', ['[heures]', '[phrases]']), { publier: 'non' }));
  assert.equal(catalogueHtml(blank, 'fr'), '');
  const seen = catalogueHtml(blank, 'fr', true);
  assert.ok(seen.includes('Aperçu avec des chiffres et des textes inventés') && seen.includes('chiffres et textes à remplacer'));
  assert.equal(sent(seen).languages.length, 8);
  assert.match(blank.problems[0], /encore à remplir.*voix \(ligne \d+\).*effacez tout ce qui suit le signe =.*Sur commande/);
});

test('as soon as one amount is real, the preview draws the real ones and never the examples', () => {
  const html = catalogueHtml(readCatalogue(file(language('Un', [7, '[phrases]']), { publier: 'non' })), 'fr', true);
  assert.ok(!html.includes('inventés') && !html.includes('Ewondo') && html.includes('7\u00a0heures'));
});

test('a finished file is shown in both languages, with its totals, without the preview', () => {
  const c = readCatalogue(file(TWO)), fr = catalogueHtml(c, 'fr'), en = catalogueHtml(c, 'en');
  assert.deepEqual(c.problems, []);
  assert.ok(fr.includes('Nos données\u00a0: 2\u00a0langues, plusieurs personnes') && en.includes('Our data: 2\u00a0languages, several people'));
  assert.ok(fr.includes('<td>15\u00a0000\u00a0phrases</td>') && en.includes('<td>15,000\u00a0sentences</td>') && fr.includes('<td>Sur commande</td>') && en.includes('<td>On request</td>'));
  assert.ok(!fr.includes('Aperçu') && !/ en"|source en/.test(fr) && en.includes('source en'));
  assert.deepEqual(sent(fr).languages.map((l) => l.amounts), [[40, 12000, 0], [0, 3000, 500]], 'a kind that nobody has is left out');
  assert.equal(catalogueHtml(c, 'fr', true), fr, 'our own computer shows it as visitors do');
});

test('a language may have its own limits or licence; the others keep the common ones', () => {
  const c = readCatalogue(file(language('Un', [1], 'limites_fr = bruit\nlimites_en = noise') + language('Deux', [1])));
  assert.deepEqual(c.problems, []);
  assert.deepEqual(drawingOf(c, 'en').languages.map((l) => l.promises[2]), [['Known limits', 'noise'], ['Known limits', 'limites en']]);
  assert.match(problems(file(language('Un', [1], 'limites_fr = bruit'))), /limites : remplissez la ligne _fr et la ligne _en/);
});

test('a language without data is drawn as "on request", but not counted, and nothing is claimed about its source or its consent', () => {
  const c = readCatalogue(file(TWO + language('Trois', [], 'consentement_fr = signé\nconsentement_en = signed'))), html = catalogueHtml(c, 'fr');
  assert.deepEqual(c.problems, []);
  assert.ok(html.includes('Nos données\u00a0: 2\u00a0langues'));
  assert.deepEqual(sent(html).languages.map((l) => l.promises.length), [4, 4, 0]);
});

test('source and consent are shown when the file gives them in both languages, and left out when it does not', () => {
  const without = file(TWO).replace(/^(source|consentement)_.*\n/gm, ''), c = readCatalogue(without);
  assert.deepEqual(c.problems, []);
  assert.deepEqual(drawingOf(c, 'fr').languages[0].promises.map(([name]) => name), ['Limites connues', 'Licence']);
  assert.match(problems(file(TWO).replace('source_en = source en\n', '')), /source : remplissez la ligne _fr et la ligne _en/);
  assert.match(problems(file(TWO).replace('limites_en = limites en\n', '')), /limites_en : vide ou absent/);
});

test('the sign | starts a new line', () => {
  assert.equal(drawingOf(readCatalogue(file(TWO).replace('licence fr', 'vente permise | revente interdite')), 'fr').languages[0].promises[3][1], 'vente permise\nrevente interdite');
});

test('what would show a wrong number or break the page is refused, with the place to correct', () => {
  for (const amount of ['12,5', '40 h', 'environ 40', '-3', '1e5', '12 00', '0,500', '0.125', '1.234,567', '1 000 000 000']) assert.match(problems(file(language('Un', [amount]))), /langue 1 \(Un\), voix = .* un nombre entier seul/, amount);
  for (const [typed, n] of [['12 000', 12000], ['12.000', 12000], ['12,000', 12000], ['12\u00a0000', 12000], ['1 200 000', 1200000], ['0', 0], ['007', 7]] as const) assert.equal(readCatalogue(file(language('Un', [typed, 1]))).languages[0].amounts[0], n, typed);
  assert.match(problems(file(language('Un', []))), /aucune quantité/);
  assert.match(problems(file(language('Un', [1]) + language('un', [1]))), /deux fois/);
  assert.match(problems(file(language('Beaucoup trop long', [1]))), /12 lettres au plus/);
  assert.match(problems(file(Array.from({ length: 9 }, (_, i) => language(`L${i}`, [1])).join(''))), /9 langues : 8 au plus/);
  assert.match(problems(file(TWO).replace('licence_en = licence en', '')), /licence_en : vide ou absent/);
  assert.match(problems(file(TWO).replace('source fr', 'appeler le 699 123 456')), /source_fr : .*téléphone/);
  assert.match(problems(`${file(TWO)}suite du texte`), /n’est pas un champ connu/);
  assert.match(problems(file(TWO).replace('[langue]\nnom = Deux', 'nom = Deux')), /nom est écrit deux fois. Une nouvelle langue commence/);
  for (const part of ['[langues]', '[constructor]', '[toString]']) assert.match(problems(file(TWO).replace('[langue]', part)), /n’est pas une partie connue/, part);
  assert.match(problems(file(TWO).replace('[general]', 'publier = non\n[general]')), /publier est écrit deux fois/);
  assert.match(problems(Buffer.from(file(TWO).replace('source fr', 'été'), 'latin1').toString('utf8')), /accents sont abîmés/);
});

test('"publier" decides: oui with a mistake stops the site, non never does', () => {
  const wrong = language('Un', ['12,5']);
  assert.match(catalogueStop(readCatalogue(file(wrong))), /admin\/donnees\/catalogue\.ini à corriger/);
  assert.equal(catalogueHtml(readCatalogue(file(wrong)), 'fr'), '');
  assert.equal(catalogueStop(readCatalogue(file(wrong, { publier: 'non' }))), '');
  assert.match(catalogueStop(readCatalogue(file(TWO, { publier: 'yes' }))), /écrivez oui ou non/);
  assert.equal(catalogueStop(null), '');
  assert.equal(catalogueHtml(null, 'fr', true), '');
});

test('what is typed in the file never becomes code in the page', () => {
  const bad = '<img src=x>"\' {{email}} $&', html = catalogueHtml(readCatalogue(file(TWO).replace('source fr', () => bad)), 'fr');
  assert.ok(!html.includes('<img') && !html.includes('{{'));
  assert.equal(sent(html).languages[0].promises[0][1], bad);
});

test('a phone number or an email address never goes online, and a date or a count is not taken for one', () => {
  const typed = (text: string) => problems(file(TWO).replace('limites fr', text));
  const numbers = ['+237 612 34 56 78', '6 12 34 56 78', '699 12 34 56', '699 123 456', '237 699 123 456', '237699123456', '00237699123456', '699-12-34-56', '699/12/34/56', '699.12.34.56',
    '(237) 699 12 34 56', '222 23 45 67', '06 12 34 56 78', '138 0013 8000', '66 12 34 56', '699 12 34 56 / 677 12 34 56'];
  for (const text of [...numbers, 'a.b@exemple.cm']) assert.match(typed(`au ${text} demain`), /limites_fr : .*à retirer/, text);
  for (const text of ['1 200 000 mots, du 03 2026 au 12 2026', 'du 01/03/2026 - 02/04/2026, puis 03/2026 - 12/2026, 2026-03-01 14:30', 'https://exemple.org/l?a=b&c=600112233', 'Étɛ́ ŋgɔ̀n « ça » ?']) assert.equal(typed(text), '', text);
  assert.match(typed('abc?def'), /lettre spéciale/);
});

test('texts get printed apostrophes, and French spaces in French only', () => {
  const c = readCatalogue(file(TWO).replace('licence fr', "l'achat : oui").replace('licence en', "buyer's use : yes"));
  assert.deepEqual([drawingOf(c, 'fr'), drawingOf(c, 'en')].map((d) => d.languages[0].promises[3][1]), ['l’achat\u00a0: oui', 'buyer’s use : yes']);
});

test('the page keeps one place for the woven number, between the languages and the services', () => {
  const page = readFileSync('src/newlook/ai-labs.html', 'utf8');
  assert.equal(page.split('<!--catalogue-->').length, 2);
  assert.match(page, /section-languages[^]*<!--catalogue-->\r?\n<section class="section section-services">/);
});

test('the drawing code reaches visitors only when the number is published', () => {
  assert.ok(catalogueModule(readCatalogue(file(TWO)), false).startsWith("export { drawCatalogue as draw } from '/src/newlook/woven.ts';\n"));
  assert.ok(catalogueModule(readCatalogue(file(TWO, { publier: 'non' })), false).startsWith('export const draw = null;\n'));
  assert.equal(catalogueModule(null, true), 'export const draw = null;\nexport default {"fr":"","en":""};');
});

// Amounts of every size, from one hour to millions of sentences, for one to eight languages
const CASES = [[1], [1, 1], [3, 0, 2], [9], [79], [80], [81, 1], [64, 41, 52, 23, 18, 0, 12, 30], [9200, 6400, 5100, 3300, 2600, 1900, 0, 7800], [620, 380, 0, 140, 0, 0, 0, 910], [1234, 5678, 91], [99999], [100000, 1], [1111111, 2222222], [999999999], [40500000], [41500000], [42500000, 1], Array(8).fill(999999999),
  ...Array.from({ length: 60 }, (_, i) => Array.from({ length: 1 + (i % 8) }, (_, j) => Math.floor(10 ** ((i * 7 + j * 3) % 60 / 10) * (1 + ((i * 31 + j * 17) % 9)))))];

test('every total can be drawn: each language has the bricks it is worth, all inside the picture', () => {
  for (const amounts of CASES) {
    const worth = worthOf(amounts), counts = amounts.map((a) => bricksOf(a, worth)), total = amounts.reduce((a, b) => a + b, 0), all = counts.reduce((a, b) => a + b, 0), name = `${amounts}`;
    amounts.forEach((a, i) => {
      if (!a) return assert.equal(counts[i], 0, name);
      const said = (counts[i] * worth.step) / worth.many;
      if (worth.exact) assert.equal(said, a, name); else assert.ok(Math.abs(said - a) <= Math.max(worth.step / 2, worth.step - a), name);
    });
    assert.ok(all >= 80 && all <= 400, `${name}: ${all} bricks`);
    for (const [width, side] of [[1152, 178], [774, 168], [280, 0]]) {
      const next = layout(total, counts, width, 268, side), got = amounts.map((_, i) => next.bricks.filter((b) => b.lang === i).length);
      assert.deepEqual(got, counts, name);
      assert.ok(next.width <= width - side + 0.01 && next.height <= 268.01, name);
      for (const b of next.bricks) assert.ok([b.cx, b.cy, b.w, b.h].every(Number.isFinite) && b.cx >= 0 && b.cx <= next.width && b.cy >= 0 && b.cy <= next.height && !/NaN|Infinity/.test(shape(b.pts)), name);
      const feet = hems(next, amounts.length);
      amounts.forEach((a, i) => assert.equal(feet[i].length > 0, a > 0, `${name}: the threads of language ${i}`));
    }
  }
});

test('written and translated sentences count in the same bricks whenever both totals allow it', () => {
  const step = (a: number[], b: number[]) => [worthOf(a, b).step, worthOf(b, a).step];
  assert.deepEqual(step([9200, 6400], [8100, 7000]), [50, 50]);
  for (const [a, b] of [[[30000], [25000]], [[36300], [29017]]]) { const [x, y] = step(a, b); assert.equal(x, y); }
  assert.deepEqual(worthOf([36300], [29017]), { step: 100, many: 1, exact: true }, 'each says for itself whether it is rounded');
  assert.equal(worthOf([29017], [36300]).exact, false);
  assert.deepEqual(worthOf([1000000], [40]), worthOf([1000000]), 'too far apart: each keeps its own, written beside it');
});

test('the eight signs differ and hold no broken number', () => {
  const signs = Array.from({ length: 8 }, (_, i) => motif(i, 12, 7));
  assert.equal(new Set(signs).size, 8);
  assert.ok(signs.every((s) => !/NaN|undefined/.test(s)));
});
