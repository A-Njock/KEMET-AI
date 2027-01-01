// Reads admin/donnees/catalogue.ini, the amounts we have ready for each language, and writes the start of the woven number
// of the AI labs page: its title, its figures as a table, and what src/newlook/woven.ts needs to draw it.
// What is wrong is said in French, naming the line and the field, because the owner fills this file himself.
// Author: A.Njock
import { flaw, lostLetters, printed, TO_FILL, type Lang } from './ownerText.ts';
import { escapeHtml } from './siteSettings.mjs';

export const CATALOGUE_FILE = 'catalogue.ini', MOST_LANGUAGES = 8, LONGEST_NAME = 12;

/** The four kinds of data, in the order of the drawing: how each one is called and counted. */
export const KINDS = [
  { id: 'voix', fr: { name: 'Voix', short: 'Voix', low: 'voix', counted: 'heures de\u00a0voix', one: 'heure', many: 'heures' },
    en: { name: 'Voice', short: 'Voice', low: 'voice', counted: 'hours of\u00a0voice', one: 'hour', many: 'hours' } },
  { id: 'texte', fr: { name: 'Texte', short: 'Texte', low: 'texte', counted: 'phrases écrites', one: 'phrase', many: 'phrases' },
    en: { name: 'Text', short: 'Text', low: 'text', counted: 'written sentences', one: 'sentence', many: 'sentences' } },
  { id: 'traduction', fr: { name: 'Traductions', short: 'Traductions', low: 'traductions', counted: 'phrases traduites', one: 'phrase', many: 'phrases' },
    en: { name: 'Translations', short: 'Translations', low: 'translations', counted: 'translated sentences', one: 'sentence', many: 'sentences' } },
  { id: 'correction', fr: { name: 'Réponses d’IA corrigées', short: 'Réponses d’IA', low: 'réponses d’IA corrigées', counted: 'réponses d’IA corrigées', one: 'réponse', many: 'réponses' },
    en: { name: 'Corrected AI answers', short: 'AI answers', low: 'corrected AI answers', counted: 'corrected AI answers', one: 'answer', many: 'answers' } },
] as const;
const PROMISES = { source: { fr: 'Source', en: 'Source' }, consentement: { fr: 'Consentement', en: 'Consent' }, limites: { fr: 'Limites connues', en: 'Known limits' }, licence: { fr: 'Licence', en: 'Licence' } };

type Fields = Record<string, string>;
type Language = { name: string; region: Record<Lang, string>; amounts: number[]; own: Fields };
/** publish is null when the file does not say clearly yes or no; example: the amounts shown are ours, invented */
export type Catalogue = { publish: boolean | null; common: Fields; languages: Language[]; problems: string[]; example: boolean };
/** What the drawing receives, in one language. */
export type Drawing = {
  lang: Lang;
  kinds: { id: string; name: string; short: string; low: string; counted: string; one: string; many: string }[];
  languages: { name: string; region: string; amounts: number[]; promises: [string, string][] }[];
};

// Shown only when the file gives them: the form leaves them out for now
const OPTIONAL = ['source', 'consentement'];
const TEXTS = Object.keys(PROMISES).flatMap((k) => [`${k}_fr`, `${k}_en`]);
const AMOUNTS = KINDS.map((k) => k.id as string);
const SECTIONS = new Map([
  ['publication', new Set(['publier'])],
  ['general', new Set(TEXTS)],
  ['langue', new Set(['nom', 'region_fr', 'region_en', ...AMOUNTS, ...TEXTS])],
]);

