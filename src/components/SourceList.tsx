import { Fragment, useId, useState } from 'react';
import LawText from './LawText';

/** A reference under an answer. Everything after `citation` comes from the brain and may be missing in an old conversation. */
export interface Source {
  num?: number;
  article: string;
  law: string;
  citation: string;
  text?: string;                                  // the article, word for word
  note?: string;                                  // set when the article was repealed or replaced
  later?: boolean;                                // the text is held back until tomorrow: the daily number of articles is reached
  cut?: boolean;                                  // only the beginning of a very long article is given
  official?: { url: string; site: string } | null;
}

const WORDS = {
  fr: {
    read: "Lire l'article", close: "Fermer l'article", official: 'Voir le texte officiel',
    cut: 'Article très long : seul le début est affiché ici.',
    later: 'Texte non affiché : beaucoup d’articles ont été demandés aujourd’hui depuis votre connexion, peut-être partagée. Reposez la question demain.', newTab: ' (nouvel onglet)',
  },
  en: {
    read: 'Read the article', close: 'Close the article', official: 'See the official text',
    cut: 'Very long article: only its beginning is shown here.',
    later: 'Text not shown: many articles have been requested today from your connection, which may be shared. Ask again tomorrow.', newTab: ' (new tab)',
  },
};

const quiet = 'inline-flex min-h-11 sm:min-h-8 items-center text-[13px] font-semibold text-ann-wood hover:text-ann-brown underline underline-offset-2';

/** One reference. `always` shows its article at once, without the button that opens it. */
export function Reference({ source, position, french, always = false }: { source: Source; position: number; french: boolean; always?: boolean }) {
  const [opened, setOpen] = useState(false);
  const open = always || opened;
  const panel = useId();
  const words = french ? WORDS.fr : WORDS.en;
  // only a web address may become a link
  const official = source.official && /^https:\/\//.test(source.official.url) ? source.official : null;
  return (
    <>
      <p className="flex items-start gap-2.5 text-[15px] leading-6 font-semibold text-ann-ink">
        <span className="shrink-0 min-w-6 h-6 px-1.5 rounded-full bg-ann-pale flex items-center justify-center text-xs font-bold text-ann-brown border border-ann-wood/20">
          {source.num ?? position}
        </span>
        <span className="min-w-0 break-words">{source.article}</span>
      </p>
      <div className="sm:pl-[2.125rem]">
        {/* shown whole: a long title goes on to the next line, and a number such as 0001/R/SG/2016 may only turn at a slash */}
        <p className="mt-1 text-sm leading-normal text-ann-note break-words">
          {(source.law ?? '').split('/').map((part, n) => <Fragment key={n}>{n > 0 && <>/<wbr /></>}{part}</Fragment>)}
        </p>
        {((source.text && !always) || official) && (
          <div className="flex flex-wrap gap-x-5 mt-0.5">
            {source.text && !always && (
              <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={panel} className={quiet}>
                {open ? words.close : words.read}
              </button>
            )}
            {official && (
              <a href={official.url} target="_blank" rel="noopener noreferrer" className={quiet}>
                {words.official} ({official.site})<span className="sr-only">{words.newTab}</span>
              </a>
            )}
          </div>
        )}
        {source.text && (
          <div id={panel} hidden={!open} className="mt-1 mb-1 border-t border-ann-line pt-2.5">
            {source.note && <p className="mb-2 text-[13px] font-semibold text-ann-warn">{source.note}</p>}
            <LawText text={source.text} />
            {source.cut && <p className="mt-2 text-[13px] text-ann-note">{words.cut}</p>}
          </div>
        )}
        {source.later && !source.text && <p className="mt-1 text-[13px] leading-normal text-ann-note">{words.later}</p>}
      </div>
    </>
  );
}

/** The references of an answer, folded on one line: each opens on the article it cites and leads to the official text
    when there is one. */
export default function SourceList({ sources, french }: { sources: Source[]; french: boolean }) {
  const [opened, setOpened] = useState(false);
  const list = useId();
  const many = sources.length > 1 ? 's' : '';
  return (
    <div className="sources-line">
      <button type="button" className="fold" onClick={() => setOpened((o) => !o)} aria-expanded={opened} aria-controls={list}>
        <span>{sources.length} {french ? `source${many} juridique${many}` : `legal source${many}`}</span>
        <span className="fold-sign" aria-hidden="true" />
      </button>
      <ol id={list} hidden={!opened} className="space-y-2">
        {sources.map((source, i) => (
          <li key={i} className="px-3 py-2.5 bg-ann-page rounded-lg border border-ann-line">
            <Reference source={source} position={i + 1} french={french} />
          </li>
        ))}
      </ol>
    </div>
  );
}
