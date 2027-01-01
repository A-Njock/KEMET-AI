// What we check in a text the owner types for the site, and how the site prints it.
// Author: A.Njock
export type Lang = 'fr' | 'en';

/** A file whose accents were lost: Notepad does it when it saves in an old format. */
export const lostLetters = (text: string) => /[\uFFFD\0]|Ã[\u0080-\u00BF]|â€/.test(text);

export const TO_FILL = 'à remplir';

// A phone number however it is spaced: nine digits or more in a row, or pairs. Dates are set aside first
const DATES = /(?<!\d|\d[./-])(?:(?:\d{1,2}[./-]){1,2}(?:19|20)\d\d|(?:19|20)\d\d-\d\d-\d\d)(?!\d|[./-]\d)/g;
function holdsPhone(text: string): boolean {
  const line = text.replace(DATES, 'date');
  return /(?<!\d|\d[\s.-])\d\d(?:[\s.-]\d\d){3}(?!\d|[\s.-]\d)/.test(line) || /\d{9}|\+\d{8}/.test(line.replace(/(\d)[\s()./\u2010-\u2014-]{1,2}(?=\d)/g, '$1'));
}

/** What stops a text from being published, or ''. */
export function flaw(value: string): string {
  const text = value.replace(/https?:\S+/g, '');
  if (/[[\]]/.test(text)) return TO_FILL;
  if (/[^\s@]+@[^\s@]+\.\w/.test(text) || holdsPhone(text)) return 'on dirait une adresse e-mail ou un numéro de téléphone : à retirer';
  if (/\?\p{L}/u.test(text)) return '« ? » collé devant une lettre : une lettre spéciale a été perdue à l’enregistrement. Remettez-la, puis enregistrez en UTF-8';
  return '';
}

// The owner types a straight apostrophe and an ordinary space before ? ! : ; and the page shows the printed ones
export const printed = (text: string, lang: Lang) => (lang === 'fr' ? text.replace(/ ([?!:;»])/g, '\u00a0$1') : text).replace(/(\p{L})'(?=\p{L})/gu, '$1’');
