// Reads the datasets we show to AI labs (admin/donnees: one folder each, with a sheet and a small sample) and writes
// their part of the AI labs page. It never opens a file itself: scripts/datasets-plugin.ts does, when the site is built.
// What is wrong is said in French, naming the file and the field, because the owner fills these files himself.
// Author: A.Njock
import { escapeHtml } from './siteSettings.mjs';

export type Lang = 'fr' | 'en';
type Fields = Record<string, string>;
export type Files = { folder: string; sheet?: string; sample?: string; audio: string[]; others?: string[] };
/** publish is null when the sheet does not say clearly yes or no */
export type Dataset = { folder: string; publish: boolean | null; sheet: Fields; rows: Fields[]; audio: string[]; problems: string[] };

export const SHEET_FILE = 'fiche.ini', SAMPLE_FILE = 'echantillon.csv', MOST_ROWS = 10;

// The lines of the sheet, in the order a buyer reads them. Each one is written in both languages: langues_fr, langues_en...
const LINES: Record<string, { fr: string; en: string; optional?: true }> = {
  langues: { fr: 'Langues', en: 'Languages' },
  quantite: { fr: 'Quantité', en: 'Amount' },
  contenu: { fr: 'Contenu', en: 'Content', optional: true },
  format: { fr: 'Format', en: 'Format' },
  personnes: { fr: 'Contributeurs', en: 'Contributors' },
  collecte: { fr: 'Collecte', en: 'Collection' },
  controle: { fr: 'Vérification', en: 'Quality control' },
  consentement: { fr: 'Consentement et origine', en: 'Consent and origin' },
  licence: { fr: 'Licence', en: 'Licence' },
  usages_interdits: { fr: 'Usages interdits', en: 'Prohibited uses' },
  limites: { fr: 'Limites connues', en: 'Known limits', optional: true },
  version: { fr: 'Version', en: 'Version' },
};
const FIGURES = [1, 2, 3, 4].map((n) => `chiffre_${n}`);
// A number and its words: filled together or left empty together
const GROUPS = [...FIGURES.map((f) => [f, `${f}_fr`, `${f}_en`]), ['score', 'score_texte_fr', 'score_texte_en']];
const REQUIRED = ['nom', 'phrase', ...Object.keys(LINES).filter((k) => !LINES[k].optional)].flatMap((k) => [`${k}_fr`, `${k}_en`]);
const PAIRS = Object.keys(LINES).filter((k) => LINES[k].optional).map((k) => [`${k}_fr`, `${k}_en`]);
const KEYS = new Set(['publier', ...REQUIRED, ...PAIRS.flat(), ...GROUPS.flat()]);

const RATED = ['question', 'reponse_ia', 'correction_fr', 'correction_en'];
const COLUMNS = ['langue', 'audio', 'phrase', 'traduction_fr', 'traduction_en', 'question', 'reponse_ia', 'modele_ia', 'correction_fr', 'correction_en'];

/** A file whose accents were lost: Excel and Notepad do it when they save in an old format. */
const badLetters = (text: string) => /[\uFFFD\0]|Ã[\u0080-\u00BF]|â€/.test(text);

const TO_FILL = 'à remplir';
// What is left to fill in is said once per file, not once per field
const toFill = (places: string[]) => (places.length ? [`encore à remplir, entre crochets [ ] : ${places.join(' ; ')}. Un champ facultatif peut rester vide. Pour noter un rire ou un bruit, mettez des parenthèses`] : []);

// A question or an AI's answer is copied as it is, [1] or [Name] included: only a cell still wholly in brackets is ours to fill in
const COPIED = ['question', 'reponse_ia'];
const WHOLE = /^\[[^\]]*\]$/;

// A phone number however it is spaced: nine digits or more in a row, or pairs. Dates are set aside first
const DATES = /(?<!\d|\d[./-])(?:(?:\d{1,2}[./-]){1,2}(?:19|20)\d\d|(?:19|20)\d\d-\d\d-\d\d)(?!\d|[./-]\d)/g;
function holdsPhone(text: string): boolean {
  const line = text.replace(DATES, 'date');
  return /(?<!\d|\d[\s.-])\d\d(?:[\s.-]\d\d){3}(?!\d|[\s.-]\d)/.test(line) || /\d{9}|\+\d{8}/.test(line.replace(/(\d)[\s()./\u2010-\u2014-]{1,2}(?=\d)/g, '$1'));
}
// Counts and the date in a model's name are long numbers too
const NUMBERS = /^(chiffre_\d|score|modele_ia)$/;

