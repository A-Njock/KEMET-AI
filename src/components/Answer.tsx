// An answer from Anndal. On a computer it is shown whole. On a phone or a tablet what every reader must see stays on
// screen, the rest opens title by title, and a number such as [2] opens the article it stands for. Author: A.Njock

import { Fragment, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { mend, splitAnswer } from '../lib/answerParts';
import SourceList, { type Source } from './SourceList';
import ArticleSheet from './ArticleSheet';
import ListenButton, { type Reading } from './ListenButton';

type Cite = (n: number) => ReactNode;

// How each kind of line looks: on a computer as it always has, elsewhere the stylesheet decides (.reading in Chatbot.css)
const COMPUTER = {
  list: 'space-y-1 my-2 pl-2 list-inside', p: 'mb-1', lead: 'mb-1 font-medium', gap: 'h-2', rule: 'border-[#EAD9C6] my-3',
  title: 'font-semibold text-[#622504] mt-4 mb-1', key: 'my-3 rounded-xl border-l-4 border-[#EBA01C] bg-[#FFF6E5] px-4 py-3 text-[#622504]',
};
const TOUCH = { list: '', p: '', lead: 'font-medium', gap: '', rule: 'border-[#EAD9C6]', title: 'reading-title', key: 'reading-key' };

const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*(\d+)[.)]\s+/;