// Shown on our own computer only, while the file holds no amount yet: what the finished page will look like
const EXAMPLE: [string, string, string, number, number, number, number][] = [
  ['Ewondo', 'Centre', 'Centre', 64, 9200, 8100, 0],
  ['Duala', 'Littoral', 'Littoral', 41, 6400, 5200, 0],
  ['Fulfulde', 'Adamaoua, Nord, Extrême-Nord', 'Adamawa, North, Far North', 12, 5100, 4700, 0],
  ['Bassa', 'Littoral, Centre', 'Littoral, Centre', 52, 3300, 2100, 0],
  ['Ghomala’', 'Ouest', 'West', 0, 2600, 0, 0],
  ['Bamoun', 'Ouest', 'West', 0, 1900, 1900, 0],
  ['Bulu', 'Sud', 'South', 23, 0, 0, 0],
  ['Pidgin', 'Nord-Ouest, Sud-Ouest', 'North-West, South-West', 30, 7800, 7000, 0],
];
const EXAMPLE_TEXTS: Fields = {
  limites_fr: 'Peu de personnes de plus de 60 ans ; bruit de rue sur une partie des enregistrements', limites_en: 'Few people over 60; street noise in some recordings',
  licence_fr: 'Usage commercial et entraînement permis ; revente des données interdite', licence_en: 'Commercial use and training allowed; resale of the data forbidden',
};

const pending = (value = '') => /^\[.*\]$/.test(value);
// 12000, 12 000, 12.000 or 12,000, up to nine digits. "0,500" is half an hour, not 500
const whole = (value: string) => (/^[1-9]\d{0,2}([\s.,])\d{3}(\1\d{3})?$|^\d{1,9}$/.test(value) ? Number(value.replace(/\D/g, '')) : NaN);

