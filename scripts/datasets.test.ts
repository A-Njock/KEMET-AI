// The datasets of admin/donnees: what Excel and Notepad really write, what is refused, and what a visitor may see.
// The values below are invented for the tests and shown nowhere.
// Author: A.Njock
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { datasetsHtml, figure, readCells, readDataset, readSample, readSheet, recording, stopMessage } from '../src/lib/datasets.ts';
import { datasetsModule, openDatasets } from './datasets-plugin.ts';

const SHEET = readFileSync('admin/donnees/modele/fiche.ini', 'utf8');
const SAMPLE = readFileSync('admin/donnees/modele/echantillon.csv', 'utf8');
// The template with every [ ] filled in, then the fields we want to change
const sheet = (change: Record<string, string> = {}) =>
  Object.entries({ publier: 'oui', chiffre_1: '12000', chiffre_2: '12,5', chiffre_3: '7', score: '31 %', ...change })
    .reduce((text, [k, v]) => text.replace(new RegExp(`^${k} *=.*$`, 'm'), () => `${k} = ${v}`), SHEET.replace(/^(\w+) = \[.*\]\r?$/gm, '$1 = essai $1'));
const CSV = 'langue,audio,phrase,traduction_fr,traduction_en\r\nessai,a.mp3,abc,def,ghi\r\n';
const set = (files: Partial<Parameters<typeof readDataset>[0]> = {}) => readDataset({ folder: 'essai', sheet: sheet(), sample: CSV, audio: ['a.mp3'], ...files });
const problems = (files: Parameters<typeof set>[0]) => set(files).problems.join('\n');

test('the template is not published, shows nothing to a visitor, and previews every place to fill in', () => {
  const template = readDataset({ folder: 'modele', sheet: SHEET, sample: SAMPLE, audio: [] });
  assert.equal(template.publish, false);
  assert.equal(stopMessage([template]), '');
  for (const lang of ['fr', 'en'] as const) assert.equal(datasetsHtml([template], lang), '');
  const seen = datasetsHtml([template], 'fr', true);
  for (const words of ['Aperçu : modèle à remplir', '[phrase en ewondo]', '[réponse de l’IA', 'Fiche', 'Extrait à regarder', 'Résultat']) assert.ok(seen.includes(words), words);
});

test('the template alone: nothing in it could pass for a real value, and its only problems are the fields to fill in', () => {
  for (const line of SHEET.split(/\r?\n/).filter((l) => /^\w+ *=/.test(l))) assert.match(line, /= *(\[.+\]|non)?$/);
  for (const cell of readCells(SAMPLE).cells.slice(1).flat()) assert.match(cell, /^(\[.+\])?$/);
  for (const p of readDataset({ folder: 'modele', sheet: SHEET, sample: SAMPLE, audio: [] }).problems) assert.match(p, /encore à remplir/);
});

test('"publier = oui" on a template that is not filled in stops the build and names the file and the fields', () => {
  const stop = stopMessage([set({ sheet: SHEET.replace('publier = non', 'publier = oui'), sample: SAMPLE })]);
  assert.match(stop, /admin\/donnees\/essai à corriger/);
  assert.match(stop, /fiche\.ini, encore à remplir[^\n]*nom_fr \(ligne \d+\)/);
  assert.match(stop, /echantillon\.csv, encore à remplir[^\n]*phrase \(ligne 2\)/);
});

test('a filled dataset is shown in both languages, without the preview', () => {
  const d = set();
  assert.deepEqual(d.problems, []);
  const fr = datasetsHtml([d], 'fr'), en = datasetsHtml([d], 'en');
  assert.ok(fr.includes('Demander un échantillon') && fr.includes('essai nom_fr') && !fr.includes('essai nom_en'));
  assert.ok(en.includes('Ask for a sample') && en.includes('essai nom_en') && !en.includes('essai nom_fr'));
  assert.ok(!fr.includes('Aperçu') && !fr.includes('data-todo'));
  assert.ok(fr.includes(encodeURIComponent('« essai nom_fr »')));
  assert.ok(fr.includes('preload="none"') && fr.includes(recording('essai', 'a.mp3')));
  assert.equal(datasetsHtml([d], 'fr', true), fr, 'our own computer shows a published dataset as visitors see it');
});

