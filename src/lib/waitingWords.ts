// The words shown while an answer is being made (a walkthrough takes over a minute).
// Our four names come once each, in the first ten places, Guying the last of them; every other place takes the next word of a shuffled deck, and the deck is
// shuffled again only when it is used up, so no word comes back before all the others have been shown.

const NAMES: (string | null)[] = [null, 'atanganaing', null, 'njocking', null, 'pierreing', null, 'guying', null, null];

export const OTHER_WORDS = [
  'ganping', 'anndaling', 'diwasaing', 'launching', 'digging', 'reading', 'pondering', 'sifting',
  'untangling', 'connecting', 'cross-checking', 'weighing', 'distilling', 'polishing',
  'parsing', 'cross-referencing', 'indexing', 'annotating', 'collating', 'verifying', 'reconciling',
  'tracing', 'mapping', 'unpacking', 'decoding', 'scanning', 'sorting', 'drafting', 'reviewing',
  'comparing', 'assembling', 'clarifying', 'interpreting', 'consulting', 'researching', 'browsing',
  'highlighting', 'summarizing', 'structuring', 'refining', 'double-checking', 'stitching', 'threading',
  'gathering', 'filtering', 'ranking', 'matching', 'balancing', 'deliberating', 'reasoning',
  'scrutinizing', 'examining', 'investigating', 'navigating', 'simplifying', 'translating', 'citing',
  'unfolding', 'leafing', 'weaving', 'tuning', 'checking', 'listening', 'sharpening', 'framing',
];

function shuffled<T>(items: T[], random: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The words for the first `steps` ticks of a wait. */
export function waitingWords(steps: number, random: () => number = Math.random): string[] {
  const out: string[] = [];
  let deck: string[] = [];
  let last = '';
  for (let i = 0; i < steps; i++) {
    const named = i < NAMES.length ? NAMES[i] : null;      // the four names come once, Guying last of them
    if (named) { out.push(named); continue; }
    if (deck.length === 0) {
      deck = shuffled(OTHER_WORDS, random);
      if (deck[0] === last) deck.push(deck.shift()!);      // a new deck never starts with the word just shown
    }
    last = deck.shift()!;
    out.push(last);
  }
  return out;
}
