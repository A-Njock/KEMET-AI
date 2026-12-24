// Reading an answer aloud with the voice of the device. Only a voice installed on it is used, so the text is sent
// nowhere. Author: A.Njock

const LONGEST = 220;   // some phones fall silent in the middle of a longer passage
const NUMBERS =
  'une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|cents?|mille|millions?|milliards?|' +
  'one|two|three|four|five|seven|eight|nine|ten|eleven|twelve|fifteen|eighteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|billion';
const TWICE = new RegExp(`\\b(${NUMBERS})\\s*\\(\\d[\\d\\s,\\u00a0\\u202f]*\\)`, 'gi');

function clean(text: string, french: boolean): string {
  let said = text
    .replace(/\s*\[\d+\]/g, '')
    .replace(/\*\*|__|\*|⚠|→/g, '')
    .replace(/^\s*(?:#{1,6}|[-•])\s+/, '')
    .replace(TWICE, '$1')
    .replace(/\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)/g, (n) => n.replace(/\D/g, ''))
    .replace(/(\d)\/(?=\d)/g, '$1 ');
  if (!french) said = said.replace(/\d{1,3}(?:,\d{3})+(?!\d)/g, (n) => n.replace(/,/g, ''));
  return said
    .replace(/\b(?:F\s?CFA|francs CFA|XAF)\b/g, french ? 'francs céfa' : 'C F A francs')
    .replace(/\bn\s?°\s*/gi, french ? 'numéro ' : 'number ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The answer as short passages, in words a voice says well. */
export function speakable(text: string, french: boolean): string[] {
  const passages: string[] = [];
  for (const line of text.split('\n')) {
    let said = clean(line, french);
    if (!/[\p{L}\d]/u.test(said)) continue;
    if (/^\s*#/.test(line) && !/[.?!:]$/.test(said)) said += '.';   // a title is followed by a breath
    let passage = '';
    // a sentence too long for one breath is cut at its commas, then between words
    const pieces = (said.match(/[^.!?;]+[.!?;]*\s*/g) ?? [said])
      .flatMap((s) => (s.length > LONGEST ? s.match(/[^,]+,?\s*/g) ?? [s] : [s]))
      .flatMap((s) => (s.length > LONGEST ? s.match(/\S+\s*/g) ?? [s] : [s]));
    for (const piece of pieces) {
      if (passage && passage.length + piece.trimEnd().length > LONGEST) {
        passages.push(passage.trim());
        passage = '';
      }
      passage += piece;
    }
    if (passage.trim()) passages.push(passage.trim());
  }
  return passages;
}

/** The best voice installed on the device for this language, or null. */
export function pickVoice<V extends Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>>(voices: readonly V[], french: boolean): V | null {
  const language = (voice: V) => voice.lang.replace('_', '-').toLowerCase();
  const score = (voice: V) => (voice.default ? 2 : 0) + (french && language(voice) === 'fr-fr' ? 1 : 0);
  const mine = voices.filter((voice) => voice.localService && language(voice).startsWith(french ? 'fr' : 'en'));
  return mine.sort((a, b) => score(b) - score(a))[0] ?? null;
}