test('optional fields left empty are not shown, half-filled ones are refused', () => {
  const d = set({ sheet: sheet({ contenu_fr: '', contenu_en: '', score: '', score_texte_fr: '', score_texte_en: '', chiffre_3: '', chiffre_3_fr: '', chiffre_3_en: '' }) });
  assert.deepEqual(d.problems, []);
  assert.ok(!/Contenu|Résultat/.test(datasetsHtml([d], 'fr')));
  assert.match(problems({ sheet: sheet({ contenu_en: '' }) }), /contenu_en : vide/);
  assert.match(problems({ sheet: sheet({ score_texte_fr: '' }) }), /score_texte_fr : vide/);
  assert.match(problems({ sheet: sheet({ licence_fr: '' }) }), /licence_fr : vide/);
  assert.match(problems({ sheet: SHEET.replace(/^licence_en.*$/m, '') }), /licence_en : vide ou absent/);
});

test('several datasets follow one another, with links to each', () => {
  const html = datasetsHtml([set(), set({ folder: 'Voix été' }), set({ folder: 'caché', sheet: sheet({ publier: 'non' }) })], 'fr');
  assert.equal(html.split('<article').length, 3);
  assert.ok(html.includes('href="#donnees-voix-ete"') && html.includes('id="donnees-voix-ete"'));
  assert.ok(!html.includes('cach'));
});

test('publier says yes or no, nothing else', () => {
  assert.equal(set({ sheet: sheet({ publier: 'OUI' }) }).publish, true);
  for (const word of ['', 'yes', 'oui !']) assert.match(stopMessage([set({ sheet: sheet({ publier: word }) })]), /publier : écrivez oui ou non/, word);
});

test('a dataset that is not published never stops the build, whatever is wrong in it', () => {
  assert.equal(stopMessage([set({ sheet: sheet({ publier: 'non', licence_fr: '' }), sample: '\uFFFD' })]), '');
});

test('a missing or misnamed file is said clearly', () => {
  assert.match(stopMessage([set({ sheet: undefined, others: ['fiche.ini.txt'] })]), /fiche\.ini : le fichier manque\. Il y a « fiche\.ini\.txt » : renommez-le/);
  assert.match(problems({ sample: undefined, others: ['echantillon.xlsx'] }), /echantillon\.csv : le fichier manque.*CSV UTF-8/);
});

test('a sheet line cut in two, unknown or written twice is refused with its line number', () => {
  assert.match(readSheet('publier = oui\nla suite du texte').problems[0], /ligne 2 : « la suite du texte »/);
  assert.match(readSheet('license_fr = x').problems[0], /ligne 1/);
  assert.match(readSheet('nom_fr = x\nnom_fr = y').problems[0], /deux fois/);
});

test('the sample reads the same with a comma, a semicolon or a tab, and with the marks Excel and Windows add', () => {
  const rows = [['phrase', 'traduction_fr'], ['un, deux ; "trois"', 'ligne 1\nligne 2']];
  for (const sep of [',', ';', '\t']) for (const end of ['\n', '\r\n']) for (const start of ['', '\uFEFF', `sep=${sep}${end}`]) {
    const text = start + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(sep)).join(end) + end;
    const { rows: read, problems } = readSample(text);
    assert.deepEqual(problems, []);
    assert.equal(read.length, 1);
    assert.equal(read[0].phrase, rows[1][0]);
    assert.equal(read[0].traduction_fr, 'ligne 1\nligne 2');
  }
});

test('columns in another order, titles typed by hand, empty lines and empty columns are fine', () => {
  const { rows, problems } = readSample('Traduction FR;;Phrase;Réponse IA\n;;;\nb;;a;\n;;;\n');
  assert.deepEqual([rows, problems], [[{ traduction_fr: 'b', phrase: 'a' }], []]);
});

test('a mistake in the sample gives the line that Excel shows', () => {
  const wrong = (text: string, audio: string[] = []) => readSample(text, audio).problems.join('\n');
  assert.match(wrong('phrase,nom\nabc,x'), /colonne « nom » inconnue/);
  assert.match(wrong('phrase,phrase\na,b'), /deux fois/);
  assert.match(wrong('phrase\nabc\n\ndef,ghi'), /ligne 4 : « ghi » est dans une colonne sans titre/);
  assert.match(wrong('question,reponse_ia,correction_fr\na,b,c'), /ligne 2, correction_en : vide/);
  assert.match(wrong('phrase,traduction_fr\n,b'), /ligne 2 : il manque la phrase/);
  assert.match(wrong('phrase\n"abc'), /guillemet/);
  assert.match(wrong('phrase\n#NAME?'), /formule/);
  assert.match(wrong('phrase\n'), /aucun exemple/);
  assert.match(wrong(''), /vide/);
  assert.match(wrong(`phrase\n${'a\n'.repeat(11)}`), /11 exemples : 10 au plus/);
});

