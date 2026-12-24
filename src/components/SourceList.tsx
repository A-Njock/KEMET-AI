import { Fragment, useId, useState } from 'react';

/** A reference under an answer. Everything after `citation` comes from the brain and may be missing in an old conversation. */
export interface Source {
  num?: number;
  article: string;
  law: string;
  citation: string;
  text?: string;                                  // the article, word for word
  note?: string;                                  // set when the article was repealed or replaced
  cut?: boolean;                                  // only the beginning of a very long article is given
  official?: { url: string; site: string } | null;
  ask?: string;                                   // who publishes the text, when we know no official page
}

const WORDS = {
  fr: {
    title: 'Sources juridiques', read: "Lire l'article", close: "Fermer l'article", official: 'Voir le texte officiel',
    ask: 'Pas de page officielle connue. Demandez ce texte à : ', cut: 'Article très long : seul le début est affiché ici.',
    proof: 'Texte tel que nous le conservons. Seule la version officielle fait foi.', newTab: ' (nouvel onglet)',
  },
  en: {
    title: 'Legal Sources', read: 'Read the article', close: 'Close the article', official: 'See the official text',
    ask: 'No official page known. Ask for this text from: ', cut: 'Very long article: only its beginning is shown here.',
    proof: 'Text as we hold it, in its original language. Only the official version is authoritative.', newTab: ' (new tab)',
  },
};

const quiet = 'inline-flex min-h-11 sm:min-h-8 items-center text-[13px] font-semibold text-[#AC571C] hover:text-[#622504] underline underline-offset-2';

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
      <p className="flex items-start gap-2.5 text-[15px] leading-6 font-semibold text-[#3A1A08]">
        <span className="shrink-0 min-w-6 h-6 px-1.5 rounded-full bg-[#F7E6CD] flex items-center justify-center text-xs font-bold text-[#622504] border border-[#AC571C]/20">
          {source.num ?? position}
        </span>
        <span className="min-w-0 break-words">{source.article}</span>
      </p>
      <div className="sm:pl-[2.125rem]">
        {/* shown whole: a long title goes on to the next line, and a number such as 0001/R/SG/2016 may only turn at a slash */}
        <p className="mt-1 text-sm leading-normal text-[#6B4A35] break-words">
          {source.law.split('/').map((part, n) => <Fragment key={n}>{n > 0 && <>/<wbr /></>}{part}</Fragment>)}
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
          <div id={panel} hidden={!open} className="mt-1 mb-1 border-t border-[#EAD9C6] pt-2.5">
            {source.note && <p className="mb-2 text-[13px] font-semibold text-[#9A3412]">{source.note}</p>}
            <p lang="fr" className="whitespace-pre-line break-words text-[15px] leading-relaxed text-[#3A1A08]">{source.text}</p>
            {source.cut && <p className="mt-2 text-[13px] text-[#6B4A35]">{words.cut}</p>}
            <p className="mt-2 text-[13px] text-[#6B4A35]">{words.proof}</p>
          </div>
        )}
        {!official && source.ask && (open || !source.text) && (
          <p className="mt-1 text-[13px] text-[#6B4A35]">{words.ask}{source.ask}.</p>
        )}
      </div>
    </>
  );
}

/** The references of an answer: each opens on the article it cites and leads to the official text when there is one.
    On a phone or a tablet they start folded on one line. */
export default function SourceList({ sources, french, folded = false }: { sources: Source[]; french: boolean; folded?: boolean }) {
  const [opened, setOpened] = useState(false);
  const list = useId();
  const many = sources.length > 1 ? 's' : '';
  return (
    <div className={folded ? 'sources-line' : 'mt-4 pt-4 border-t border-[#EAD9C6]'}>
      {folded ? (
        <button type="button" className="fold" onClick={() => setOpened((o) => !o)} aria-expanded={opened} aria-controls={list}>
          <span>{sources.length} {french ? `source${many} juridique${many}` : `legal source${many}`}</span>
          <span className="fold-sign" aria-hidden="true" />
        </button>
      ) : (
        <p className="text-xs font-bold text-[#622504] uppercase tracking-widest mb-3">{french ? WORDS.fr.title : WORDS.en.title}</p>
      )}
      <ol id={list} hidden={folded && !opened} className="space-y-2">
        {sources.map((source, i) => (
          <li key={i} className="px-3 py-2.5 bg-[#FCF8F2] rounded-lg border border-[#EAD9C6]">
            <Reference source={source} position={i + 1} french={french} />
          </li>
        ))}
      </ol>
    </div>
  );
}
