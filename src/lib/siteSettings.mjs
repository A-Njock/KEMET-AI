// Reads admin/site.ini, the one file that holds GANP's contact details, prices and short texts, and writes them where
// a page says {{name}}. Plain JavaScript, because the build (vite.config.ts, scripts/seo-pages.mjs) and the pages share it.
// A wrong value stops the build with a message in French for the owner: the site already online stays as it is.
// Author: A.Njock

const FIELDS = {
  contact: { whatsapp: 'phone', email: 'email', telephone: 'optional', adresse: 'optional', horaires_fr: 'optional', horaires_en: 'optional' },
  lieu: { ville: 'text', pays_fr: 'text', pays_en: 'text' },
  prix: { monnaie: 'text', diagnostic: 'price', bootcamp: 'price', conformite: 'price' },
  anndal: { texte_fr: 'text', texte_en: 'text', question_1_fr: 'text', question_1_en: 'text', question_2_fr: 'text', question_2_en: 'text', question_3_fr: 'text', question_3_en: 'text' },
  site: { slogan: 'optional', adresse_du_site: 'url' },
};

const CHECKS = {
  optional: () => '',
  text: (v) => (v ? '' : 'ne peut pas rester vide'),
  phone: (v) => (/^\+?[\d\s().-]+$/.test(v) && /^[1-9]\d{7,14}$/.test(v.replace(/\D/g, '')) ? '' : 'doit être un numéro avec l’indicatif du pays, par exemple +237 6XX XX XX XX'),
  email: (v) => (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v) ? '' : 'doit être une adresse e-mail, par exemple contact@ganp.cm'),
  price: (v) => (/^[\d\s.,]*$/.test(v) ? '' : 'doit être un nombre seul, par exemple 500000, ou rester vide pour « Sur devis »'),
  url: (v) => (/^https:\/\/[a-z0-9.-]+\.[a-z]+$/i.test(v) ? '' : 'doit commencer par https:// et finir sans barre, par exemple https://ganp.cm'),
};

/** The settings by section. Throws with every mistake at once, in words the owner can act on. */
export function readSettings(text) {
  const out = {}, problems = [];
  let section = '';
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) return;
    const head = line.match(/^\[(.+)\]$/);
    if (head) { section = head[1].trim(); return; }
    const at = line.indexOf('=');
    const key = line.slice(0, at).trim();
    if (at < 1 || !FIELDS[section]?.[key]) return problems.push(`ligne ${i + 1} : « ${line.slice(0, 40)} » n’est pas un réglage connu`);
    (out[section] ??= {})[key] = line.slice(at + 1).trim();
  });
  for (const [name, fields] of Object.entries(FIELDS)) {
    for (const [key, kind] of Object.entries(fields)) {
      const value = out[name]?.[key] ?? '';
      const wrong = CHECKS[kind](value);
      if (wrong) problems.push(`[${name}] ${key} = « ${value} » : ${wrong}`);
      (out[name] ??= {})[key] = value;
    }
  }
  if (problems.length) throw new Error(`admin/site.ini à corriger :\n  - ${problems.join('\n  - ')}`);
  return out;
}

export function price(amount, currency, lang) {
  const digits = amount.replace(/\D/g, '');
  if (!Number(digits)) return lang === 'fr' ? 'Sur devis' : 'Price on request';
  const gap = lang === 'fr' ? '\u00a0' : ',';
  return `${digits.replace(/^0+/, '').replace(/\B(?=(\d{3})+$)/g, gap)}\u00a0${currency}`;
}

/** Every {{name}} a page may use, in one language. */
export function siteValues(s, lang) {
  const fr = lang === 'fr';
  // Only a real amount gets "from" above it: "Price on request" stands alone
  const label = (amount) => (Number(amount.replace(/\D/g, '')) ? (fr ? 'à partir de' : 'from') : '');
  // French keeps a space before ? ! : ; that never breaks onto the next line; the owner types an ordinary one
  const words = (text) => (fr ? text.replace(/ ([?!:;»])/g, '\u00a0$1') : text);
  const values = {
    whatsapp: s.contact.whatsapp.replace(/\D/g, ''), email: s.contact.email, phone: s.contact.telephone, address: s.contact.adresse,
    hours: s.contact[`horaires_${lang}`], city: s.lieu.ville, country: s.lieu[`pays_${lang}`], year: String(new Date().getFullYear()),
    currency: s.prix.monnaie, slogan: s.site.slogan, site: s.site.adresse_du_site, anndal_text: words(s.anndal[`texte_${lang}`]).replace(/\s*\|\s*/g, '\n'),
  };
  for (const n of [1, 2, 3]) values[`question_${n}`] = words(s.anndal[`question_${n}_${lang}`]);
  for (const [name, key] of [['diagnostic', 'diagnostic'], ['bootcamp', 'bootcamp'], ['compliance', 'conformite']]) {
    values[`price_${name}`] = price(s.prix[key], s.prix.monnaie, lang);
    values[`from_${name}`] = label(s.prix[key]);
  }
  return values;
}

export const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Writes the values into a text. A name nobody knows is a mistake of ours: it stops the build rather than show. */
export function fill(text, values, escape = (v) => v) {
  return text.replace(/\{\{(\w+)\}\}/g, (all, name) => {
    if (!(name in values)) throw new Error(`Unknown setting ${all}`);
    return escape(values[name]);
  });
}