test('a recording must be in the folder, under the exact name, in a format every phone plays', () => {
  assert.match(problems({ audio: [] }), /ligne 2, audio : le fichier « a\.mp3 » n’est pas dans le dossier/);
  assert.match(problems({ audio: ['A.mp3'] }), /majuscules/);
  for (const name of ['a.ogg', 'é.mp3', '../a.mp3', 'a#b.mp3']) assert.match(problems({ sample: `audio\n${name}`, audio: [name] }), /nom accepté/, name);
});

test('a file that lost its accents is refused, with the way to save it', () => {
  const old = (text: string) => Buffer.from(text, 'latin1').toString('utf8');
  assert.match(problems({ sample: old('phrase\né') }), /accents sont abîmés.*CSV UTF-8/);
  assert.match(problems({ sample: Buffer.from('\uFEFFphrase\nabc', 'utf16le').toString('utf8') }), /CSV UTF-8/);
  assert.match(problems({ sample: 'phrase\nÃ©tÃ©' }), /CSV UTF-8/);
  assert.match(problems({ sheet: old(sheet({ nom_fr: 'é' })) }), /fiche\.ini : les accents.*UTF-8/);
  for (const word of ['abc?def', '???a']) assert.match(problems({ sample: `phrase\n${word}` }), /lettre spéciale/, word);
  assert.deepEqual(set({ sample: 'phrase\nÉtɛ́ ŋgɔ̀n « ça » ?' }).problems, []);
});

test('a phone number or an email address never goes online', () => {
  const numbers = ['+237 612 34 56 78', '6 12 34 56 78', '699 12 34 56', '699 123 456', '237 699 123 456', '237699123456', '00237699123456', '699-12-34-56', '699/12/34/56', '699.12.34.56',
    '(237) 699 12 34 56', '222 23 45 67', '06 12 34 56 78', '138 0013 8000', '66 12 34 56', '699 12 34 56 / 677 12 34 56'];
  for (const text of [...numbers.map((n) => `au ${n} demain`), 'a.b@exemple.cm']) {
    assert.match(problems({ sample: `phrase\n${text}` }), /à retirer/, text);
    assert.match(problems({ sheet: sheet({ collecte_fr: `voir ${text}` }) }), /à retirer/, text);
  }
  assert.deepEqual(set({ sheet: sheet({ quantite_fr: '1 200 000 mots, du 03 2026 au 12 2026', collecte_fr: 'du 01/03/2026 - 02/04/2026, puis 03/2026 - 12/2026, 2026-03-01 14:30', format_fr: 'WAV, 16 000 Hz, 16 bits', chiffre_1: '1 200 000 000', licence_fr: 'https://exemple.org/l?a=b&c=600112233' }) }).problems, []);
});

test('what is typed in the files never becomes code in the page', () => {
  const bad = '<img src=x onerror=alert(1)>"\' {{email}} $& <a/b>';
  const rated = `question,reponse_ia,modele_ia,correction_fr,correction_en\n${Array(5).fill(`"${bad.replace(/"/g, '""')}"`).join(',')}`;
  const html = datasetsHtml([set({ sheet: sheet({ nom_fr: bad, phrase_fr: bad, langues_fr: bad, score: bad, chiffre_1: bad }), sample: rated })], 'fr');
  assert.ok(html.includes('&lt;img') && !html.includes('<img') && !html.includes('<a/b>'));
  assert.equal(html.split('{{email}}').length, 2, 'only our own link names the address');
});

test('a rated answer keeps its texts, with the correction in the language of the page and what the exchange means', () => {
  const d = set({ sample: 'langue,question,reponse_ia,correction_fr,correction_en,traduction_en\nFrançais,q,r,non,no,meaning', audio: [] });
  assert.deepEqual(d.problems, []);
  assert.match(datasetsHtml([d], 'fr'), /<dd translate="no">q<[^]*<dd translate="no">r<[^]*<dd>non<[^]*Question et réponse, en anglais<[^]*>meaning</);
  const en = datasetsHtml([d], 'en');
  assert.match(en, /<dd>no<[^]*Question and answer, in English<[^]*>meaning</);
  assert.ok(en.includes('Example 1 · French') && !en.includes('Français'));
});

