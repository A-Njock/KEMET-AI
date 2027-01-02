// An answer from Anndal. What every reader must see stays on screen, the rest opens title by title, and a number such
// as [2] opens the article it stands for. The look is in Chatbot.css (.reading). Author: A.Njock

import { Fragment, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { draftOf, mend, splitAnswer } from '../lib/answerParts';
import SourceList, { type Source } from './SourceList';
import ArticleSheet from './ArticleSheet';
import { LawTable } from './LawText';
import { tableAt } from '../lib/tables';
import { useDark } from '../lib/theme';
import ListenButton, { type Reading } from './ListenButton';

type Cite = (n: number) => ReactNode;

const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*(\d+)[.)]\s+/;

/** Bold, italics, and the numbers of the sources, which open. */
function inline(text: string, cite: Cite): ReactNode {
  // in the short lines of a phone, a sign or a full stop must not start a line on its own
  const kept = text.replace(/ (?=[;:?!»])/g, '\u00a0');
  return kept.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^\s*](?:[^*\n]*[^\s*])?\*|(?:\[\d+\])+[.,;)]*)/g).map((part, i) => {
    if (/^(\*\*|__).+\1$/.test(part)) return <strong key={i} className="font-semibold text-ann-ink">{inline(part.slice(2, -2), cite)}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{inline(part.slice(1, -1), cite)}</em>;
    if (!/^\[\d+\]/.test(part)) return <span key={i}>{part}</span>;
    return (
      <span key={i} className="whitespace-nowrap">
        {part.split(/(\[\d+\])/).map((bit, j) => <Fragment key={j}>{/^\[/.test(bit) ? cite(Number(bit.slice(1, -1))) : bit}</Fragment>)}
      </span>
    );
  });
}

/** The answer's markdown: lists, titles, the line to remember and plain paragraphs. */
function markdown(text: string, cite: Cite, leads = true): ReactNode[] {
  const lines = text.split('\n');
  const shown: ReactNode[] = [];
  let begun = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const first = !begun;
    begun = true;
    const drawn = tableAt(lines, i);
    if (drawn) {
      shown.push(<LawTable key={i} table={drawn.table} cell={(text) => inline(text, cite)} />);
      i = drawn.end - 1;
      continue;
    }
    const kind = [BULLET, NUMBER].find((mark) => mark.test(lines[i]));
    if (kind) {
      const start = i;
      const items: string[] = [];
      for (; i < lines.length && kind.test(lines[i]); i++) items.push(lines[i].replace(kind, ''));
      const entries = items.map((item, j) => <li key={j}>{inline(item, cite)}</li>);
      const from = Number(lines[start].match(NUMBER)?.[1] ?? 1);
      shown.push(kind === BULLET
        ? <ul key={start} className="list-disc">{entries}</ul>
        : <ol key={start} start={from} className="list-decimal">{entries}</ol>);
      i--;
    } else if (/^---+$/.test(line)) {
      shown.push(<hr key={i} className="border-ann-line" />);
    } else if (/^#{1,6}\s/.test(line)) {
      shown.push(<p key={i} className="reading-title">{inline(line.replace(/^#+\s/, ''), cite)}</p>);
    } else if (/^\*\*(À retenir|Key point)\s*:?\s*\*\*/i.test(line)) {
      shown.push(<div key={i} className="reading-key">{inline(line, cite)}</div>);
    } else {
      // the first paragraph is the direct answer, a little stronger so it reads first
      shown.push(<p key={i} className={first && leads ? 'font-medium' : undefined}>{inline(line, cite)}</p>);
    }
  }
  return shown;
}

/** The logo and the name above an answer: beside the text, a logo would narrow it. */
export function AnswerHead({ waiting = false, children }: { waiting?: boolean; children?: ReactNode }) {
  const symbol = useDark() ? '/tools/anndal-symbol-dark.svg' : '/tools/anndal-symbol.svg';
  return (
    <div className="answer-head">
      <img src={symbol} alt="" className={waiting ? 'animate-pulse' : ''} />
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

const WRITING = {
  fr: { next: 'Suite en cours d’écriture', check: 'Vérification avec les articles de loi' },
  en: { next: 'Writing the rest', check: 'Checking against the articles of law' },
};

/** The answer while it is being written. The numbers of the sources open once it is complete. */
export function AnswerDraft({ text, checking, french }: { text: string; checking: boolean; french: boolean }) {
  const { shown, titles } = useMemo(() => draftOf(text), [text]);
  const words = french ? WRITING.fr : WRITING.en;
  return (
    <div>
      <AnswerHead waiting />
      <div className="answer-sheet answer-rim answer-writing shadow-card" lang={french ? 'fr' : 'en'} aria-busy="true">
        <div className="reading">{markdown(shown, (n) => <span className="cite">{n}</span>)}</div>
        {titles.length > 0 && (
          <div className="parts">
            {titles.map((title, i) => <p key={i} className="part part-coming">{title}</p>)}
          </div>
        )}
        <p className="writing-now" role="status">{checking ? words.check : words.next}<span aria-hidden="true">…</span></p>
      </div>
    </div>
  );
}

interface Props {
  text: string; sources: Source[]; french: boolean; last: boolean;
  drafted?: 'whole' | 'titles';     // the reader saw it being written: all of it, or its opening and its titles
  revised?: boolean;                // the check changed something they had seen
}

export default function Answer({ text: written, sources, french, last, drafted, revised }: Props) {
  const text = useMemo(() => mend(written), [written]);
  const words = french ? WORDS.fr : WORDS.en;
  const id = useId();
  const split = useMemo(() => splitAnswer(text, french), [text, french]);
  const parts = split?.parts ?? [];
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(drafted === 'whole' ? parts.keys() : []));   // what was on screen stays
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
      <div className={`answer-sheet shadow-card ${last && !drafted ? 'answer-rim answer-arrived' : ''}`} lang={french ? 'fr' : 'en'}>
        <div className="reading">{markdown(split?.essential ?? text, cite)}</div>
        {revised && <p className="answer-revised">{french ? 'Texte corrigé après vérification avec les articles.' : 'Corrected after checking against the articles.'}</p>}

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
                  <div className="reading">{markdown(part.text, cite, false)}</div>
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

        {split?.closing && <div className="reading mt-4">{markdown(split.closing, cite, false)}</div>}
        {sources.length > 0 && <SourceList sources={sources} french={french} />}
      </div>
      {article !== null && <ArticleSheet source={sources[article]} position={article + 1} french={french} onClose={() => setArticle(null)} />}
    </div>
  );
}