/** What stops a value from being published, or ''. */
function flaw(value: string, field: string): string {
  const text = value.replace(/https?:\S+/g, '');
  if ((COPIED.includes(field) ? WHOLE : /[[\]]/).test(text)) return TO_FILL;
  if (/[^\s@]+@[^\s@]+\.\w/.test(text) || (!NUMBERS.test(field) && holdsPhone(text))) return `on dirait une adresse e-mail ou un numéro de téléphone : ${COPIED.includes(field) ? 'choisissez un autre exemple' : 'à retirer'}`;
  if (/\?\p{L}/u.test(text)) return '« ? » collé devant une lettre : une lettre spéciale a été perdue à l’enregistrement. Remettez-la, puis enregistrez en UTF-8';
  if (/^#(NAME|NOM)\?$/.test(text)) return 'Excel a pris ce texte pour une formule. Mettez une apostrophe devant';
  return '';
}

/** The sheet: "name = value" lines, notes after #. */
export function readSheet(text: string): { values: Fields; problems: string[] } {
  const values: Fields = {}, problems: string[] = [], left: string[] = [];
  text.replace(/^\uFEFF/, '').split(/\r\n?|\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || /^[#;[]/.test(line)) return;
    const at = line.indexOf('='), key = line.slice(0, at).trim();
    if (at < 1 || !KEYS.has(key)) return problems.push(`ligne ${i + 1} : « ${line.slice(0, 40)} » n’est pas un champ connu. Chaque texte tient sur une seule ligne, après son signe =`);
    if (key in values) problems.push(`ligne ${i + 1} : ${key} est écrit deux fois`);
    values[key] = line.slice(at + 1).trim();
    const wrong = flaw(values[key], key);
    if (wrong === TO_FILL) left.push(`${key} (ligne ${i + 1})`);
    else if (wrong) problems.push(`ligne ${i + 1}, ${key} : ${wrong}`);
  });
  const missing = (key: string) => problems.push(`${key} : vide ou absent`);
  REQUIRED.filter((k) => !values[k]).forEach(missing);
  for (const group of [...GROUPS, ...PAIRS]) if (group.some((k) => values[k])) group.filter((k) => !values[k]).forEach(missing);
  return { values, problems: [...toFill(left), ...problems] };
}

/** The cells of a CSV file as Excel writes it: comma, semicolon or tab, quotes, line breaks inside a cell. */
export function readCells(text: string): { cells: string[][]; unclosed: boolean } {
  let body = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const told = body.match(/^"?sep=(.)"?\n/i);
  if (told) body = body.slice(told[0].length);
  const head = body.trimStart().split('\n')[0].replace(/"[^"]*"/g, '');
  const sep = told?.[1] ?? [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const cells: string[][] = [[]];
  let cell = '', quoted = false;
  const endCell = () => { cells[cells.length - 1].push(cell.trim()); cell = ''; };
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (body[i + 1] === '"') { cell += c; i++; }
      else quoted = false;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === sep) endCell();
    else if (c === '\n') { endCell(); cells.push([]); }
    else cell += c;
  }
  endCell();
  return { cells, unclosed: quoted };
}

const plain = (title: string) => title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/[\s-]+/g, '_');

const RECORDING = /^[\w .()-]+\.(mp3|m4a|wav)$/i;

