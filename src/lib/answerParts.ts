// On a phone or a tablet a long answer is read in parts: what every reader must see stays on screen, the rest becomes
// titles that open on a tap. This file decides what goes where; components/Answer.tsx draws it. Author: A.Njock

/** One title of the answer and the text it opens on. */
export interface AnswerPart {
  title: string;
  text: string;
  step?: number;         // its place, when the answer is a procedure
}

export interface SplitAnswer {
  essential: string;     // always on screen
  parts: AnswerPart[];   // behind their titles
  closing: string;       // always on screen, after the titles
}

const WHOLE = 150;       // an answer of this many words or fewer is shown whole
const WORTH_IT = 60;     // fewer hidden words than this are not worth a tap
const LEAD = [60, 110];  // the direct answer holds about this many words, and always reaches its first article

const KEY = /^\*\*\s*(?:À retenir|Key point)\b/i;
// Warnings and the fact that would change the answer: never folded
const WARNING = '⚠|attention|important|urgent|à vérifier|warning|caution|check with|to (?:check|verify)';
const CHANGES = 'ce qui changerait la réponse|what would change the answer';
const KEEP = new RegExp(`^(?:\\*\\*\\s*)?(?:⚠|(?:${WARNING}|${CHANGES})[^.\\n]{0,60}[:!])`, 'i');
const KEEP_TITLE = new RegExp(`^(?:${WARNING}|danger|${CHANGES})`, 'i');
const URGENT = /\b(?:en danger|sans attendre|urgence|in danger|right away|without waiting|emergency)\b/i;
const FIRST = /(?:faire (?:tout )?(?:d'abord|de suite|maintenant)|to do (?:first|now))/i;
const SITUATION = /^(?:votre|your) situation/i;
const CLOSING = /^(?:avant d'agir|before you act)/i;
const PAPERS = /^(?:documents|pièces|papers)\b/i;
const DIRECT = /^(?:réponse|en bref|en résumé|(?:direct |short )?answer|in short|in brief)/i;

const CITED = /\[\d+\]/;
const BOLD_LINE = /^\*\*([^*]{2,90})\*\*\s*:?$/;
const LABEL = /^\*\*([^*\n]{2,120}?)\s*(?:[:.?]\s*\*\*|\*\*\s*:)\s*(\S[\s\S]*)$/;
const STEP = /^(?:(?:étape|step)\s*)?(\d{1,2})\s*(?:[.):]|\s[-–—]\s)\s*(.+)$/i;

/** The model sometimes writes its label twice ("**Key**Key point:**"): the line to remember must still be recognised. */
export const mend = (answer: string) => answer.replace(/^\*\*(?:Key|À)\s*\*\*\s*(?=(?:Key point|À retenir)\s*:?\s*\*\*)/gim, '**');

const count = (text: string) => text.match(/\S+/g)?.length ?? 0;
const total = (blocks: string[]) => blocks.reduce((sum, block) => sum + count(block), 0);
const plain = (title: string) => title.replace(/\*\*|__|\[\d+\]/g, '').replace(/’/g, "'").trim();

/** How high a title stands: # to ###### are 1 to 6, a line in bold is 7, anything else is not a title. */
function height(block: string): number {
  const hashes = block.match(/^(#{1,6})\s+\S/);
  if (hashes) return hashes[1].length;
  const bold = block.match(BOLD_LINE);
  return bold && !KEY.test(block) && !KEEP.test(block) && !/[.!]\s*$/.test(bold[1]) ? 7 : 0;
}

/** The answer as paragraphs, lists and titles. A label or a sentence that announces something keeps what it announces. */
function toBlocks(answer: string): string[] {
  const blocks: string[] = [];
  let lines: string[] = [];
  const close = () => {
    if (lines.length) blocks.push(lines.join('\n'));
    lines = [];
  };
  for (const raw of answer.split(/\r?\n/)) {
    const line = raw.trim();
    const alone = height(line) > 0;
    if (!line || /^-{3,}$/.test(line)) { close(); continue; }
    if (alone || KEY.test(line) || KEEP.test(line)) close();
    lines.push(raw.trimEnd());
    if (alone || KEY.test(line)) close();
  }
  close();

  const joined: string[] = [];
  for (const block of blocks) {
    const before = joined[joined.length - 1];
    const label = before && /^\*\*[^*]+\*\*\s*:?$/.test(before) && (KEY.test(before) || KEEP.test(before));
    if (before && !height(before) && !height(block) && !KEY.test(block) && !KEEP.test(block) && (label || /:$/.test(before))) {
      joined[joined.length - 1] = `${before}${label && !/^[-*•\d]/.test(block) ? ' ' : '\n\n'}${block}`;
    } else joined.push(block);
  }
  return joined;
}

interface Section { title: string; step?: number; blocks: string[] }

const always = (title: string) => [KEEP_TITLE, FIRST, CLOSING].some((rule) => rule.test(plain(title)));

/** The title a block opens with, if it starts a part. Smaller titles than `top` belong to the part they are in. */
function opens(block: string, top: number, atStart: boolean): Section | null {
  const own = height(block);
  const label = own || KEY.test(block) || KEEP.test(block) ? null : block.match(LABEL);
  const raw = own ? block.replace(/^#+\s+/, '') : label?.[1];
  if (!raw) return null;
  const name = plain(raw);
  const counts = own
    ? own <= top || always(raw)
    : always(raw) || (PAPERS.test(name) && !atStart) || (top > 7 && !atStart && !DIRECT.test(name) && count(label![2]) >= 12);
  if (!counts) return null;
  const title = raw.replace(/\s*\[\d+\]/g, '').replace(/\*\*|__/g, '').replace(/\s*[:.]\s*$/, '').replace(/\s+/g, ' ').trim();
  const numbered = title.match(STEP);
  return { title: numbered ? numbered[2] : title, step: numbered ? Number(numbered[1]) : undefined, blocks: label ? [label[2]] : [] };
}

/** A half-written answer: its opening, then only the names of the titles that follow, since their text will be folded
    when the answer is complete. Without titles, all of it. */
export function draftOf(written: string): { shown: string; titles: string[] } {
  let text = mend(written).replace(/[\s*#]+$/, '');
  if ((text.slice(text.lastIndexOf('\n') + 1).match(/\*\*/g)?.length ?? 0) % 2) text += '**';   // a bold word still being written
  const shown: string[] = [];
  const titles: string[] = [];
  let top = 0;
  for (const block of toBlocks(text)) {
    if (!top && height(block) && total(shown) >= 25) top = height(block);
    if (!top) shown.push(block);
    else if (height(block)) {
      const title = opens(block, top, false);
      if (title) titles.push(title.step ? `${title.step}. ${title.title}` : title.title);
    }
  }
  return { shown: shown.join('\n\n'), titles };
}

/** What stays on screen and what goes behind titles; null when the answer is best shown whole. */
export function splitAnswer(answer: string, french: boolean): SplitAnswer | null {
  if (count(answer) <= WHOLE) return null;
  const blocks = toBlocks(answer);

  // At the very end: the line that sums up the whole answer, then what would change it and the warnings
  const summary: string[] = [];
  const notes: string[] = [];
  while (blocks.length > 1 && !height(blocks[blocks.length - 2])) {
    const last = blocks[blocks.length - 1];
    if (KEY.test(last)) summary.unshift(last);
    else if (KEEP.test(last)) notes.unshift(last);
    else break;
    blocks.pop();
  }

  // The highest titles make the parts. A title that names the whole answer stands above them and stays with the lead
  const [atTop, ...below] = blocks.map((block) => (always(block.replace(/^#+\s+/, '')) ? 0 : height(block)));
  const others = below.filter(Boolean);
  const general = atTop > 0 && others.length > 0 && others.every((h) => h > atTop);
  const top = Math.min(...others, atTop && !general ? atTop : 8, 8);

  let lead: string[] = [];
  const sections: Section[] = [];
  blocks.forEach((block, i) => {
    const section = general && i === 0 ? null : opens(block, top, i === 0);
    if (section) sections.push(section);
    else (sections[sections.length - 1]?.blocks ?? lead).push(block);
  });

  // The direct answer ends once it has reached an article and has some length; what follows gets a title of its own
  let end = 0;
  let cited = false;
  for (let seen = 0; end < lead.length; end++) {
    const more = count(lead[end]);
    if (cited && !KEY.test(lead[end]) && !KEEP.test(lead[end]) && (seen >= LEAD[0] || seen + more > LEAD[1])) break;
    cited ||= CITED.test(lead[end]);
    seen += more;
  }
  if (total(lead.slice(end)) > 25) {
    sections.unshift({ title: french ? 'La suite de la réponse' : 'The rest of the answer', blocks: lead.slice(end) });
    lead = lead.slice(0, end);
  }

  const is = (rule: RegExp) => (section: Section) => rule.test(plain(section.title));
  const closing = sections.filter(is(CLOSING));
  const missing = sections.filter(is(KEEP_TITLE));
  const ordinary = sections.filter((s) => !closing.includes(s) && !missing.includes(s));
  const steps = ordinary.filter((s) => s.step).length > 1;

  // Titles that stay open: what to do first, and an urgent word to the reader. Without them, the first part that answers,
  // when the answer starts on a title, or when its first lines rest on no article and that part is short
  const open = ordinary.filter((s) => is(FIRST)(s) || (is(SITUATION)(s) && URGENT.test(s.blocks.join('\n'))));
  const next = ordinary.find((s) => !is(SITUATION)(s)) ?? ordinary[0];
  const told = lead.every((block) => height(block) > 0);
  const answered = summary.length > 0 || lead.some((b) => CITED.test(b)) || ordinary.some((s) => s.blocks.some((b) => KEY.test(b)));
  if (next && !ordinary.some(is(FIRST)) && (told || (!answered && !steps && total(next.blocks) <= LEAD[1]))) open.push(next);
  const folded = ordinary.filter((s) => !open.includes(s));
  if (total(folded.flatMap((s) => s.blocks)) < WORTH_IT) return null;

  const whole = (s: Section) => [`## ${s.step ? `${s.step}. ` : ''}${s.title}`, ...s.blocks];
  // a line to remember or a warning inside a folded part shows on screen, and stays beside its rule in the part
  const lifted = folded.flatMap((s) => s.blocks.filter((block) => KEY.test(block) || KEEP.test(block)));
  return {
    essential: [...summary, ...lead, ...open.flatMap(whole), ...lifted, ...missing.flatMap(whole), ...notes].join('\n\n'),
    parts: folded.map((s) => ({ title: s.title, step: s.step, text: s.blocks.join('\n\n') })),
    closing: closing.flatMap(whole).join('\n\n'),
  };
}

/** Anndal asks the reader something instead of answering: a short text without sources that ends on a question. */
export function asksBack(text: string, sources: number): boolean {
  return sources === 0 && text.length < 400 && text.trim().endsWith('?');
}