/** Bold, italics, and the numbers of the sources when they can be opened. */
function inline(text: string, cite?: Cite): ReactNode {
  // in the short lines of a phone, a sign or a full stop must not start a line on its own
  const kept = cite ? text.replace(/ (?=[;:?!»])/g, '\u00a0') : text;
  return kept.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^\s*](?:[^*\n]*[^\s*])?\*|(?:\[\d+\])+[.,;)]*)/g).map((part, i) => {
    if (/^(\*\*|__).+\1$/.test(part)) return <strong key={i} className="font-semibold text-[#3A1A08]">{inline(part.slice(2, -2), cite)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{inline(part.slice(1, -1), cite)}</em>;
    if (!cite || !/^\[\d+\]/.test(part)) return <span key={i}>{part}</span>;
    return (
      <span key={i} className="whitespace-nowrap">
        {part.split(/(\[\d+\])/).map((bit, j) => <Fragment key={j}>{/^\[/.test(bit) ? cite(Number(bit.slice(1, -1))) : bit}</Fragment>)}
      </span>
    );
  });
}

/** The answer's markdown: lists, titles, the line to remember and plain paragraphs. */
function markdown(text: string, look: typeof COMPUTER, cite?: Cite, leads = true): ReactNode[] {
  const lines = text.split('\n');
  const shown: ReactNode[] = [];
  let begun = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (look.gap) shown.push(<div key={i} className={look.gap} />);
      continue;
    }
    const first = !begun;
    begun = true;
    const kind = [BULLET, NUMBER].find((mark) => mark.test(lines[i]));
    if (kind) {
      const start = i;
      const items: string[] = [];
      for (; i < lines.length && kind.test(lines[i]); i++) items.push(lines[i].replace(kind, ''));
      const entries = items.map((item, j) => <li key={j}>{inline(item, cite)}</li>);
      const from = Number(lines[start].match(NUMBER)?.[1] ?? 1);
      shown.push(kind === BULLET
        ? <ul key={start} className={`list-disc ${look.list}`}>{entries}</ul>
        : <ol key={start} start={from} className={`list-decimal ${look.list}`}>{entries}</ol>);
      i--;
    } else if (/^---+$/.test(line)) {
      shown.push(<hr key={i} className={look.rule} />);
    } else if (/^#{1,6}\s/.test(line)) {
      shown.push(<p key={i} className={look.title}>{inline(line.replace(/^#+\s/, ''), cite)}</p>);
    } else if (/^\*\*(À retenir|Key point)\s*:?\s*\*\*/i.test(line)) {
      shown.push(<div key={i} className={look.key}>{inline(line, cite)}</div>);
    } else {
      // the first paragraph is the direct answer, a little stronger so it reads first
      shown.push(<p key={i} className={first && leads ? look.lead : look.p}>{inline(line, cite)}</p>);
    }
  }
  return shown;
}

/** The logo and the name above an answer on small screens, where a logo beside the text would narrow it. */
export function AnswerHead({ waiting = false, children }: { waiting?: boolean; children?: ReactNode }) {
  return (
    <div className="answer-head">
      <img src="/tools/anndal-symbol.svg" alt="" className={waiting ? 'animate-pulse' : ''} />
      <span>Anndal</span>
      {children}
    </div>
  );
}

const WORDS = {
  fr: { steps: 'Les étapes', detail: 'En détail', all: 'Tout afficher', none: 'Tout replier', next: 'Suite', source: 'Source', essential: "L'essentiel" },
  en: { steps: 'The steps', detail: 'In detail', all: 'Show all', none: 'Fold all', next: 'Next', source: 'Source', essential: 'The essentials' },
};

/** Changes the page while the element under the reader's finger keeps its place. Near the end, a part that folds can
    leave the page too short for that: the missing room is added below the answers (--room, in Chatbot.css). */
function inPlace(element: HTMLElement, change: () => void) {
  const page = element.closest<HTMLElement>('.anndal');
  const before = element.getBoundingClientRect().top;
  const settle = () => {
    window.scrollBy({ top: element.getBoundingClientRect().top - before, behavior: 'instant' });
    return Math.ceil(element.getBoundingClientRect().top - before);
  };
  flushSync(change);
  page?.style.removeProperty('--room');
  const missing = settle();
  if (missing > 0) {
    page?.style.setProperty('--room', `${missing}px`);
    settle();
  }
}

interface Props { text: string; sources: Source[]; french: boolean; last: boolean }

function TouchAnswer({ text, sources, french, last }: Props) {
  const words = french ? WORDS.fr : WORDS.en;
  const id = useId();
  const split = useMemo(() => splitAnswer(text, french), [text, french]);
  const parts = split?.parts ?? [];
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const [article, setArticle] = useState<number | null>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);

  const cite: Cite = (n) => {
    const at = sources.findIndex((source, i) => (source.num ?? i + 1) === n);
    if (at < 0) return `[${n}]`;
    return (
      <button type="button" className="cite" onClick={() => setArticle(at)} aria-label={`${words.source} ${n} : ${sources[at].article}`}>{n}</button>
    );
  };
  const reveal = (i: number) => setOpen((now) => new Set(now).add(i));
  const toggle = (i: number, button: HTMLElement) => inPlace(button, () => setOpen((now) => {
    const after = new Set(now);
    if (!after.delete(i)) after.add(i);
    return after;
  }));
  const allOpen = open.size === parts.length;
  const goTo = (i: number) => {
    flushSync(() => reveal(i));
    const section = sections.current[i];
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section?.querySelector('button')?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' });
  };

  const readings = useMemo<Reading[]>(() => {
    if (!split) return [{ label: 'Anndal', text }];
    // what the essential has already said is not said again in its part
    const said = new Set(split.essential.split('\n\n'));
    return [
      { label: words.essential, text: split.essential },
      ...split.parts.map((part, i) => ({
        label: part.title, part: i, text: `## ${part.title}\n${part.text.split('\n\n').filter((block) => !said.has(block)).join('\n')}`,
      })),
      ...(split.closing ? [{ label: split.closing.split('\n')[0].replace(/^#+\s/, ''), text: split.closing }] : []),
    ];
  }, [split, text, words]);

  return (
    <div>
      <AnswerHead><ListenButton readings={readings} french={french} onPart={reveal} /></AnswerHead>
      <div className={`answer-sheet shadow-card ${last ? 'answer-rim answer-arrived' : ''}`} lang={french ? 'fr' : 'en'}>
        <div className="reading">{markdown(split?.essential ?? text, TOUCH, cite)}</div>

        {parts.length > 0 && (
          <div className="parts">
            {parts.length > 1 && (
              <p className="parts-head">
                <span>{parts.some((part) => part.step) ? words.steps : words.detail}</span>
                <button type="button" onClick={(e) => inPlace(e.currentTarget, () => setOpen(allOpen ? new Set() : new Set(parts.keys())))}>
                  {allOpen ? words.none : words.all}
                </button>
              </p>
            )}
            {parts.map((part, i) => (
              <section key={i} ref={(el) => { sections.current[i] = el; }} className="part">
                <h3 className="part-title" data-open={open.has(i)}>
                  <button type="button" id={`${id}t${i}`} className="fold" onClick={(e) => toggle(i, e.currentTarget)} aria-expanded={open.has(i)} aria-controls={`${id}p${i}`}>
                    {part.step && <span className="part-step">{part.step}</span>}
                    <span>{part.title}</span>
                    <span className="fold-sign" aria-hidden="true" />
                  </button>
                </h3>
                <div id={`${id}p${i}`} hidden={!open.has(i)} role="region" aria-labelledby={`${id}t${i}`} className="part-body">
                  <div className="reading">{markdown(part.text, TOUCH, cite, false)}</div>
                  {parts[i + 1] && (
                    <button type="button" className="part-next" onClick={() => goTo(i + 1)}>
                      <span>{words.next}{french ? '\u00a0' : ''}: {parts[i + 1].title}</span>
                      <span aria-hidden="true">↓</span>
                    </button>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}

        {split?.closing && <div className="reading mt-4">{markdown(split.closing, TOUCH, cite, false)}</div>}
        {sources.length > 0 && <SourceList sources={sources} french={french} folded />}
      </div>
      {article !== null && <ArticleSheet source={sources[article]} position={article + 1} french={french} onClose={() => setArticle(null)} />}
    </div>
  );
}

export default function Answer({ touch, ...props }: Props & { touch: boolean }) {
  const text = useMemo(() => mend(props.text), [props.text]);
  if (touch) return <TouchAnswer {...props} text={text} />;
  return (
    <div className={`rounded-2xl px-4 py-3 sm:px-5 sm:py-4 text-base sm:text-[17px] leading-[1.65] bg-[#FCFAF7] border border-[#622504]/10 text-[#3A1A08] shadow-card ${props.last ? 'answer-rim answer-arrived' : ''}`}>
      <div className="prose-sm" lang={props.french ? 'fr' : 'en'}>{markdown(text, COMPUTER)}</div>
      {props.sources.length > 0 && <SourceList sources={props.sources} french={props.french} />}
    </div>
  );
}