/** The sample: one item per line. Line and column names in the messages are those Excel shows. */
export function readSample(text: string, audio: string[] = []): { rows: Fields[]; problems: string[] } {
  const { cells, unclosed } = readCells(text);
  const problems: string[] = [], rows: Fields[] = [], left: string[] = [];
  if (unclosed) problems.push('un guillemet " ouvert n’est jamais refermé');
  const top = cells.findIndex((r) => r.some(Boolean));
  if (top < 0) return { rows, problems: ['le fichier est vide'] };
  const titles = cells[top].map(plain);
  titles.forEach((t, i) => {
    if (t && !COLUMNS.includes(t)) problems.push(`colonne « ${cells[top][i].slice(0, 40)} » inconnue. Colonnes possibles : ${COLUMNS.join(', ')}`);
    else if (t && titles.indexOf(t) < i) problems.push(`la colonne ${t} est là deux fois`);
  });
  cells.slice(top + 1).forEach((r, i) => {
    if (!r.some(Boolean)) return;
    const row: Fields = {}, where = `ligne ${top + i + 2}`;
    r.forEach((value, n) => {
      if (!value) return;
      if (!titles[n]) return problems.push(`${where} : « ${value.slice(0, 40)} » est dans une colonne sans titre`);
      row[titles[n]] = value;
      const wrong = flaw(value, titles[n]);
      if (wrong === TO_FILL) left.push(`${titles[n]} (${where})`);
      else if (wrong) problems.push(`${where}, ${titles[n]} : ${wrong}`);
      else if (titles[n] === 'audio') {
        if (!RECORDING.test(value)) problems.push(`${where}, audio : « ${value} » n’est pas un nom accepté. Il finit par .mp3, .m4a ou .wav, sans accent`);
        else if (!audio.includes(value)) problems.push(`${where}, audio : le fichier « ${value} » n’est pas dans le dossier (majuscules et minuscules comptent)`);
      }
    });
    if (RATED.some((name) => row[name])) {
      for (const name of RATED) if (!row[name]) problems.push(`${where}, ${name} : vide. Une réponse d’IA se montre avec la question, la réponse et la correction en français et en anglais`);
    } else if (!row.phrase && !row.audio) problems.push(`${where} : il manque la phrase ou l’enregistrement`);
    rows.push(row);
  });
  if (!rows.length) problems.push('aucun exemple sous la ligne des titres');
  if (rows.length > MOST_ROWS) problems.push(`${rows.length} exemples : ${MOST_ROWS} au plus. Le reste du jeu ne doit pas être ici, ce dossier est public`);
  return { rows, problems: [...toFill(left), ...problems] };
}