test('an AI answer is shown as it was copied, brackets included; only the cell of the template is still to fill in', () => {
  const rated = (answer: string) => set({ sample: `question,reponse_ia,correction_fr,correction_en\nq,"${answer}",c,c`, audio: [] });
  for (const answer of ['voir [1] et [2]', 'Cher [Votre nom], lisez [ici](https://exemple.org)', "l'été : oui"]) {
    assert.deepEqual(rated(answer).problems, [], answer);
    const html = datasetsHtml([rated(answer)], 'fr');
    assert.ok(html.includes(`>${answer}<`) && !html.includes('data-todo'), answer);
  }
  assert.match(rated('[réponse de l’IA]').problems.join(), /encore à remplir.*reponse_ia/);
  assert.match(rated('appelez le 699 123 456').problems.join(), /choisissez un autre exemple/);
});

test('what we write around the sample gets printed apostrophes and French spaces, the sentence itself stays as typed', () => {
  const html = datasetsHtml([set({ sheet: sheet({ personnes_fr: "des gens d'ici" }), sample: "phrase,traduction_fr\na'b ?,J'ai faim : tu viens ?", audio: [] })], 'fr');
  for (const words of ['des gens d’ici', ">a'b ?<", 'J’ai faim\u00a0: tu viens\u00a0?']) assert.ok(html.includes(words), words);
});

test('a file that has no place in a public folder is named, even when it is only an unused recording', () => {
  const others = ['fiche.ini', 'echantillon.csv', 'a.mp3', 'desktop.ini'];
  assert.deepEqual(set({ others }).problems, []);
  for (const name of ['accord-signe.pdf', 'entretien-complet.mp3', 'echantillon.xlsx']) assert.match(stopMessage([set({ others: [...others, name] })]), new RegExp(`« ${name} » n’est ni la fiche`), name);
});

test('a folder name that would break the build is refused in plain words', () => {
  const d = set({ folder: 'voix #1' });
  assert.match(stopMessage([d]), /nom du dossier/);
  assert.ok(!datasetsHtml([d], 'fr', true).includes('src='));
  assert.deepEqual(set({ folder: 'données+x 100%' }).problems, []);
});

test('figures are written the way each language writes them', () => {
  assert.deepEqual([figure('1 500', 'en'), figure('1,500', 'fr'), figure('1500', 'en'), figure('0,125', 'fr'), figure('12 000', 'fr'), figure('12000', 'en'), figure('12,5', 'en'), figure('12.5%', 'fr'), figure('31 %', 'en'), figure('2026', 'en')], ['1,500', '1\u00a0500', '1500', '0,125', '12\u00a0000', '12,000', '12.5', '12,5\u00a0%', '31%', '2026']);
});

test('only the published dataset leaves the folder, with the recordings it plays', () => {
  const root = mkdtempSync(join(tmpdir(), 'donnees-'));
  try {
    for (const [folder, publier] of [['b vu', 'oui'], ['a cache', 'non']]) {
      mkdirSync(join(root, folder));
      writeFileSync(join(root, folder, 'fiche.ini'), sheet({ publier, nom_fr: folder }));
      writeFileSync(join(root, folder, 'echantillon.csv'), CSV);
      for (const f of ['a.mp3', ...(publier === 'non' ? ['autre.mp3'] : [])]) writeFileSync(join(root, folder, f), '');
    }
    writeFileSync(join(root, 'LISEZ-MOI.txt'), '');
    const datasets = openDatasets(root), code = datasetsModule(datasets, false);
    assert.deepEqual(datasets.map((d) => d.folder), ['a cache', 'b vu']);
    assert.ok(code.startsWith('import a0 from "/admin/donnees/b vu/a.mp3?url";\nexport default {'));
    assert.ok(!/cache|autre/.test(code) && code.includes('src=\\"" + a0 + "\\"'));
  } finally { rmSync(root, { recursive: true }); }
  assert.deepEqual(openDatasets(join(root, 'absent')), []);
  assert.equal(datasetsModule([], false), 'export default {"fr":"","en":""};');
});

test('the page keeps one place for the datasets, between the languages and the services', () => {
  const page = readFileSync('src/newlook/ai-labs.html', 'utf8');
  assert.equal(page.split('<!--donnees-->').length, 2);
  assert.match(page, /section-languages[^]*<!--donnees-->\r?\n<section class="section section-services">/);
});