export function readCatalogue(text: string): Catalogue {
  const problems: string[] = [], left: string[] = [], common: Fields = {}, found: { at: number; fields: Fields }[] = [];
  let section = '', fields: Fields | null = null, publier: string | null = null;
  if (lostLetters(text)) problems.push('les accents sont abîmés. Dans le Bloc-notes : Enregistrer sous, encodage UTF-8');
  text.replace(/^\uFEFF/, '').split(/\r\n?|\n/).forEach((raw, i) => {
    const line = raw.trim(), head = line.match(/^\[([^\]]+)\]$/);
    if (!line || /^[#;]/.test(line)) return;
    if (head) {
      section = head[1].trim().toLowerCase().replace(/\s*\d+$/, '');
      if (!SECTIONS.has(section)) { fields = null; return problems.push(`ligne ${i + 1} : « ${line.slice(0, 40)} » n’est pas une partie connue. Une langue commence par [langue]`); }
      fields = section === 'langue' ? {} : common;
      if (section === 'langue') found.push({ at: i + 1, fields });
      return;
    }
    const at = line.indexOf('='), key = line.slice(0, at).trim(), value = line.slice(at + 1).trim();
    const known = SECTIONS.get(section);
    if (!known) return;
    if (at < 1 || !fields || !known.has(key)) return problems.push(`ligne ${i + 1} : « ${line.slice(0, 40)} » n’est pas un champ connu ici. Chaque texte tient sur une seule ligne, après son signe =`);
    if (key === 'publier') {
      if (publier !== null) problems.push(`ligne ${i + 1} : publier est écrit deux fois. Gardez une seule ligne`);
      publier = value.toLowerCase();
      return;
    }
    if (key in fields) problems.push(`ligne ${i + 1} : ${key} est écrit deux fois. Une nouvelle langue commence par une ligne [langue]`);
    fields[key] = value;
    const wrong = pending(value) ? TO_FILL : AMOUNTS.includes(key) ? '' : flaw(value);
    if (wrong === TO_FILL) left.push(`${key} (ligne ${i + 1})`);
    else if (wrong) problems.push(`ligne ${i + 1}, ${key} : ${wrong}`);
  });
  const count = (from: Fields, key: string, where: string) => {
    const value = from[key] ?? '';
    if (!value || pending(value)) return 0;
    const n = whole(value);
    if (Number.isNaN(n)) problems.push(`${where}${key} = « ${value.slice(0, 30)} » : un nombre entier seul, sans virgule ni unité, par exemple 40 ou 12000`);
    return n || 0;
  };
  const pairs = (from: Fields, keys: string[], where: string) => keys.forEach((key) => { if (!from[`${key}_fr`] !== !from[`${key}_en`]) problems.push(`${where}${key} : remplissez la ligne _fr et la ligne _en, ou laissez les deux vides`); });
  const languages = found.map(({ at, fields: f }, i): Language => {
    const where = `langue ${i + 1} (${f.nom && !pending(f.nom) ? f.nom : `ligne ${at}`}), `;
    for (const key of ['nom', 'region_fr', 'region_en']) if (!f[key]) problems.push(`${where}${key} : vide ou absent`);
    if (!pending(f.nom) && (f.nom ?? '').length > LONGEST_NAME) problems.push(`${where}nom : ${LONGEST_NAME} lettres au plus, pour tenir au pied de ses fils`);
    pairs(f, Object.keys(PROMISES), where);
    return { name: f.nom ?? '', region: { fr: f.region_fr ?? '', en: f.region_en ?? '' }, amounts: AMOUNTS.map((key) => count(f, key, where)), own: f };
  });
  pairs(common, OPTIONAL, '');
  TEXTS.filter((k) => !common[k] && !OPTIONAL.includes(k.slice(0, -3))).forEach((k) => problems.push(`${k} : vide ou absent dans la partie [general]`));
  const names = languages.map((l) => l.name.toLowerCase()).filter(Boolean);
  names.filter((n, i) => names.indexOf(n) < i).forEach((n) => problems.push(`la langue « ${n} » est là deux fois`));
  if (languages.length > MOST_LANGUAGES) problems.push(`${languages.length} langues : ${MOST_LANGUAGES} au plus, pour rester lisible sur un téléphone`);
  const publish = publier === 'oui' ? true : publier === 'non' ? false : null;
  if (publish === null) problems.unshift('publier : écrivez oui ou non');
  if (left.length) problems.unshift(`encore à remplir, entre crochets [ ] : ${left.join(' ; ')}. Une quantité que vous n’avez pas encore : effacez tout ce qui suit le signe =, la page écrira « Sur commande »`);
  else if (!languages.some((l) => l.amounts.some(Boolean))) problems.push('aucune quantité : il n’y a rien à dessiner');
  return { publish, common, languages, problems, example: false };
}

/** What stops the build, or '' when the site can go online. */
export const catalogueStop = (c: Catalogue | null) =>
  c && c.publish !== false && c.problems.length ? `admin/donnees/${CATALOGUE_FILE} à corriger avant de publier :\n  - ${c.problems.join('\n  - ')}` : '';

const withExample = (c: Catalogue): Catalogue => ({
  ...c, example: true, common: EXAMPLE_TEXTS,
  languages: EXAMPLE.map(([name, fr, en, ...amounts]) => ({ name, region: { fr, en }, amounts, own: {} })),
});

/** What the drawing needs in one language. A kind of data that nobody has yet is left out. */
export function drawingOf(c: Catalogue, lang: Lang): Drawing {
  const shown = KINDS.map((k, i) => ({ id: k.id, ...k[lang], i })).filter(({ i }) => c.languages.some((l) => l.amounts[i]));
  // The sign | starts a new line
  const text = (l: Language, key: string) => printed((pending(l.own[key]) ? '' : l.own[key]) || c.common[key] || '', lang).replace(/\s*\|\s*/g, '\n');
  return {
    lang,
    kinds: shown.map(({ i: _, ...k }) => k),
    languages: c.languages.map((l) => ({
      name: printed(l.name, lang).replace(/'$/, '’'), region: printed(l.region[lang], lang), amounts: shown.map(({ i }) => l.amounts[i]),
      // said only of a language that has data, and only what the file gives
      promises: !l.amounts.some(Boolean) ? [] : (Object.keys(PROMISES) as (keyof typeof PROMISES)[]).map((k): [string, string] => [PROMISES[k][lang], text(l, `${k}_${lang}`)]).filter(([, v]) => v),
    })),
  };
}

const WORDS = {
  fr: { title: 'Nos données', languages: ['langue', 'langues'], people: 'plusieurs personnes', next: 'Nos services', table: 'Quantités prêtes par langue', language: 'Langue', total: 'Total', order: 'Sur commande', example: 'Exemple\u00a0: chiffres et textes à remplacer par les vôtres' },
  en: { title: 'Our data', languages: ['language', 'languages'], people: 'several people', next: 'Our services', table: 'Amounts ready for each language', language: 'Language', total: 'Total', order: 'On request', example: 'Example: figures and texts to be replaced by yours' },
};

/** The part in one language, or '' when there is nothing to show. On our own computer the preview also shows what is not published. */
export function catalogueHtml(read: Catalogue | null, lang: Lang, preview = false): string {
  if (!read || !(preview || (read.publish && !read.problems.length))) return '';
  const own = read.publish === true && !read.problems.length;
  const c = preview && !read.languages.some((l) => l.amounts.some(Boolean)) ? withExample(read) : read;
  const w = WORDS[lang], d = drawingOf(c, lang), say = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, lang === 'fr' ? '\u00a0' : ',');
  const count = (n: number, words: string[]) => `${say(n)}\u00a0${words[n > 1 ? 1 : 0]}`;
  const amount = (n: number, k: Drawing['kinds'][number]) => (n ? `${say(n)}\u00a0${n > 1 ? k.many : k.one}` : w.order);
  // No tag, and no {{setting}}, can come from what is typed in the file
  const safe = (text: string) => escapeHtml(text).replace(/\{/g, '&#123;');
  const ready = d.languages.filter((l) => l.amounts.some(Boolean)).length;
  const title = `${w.title}${lang === 'fr' ? '\u00a0' : ''}: ${count(ready, w.languages)}, ${w.people}`;
  const head = `<tr><th scope="col">${w.language}</th>${d.kinds.map((k) => `<th scope="col">${k.name}</th>`).join('')}</tr>`;
  const rows = d.languages.map((l) => `<tr><th scope="row">${safe(l.name)}</th>${d.kinds.map((k, i) => `<td>${amount(l.amounts[i], k)}</td>`).join('')}</tr>`).join('');
  const totals = `<tr><th scope="row">${w.total}</th>${d.kinds.map((k, i) => `<td>${amount(d.languages.reduce((t, l) => t + l.amounts[i], 0), k)}</td>`).join('')}</tr>`;
  return `<section class="woven" aria-labelledby="woven-title" data-catalogue="${safe(JSON.stringify(d))}"><div class="woven-in">`
    + (own ? '' : previewNote(read, c.example))
    + `<div class="wv-top"><h2 class="section-title" id="woven-title">${title}</h2>${c.example ? `<p class="wv-example">${w.example}</p>` : ''}</div>`
    + `<div class="wv-drawing"></div><div class="wv-table"><table><caption>${w.table}</caption>${head}${rows}${totals}</table></div></div></section>`
    + `<h2 class="data-next">${w.next}</h2>`;
}

// Only on our own computer: says that visitors do not see this, and what is left to do
function previewNote(c: Catalogue, example: boolean): string {
  const title = example ? 'Aperçu avec des chiffres et des textes inventés' : c.problems.length ? 'Aperçu : à corriger' : 'Aperçu : prêt à publier';
  return `<div class="data-preview" lang="fr"><p><strong>${title}</strong></p><p>Fichier admin/donnees/${CATALOGUE_FILE}. Les visiteurs du site ne voient pas cette partie${c.problems.length ? '' : '. Pour la montrer, écrivez « publier = oui » dans ce fichier'}.</p>`
    + (c.problems.length ? `<details><summary>Voir ce qui reste à faire</summary><ul>${c.problems.map((p) => `<li>${escapeHtml(p).replace(/\{/g, '&#123;')}</li>`).join('')}</ul></details>` : '') + '</div>';
}