export function readDataset({ folder, sheet, sample, audio, others = [] }: Files): Dataset {
  const problems: string[] = [];
  const read = <T extends { problems: string[] }>(name: string, text: string | undefined, reader: (text: string) => T): T | undefined => {
    if (text === undefined) {
      const near = others.find((f) => f.startsWith(name.split('.')[0]));
      problems.push(`${name} : le fichier manque${near ? `. Il y a « ${near} » : ${/\.xls/i.test(near) ? 'dans Excel, enregistrez-le en « CSV UTF-8 »' : 'renommez-le'}` : ''}`);
      return;
    }
    const out = reader(text);
    if (badLetters(text)) problems.push(`${name} : les accents sont abîmés. ${name === SAMPLE_FILE ? 'Dans Excel : Enregistrer sous, type « CSV UTF-8 »' : 'Dans le Bloc-notes : Enregistrer sous, encodage UTF-8'}`);
    else problems.push(...out.problems.map((p) => `${name}, ${p}`));
    return out;
  };
  const badName = /[#?]/.test(folder);
  if (badName) problems.push('nom du dossier : seulement des lettres, des chiffres et des tirets, sans « # »');
  const values = read(SHEET_FILE, sheet, readSheet)?.values ?? {};
  const rows = read(SAMPLE_FILE, sample, (text) => readSample(text, audio))?.rows ?? [];
  // The folder is public: a signed agreement, a whole interview or an Excel file left in it must be seen before it is sent
  others.filter((f) => ![SHEET_FILE, SAMPLE_FILE].includes(f) && !rows.some((r) => r.audio === f) && !/^(\.|desktop\.ini$|thumbs\.db$)/i.test(f))
    .forEach((f) => problems.push(`« ${f} » n’est ni la fiche, ni l’extrait, ni un enregistrement nommé dans la colonne audio. Ce dossier est public : sortez ce fichier avant d’envoyer le dossier sur GitHub`));
  const word = (values.publier ?? '').toLowerCase();
  const publish = word === 'oui' ? true : word === 'non' ? false : null;
  if (publish === null && sheet !== undefined) problems.unshift(`${SHEET_FILE}, publier : écrivez oui ou non`);
  return { folder, publish, sheet: values, rows, audio: badName ? [] : audio.filter((f) => RECORDING.test(f)), problems };
}

/** One message for everything that must stop the build, or '' when the site can go online. */
export function stopMessage(datasets: Dataset[]): string {
  return datasets.filter((d) => d.publish !== false && d.problems.length)
    .map((d) => `admin/donnees/${d.folder} à corriger avant de publier :\n  - ${d.problems.join('\n  - ')}`).join('\n');
}

// Safe in the page: no tag, no {{setting}}, and what is left to fill in shows as such in the preview
const safe = (text: string, left: RegExp = /\[[^\]]*\]/g) => escapeHtml(text).replace(/\{/g, '&#123;').replace(left, '<span class="data-todo">$&</span>');
// The owner types a straight apostrophe and an ordinary space before ? ! : ; and the page shows the printed ones
const printed = (text: string, lang: Lang) => (lang === 'fr' ? text.replace(/ ([?!:;»])/g, '\u00a0$1') : text).replace(/(\p{L})'(?=\p{L})/gu, '$1’');
const sheetText = (text: string, lang: Lang) => safe(printed(text, lang).replace(/\s*\|\s*/g, '\n'));
// One "langue" column serves both pages. Of the languages the page names, only these two change their name
const languageName = (text: string, lang: Lang) => (lang === 'fr' ? text : text.replace(/français/gi, 'French').replace(/anglais/gi, 'English'));

/** 12000 becomes 12 000 or 12,000, 1 500 becomes 1,500 in English, and 12,5 becomes 12.5 in English. Anything else stays as it was typed. */
export function figure(value: string, lang: Lang): string {
  const grouped = /^[1-9]\d{0,2}([\s,]\d{3})+$/.test(value), digits = value.replace(/[\s,]/g, '');
  if (grouped || /^\d{5,}$/.test(value.replace(/\s/g, ''))) return digits.replace(/\B(?=(\d{3})+$)/g, lang === 'fr' ? '\u00a0' : ',');
  const mark = value.replace(/^(\d+)[.,](\d{1,2})(?=\s*%?$)/, lang === 'fr' ? '$1,$2' : '$1.$2');
  return mark.replace(/(\d)\s*%$/, lang === 'fr' ? '$1\u00a0%' : '$1%');
}

const WORDS = {
  fr: { all: 'Jeux de données', sheet: 'Fiche', sample: 'Extrait à regarder', note: 'Quelques exemples. Le jeu complet est sur devis.', result: 'Résultat', item: 'Exemple', listen: 'Écouter l’exemple', phrase: 'Phrase', said: 'Phrase dite', fr: 'En français', en: 'En anglais', question: 'Question', answer: 'Réponse de l’IA', both_fr: 'Question et réponse, en français', both_en: 'Question et réponse, en anglais', correction: 'Ce qu’un locuteur natif corrige', ask: 'Demander un échantillon', mail: 'Écrire un email', next: 'Nos services', message: (n: string) => `Bonjour, je voudrais recevoir un échantillon du jeu de données « ${n} ».` },
  en: { all: 'Datasets', sheet: 'Data sheet', sample: 'A sample to look at', note: 'A few examples. Ask us for a quote for the full dataset.', result: 'Result', item: 'Example', listen: 'Listen to example', phrase: 'Sentence', said: 'As spoken', fr: 'In French', en: 'In English', question: 'Question', answer: 'The AI’s answer', both_fr: 'Question and answer, in French', both_en: 'Question and answer, in English', correction: 'What a native speaker corrects', ask: 'Ask for a sample', mail: 'Write an email', next: 'Our services', message: (n: string) => `Hello, I would like to receive a sample of the dataset “${n}”.` },
};

const anchor = (folder: string) => `donnees-${plain(folder).replace(/[^a-z0-9]+/g, '-')}`;

// The address of a recording is known only once the site is built. Until then we write <folder/file>: safe text never holds a <
export const recording = (folder: string, file: string) => `<${[folder, file].map(encodeURIComponent).join('/')}>`;

function example(row: Fields, n: number, d: Dataset, lang: Lang): string {
  const w = WORDS[lang];
  const field = (label: string, text: string | undefined, look: string, of = '', left?: RegExp) => (text ? `<div class="${look}"><dt>${label}</dt><dd${of}>${safe(text, left)}</dd></div>` : '');
  const translations = (fr: string, en: string) => field(fr, row.traduction_fr && printed(row.traduction_fr, 'fr'), 'data-half', ' lang="fr" translate="no"')
    + field(en, row.traduction_en && printed(row.traduction_en, 'en'), 'data-half', ' lang="en" translate="no"');
  const correction = row[`correction_${lang}`];
  const there = d.audio.includes(row.audio);
  const player = row.audio ? `<audio class="data-audio" controls preload="none" aria-label="${w.listen} ${n}"${there ? ` src="${recording(d.folder, row.audio)}"` : ''}></audio>${there ? '' : `<p class="small-label">${safe(row.audio)}</p>`}` : '';
  const texts = field(row.audio ? w.said : w.phrase, row.phrase, 'data-said', ' translate="no"')
    + (row.question ? '' : translations(w.fr, w.en))
    + field(w.question, row.question, 'data-said', ' translate="no"', WHOLE)
    + field(w.answer + (row.modele_ia ? ` (${safe(row.modele_ia)})` : ''), row.reponse_ia, 'data-half data-answer', ' translate="no"', WHOLE)
    + field(w.correction, correction && printed(correction, lang), 'data-half data-fix')
    + (row.question ? translations(w.both_fr, w.both_en) : '');
  return `<li class="data-item"><p class="small-label">${w.item} ${n}${row.langue ? ` · ${safe(languageName(row.langue, lang))}` : ''}</p>${player}${texts && `<dl class="data-texts">${texts}</dl>`}</li>`;
}

function section(d: Dataset, lang: Lang, preview: boolean): string {
  const w = WORDS[lang], s = d.sheet, id = anchor(d.folder);
  const say = (key: string) => sheetText(s[`${key}_${lang}`] ?? '', lang);
  const block = (title: string, body: string, note = '') => `<section class="data-block"><div><h3 class="item-title">${title}</h3>${note && `<p class="data-note">${note}</p>`}</div>${body}</section>`;
  const figures = FIGURES.filter((f) => s[f]).map((f) => `<div><dt>${say(f)}</dt><dd>${safe(figure(s[f], lang))}</dd></div>`).join('');
  const lines = Object.keys(LINES).filter((k) => s[`${k}_${lang}`]).map((k) => `<div><dt>${LINES[k][lang]}</dt><dd>${say(k)}</dd></div>`).join('');
  const message = encodeURIComponent(w.message(s[`nom_${lang}`] ?? '')), subject = encodeURIComponent(s[`nom_${lang}`] ?? '');
  return `<article class="data-set" id="${id}" aria-labelledby="${id}-nom">`
    + (preview ? previewNote(d) : '')
    + `<h2 class="section-title" id="${id}-nom">${say('nom') || safe(d.folder)}</h2><p class="data-intro">${say('phrase')}</p>`
    + (figures && `<dl class="data-figures">${figures}</dl>`)
    + (lines && block(w.sheet, `<dl class="data-sheet">${lines}</dl>`))
    + (d.rows.length ? block(w.sample, `<ol class="data-items" role="list">${d.rows.map((r, i) => example(r, i + 1, d, lang)).join('')}</ol>`, w.note) : '')
    + (s.score ? block(w.result, `<div><p class="data-score">${safe(figure(s.score, lang))}</p><p>${say('score_texte')}</p></div>`) : '')
    + `<div class="data-ask"><a class="button-dark" href="https://wa.me/{{whatsapp}}?text=${message}">${w.ask}</a><a class="text-link" href="mailto:{{email}}?subject=${subject}&amp;body=${message}">${w.mail}</a></div></article>`;
}

// Only on our own computer: says that visitors do not see this, and what is left to do
function previewNote(d: Dataset): string {
  const title = d.problems.some((p) => p.includes('encore à remplir')) ? 'Aperçu : modèle à remplir' : d.problems.length ? 'Aperçu : à corriger' : 'Aperçu : prêt à publier';
  return `<div class="data-preview" lang="fr"><p><strong>${title}</strong></p><p>Dossier admin/donnees/${safe(d.folder)}. Les visiteurs du site ne voient pas cette partie${d.problems.length ? '' : '. Pour la montrer, écrivez « publier = oui » dans fiche.ini'}.</p>`
    + (d.problems.length ? `<details><summary>Voir ce qui reste à faire</summary><ul>${d.problems.map((p) => `<li>${escapeHtml(p).replace(/\{/g, '&#123;')}</li>`).join('')}</ul></details>` : '') + '</div>';
}

/** The whole part in one language, or '' when there is nothing to show. The preview also shows what is not published. */
export function datasetsHtml(datasets: Dataset[], lang: Lang, preview = false): string {
  const shown = datasets.filter((d) => preview || (d.publish && !d.problems.length));
  if (!shown.length) return '';
  const w = WORDS[lang];
  const list = shown.length > 1 ? `<nav class="data-list" aria-label="${w.all}">${shown.map((d) => `<a class="text-link" href="#${anchor(d.folder)}">${sheetText(d.sheet[`nom_${lang}`] || d.folder, lang)}</a>`).join('')}</nav>` : '';
  return `<div class="soft-band data-band"><div class="data">${list}${shown.map((d) => section(d, lang, preview && !(d.publish && !d.problems.length))).join('')}</div></div><h2 class="data-next">${w.next}</h2>`;
}
