import { useState, useRef, useEffect, useCallback, useMemo, lazy, Suspense, Fragment } from 'react';
import Header from '../components/Header';
import ChatSidebar from '../components/ChatSidebar';
import { useTranslation } from 'react-i18next';
import { chatbot, submitFeedback, getConfig, getBackendUrl, type SiteConfig } from '../lib/api';

// three.js loads only when a recommendation is shown
/** Until the owner lists real companies the band shows empty slots, with no names. */
const slots = (french: boolean) =>
  (french ? ['Avocats', 'Notaires', 'Huissiers'] : ['Lawyers', 'Notaries', 'Bailiffs']).map((category) => ({
    name: french ? 'Votre annonce ici' : 'Your ad here', category, address: '', phone: '', tel: '', website: '', photo: '', tagline: '', placeholder: true,
  }));
const OPEN_SLOTS = { fr: slots(true), en: slots(false) };   // built once so the band is not rebuilt on every render
const openSlots = (french: boolean) => (french ? OPEN_SLOTS.fr : OPEN_SLOTS.en);
const SponsorBand = lazy(() => import('../components/sponsor-band/SponsorBand'));
import { usePageMeta } from '../lib/seo';
import { waitingWords } from '../lib/waitingWords';
import LocalLanguageButton from '../components/LocalLanguageButton';
import Balafon, { SUBJECTS } from '../components/Balafon';
import './Chatbot.css';

interface Source {
  num?: number;
  article: string;
  law: string;
  citation: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  showRating?: boolean;   // whether to display the thumbs prompt
  rated?: 'up' | 'down'; // locked once voted
  french?: boolean;       // the labels under an answer follow the question's language
  brief?: boolean;        // the answer was asked in its short form
  sponsors?: any[];       // recommended professionals sent with the answer
  offer?: boolean;        // whether the answer carries the practice link and the professionals line
  showBand?: boolean;     // whether this answer carries the band (every Nth answer)
  apiText?: string;       // what was sent to the brain when it differs from what the reader sees (a chosen option)
  clarify?: { question: string; options: string[]; original: string };   // a choice put to the reader instead of an answer
}

// Options put to the reader when a question can be read several ways: A, B, C ... or their own words
function ClarifyChoices({ options, french, onPick, onOther }: {
  options: string[]; french: boolean; onPick: (choice: string) => void; onOther: (own: string) => void;
}) {
  const [own, setOwn] = useState('');
  return (
    <div className="flex flex-col gap-2 pl-1" role="group" aria-label={french ? 'Précisez votre question' : 'Clarify your question'}>
      {options.map((option, i) => (
        <button
          key={option}
          onClick={() => onPick(option)}
          className="glass-amber-soft self-start max-w-full text-left rounded-xl px-4 py-2 text-[15px]"
        >
          <span className="mr-2 font-bold text-[#AC571C]">{String.fromCharCode(65 + i)}</span>{option}
        </button>
      ))}
      <form
        onSubmit={(e) => { e.preventDefault(); if (own.trim()) onOther(own.trim()); }}
        className="flex gap-2 items-center"
      >
        <span className="font-bold text-[#AC571C]">{String.fromCharCode(65 + options.length)}</span>
        <input
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          placeholder={french ? 'Autre : écrivez ce que vous voulez dire' : 'Other: write what you mean'}
          className="flex-1 min-w-0 rounded-xl border border-[#622504]/20 bg-white px-3 py-2 text-[15px] text-[#3A1A08] focus:outline-none focus:border-[#AC571C]"
        />
        <button type="submit" disabled={!own.trim()} className="text-[14px] text-[#AC571C] underline underline-offset-2 disabled:opacity-40">
          {french ? 'Envoyer' : 'Send'}
        </button>
      </form>
    </div>
  );
}

function WaitingWord() {
  const [step, setStep] = useState(0);
  const words = useMemo(() => waitingWords(300), []);        // every word is shown once before any comes back: over three minutes
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => n + 1), 1800);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="text-sm text-[#80604B] font-medium ml-1">{words[step % words.length]}...</span>
  );
}

// Tells a French question from an English one; when unsure, we keep the site's language
function isFrenchText(text: string, fallback: boolean): boolean {
  const words = text.toLowerCase().match(/[a-zà-ÿ]+/g) ?? [];
  const count = (list: string) => {
    const set = new Set(list.split(' '));
    return words.filter((w) => set.has(w)).length;
  };
  const french = count('le la les des du de un une est sont que quoi quel quelle quels quelles comment quand pourquoi dans pour avec sur mon ma mes au aux et je il elle si ce cette peut');
  const english = count('the what which who how when where why is are was were do does did can should would will may my your of to for with about from if and or an have there this that');
  return french === english ? fallback : french > english;
}

// Simple markdown renderer: bold, bullet lists, numbered lists, line breaks
function renderMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Bullet list
    if (/^[-*•]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*•]\s/, ''));
        i++;
      }
      elements.push(
        <ul key={i} className="list-disc list-inside space-y-1 my-2 pl-2">
          {items.map((it, j) => <li key={j}>{inlineFormat(it)}</li>)}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\d+[.)]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+[.)]\s/, ''));
        i++;
      }
      elements.push(
        <ol key={i} className="list-decimal list-inside space-y-1 my-2 pl-2">
          {items.map((it, j) => <li key={j}>{inlineFormat(it)}</li>)}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      elements.push(<hr key={i} className="border-[#EAD9C6] my-3" />);
      i++;
      continue;
    }

    // Heading (# through ####)
    if (/^#{1,4}\s/.test(line)) {
      elements.push(
        <p key={i} className="font-semibold text-[#622504] mt-4 mb-1">
          {inlineFormat(line.replace(/^#{1,4}\s/, ''))}
        </p>
      );
      i++;
      continue;
    }

    // Empty line → spacing
    if (!line.trim()) {
      elements.push(<div key={i} className="h-2" />);
      i++;
      continue;
    }

    // The one deadline or amount the answer turns on
    if (/^\*\*(À retenir|Key point)\s*:?\s*\*\*/i.test(line.trim())) {
      elements.push(
        <div key={i} className="my-3 rounded-xl border-l-4 border-[#EBA01C] bg-[#FFF6E5] px-4 py-3 text-[#622504]">
          {inlineFormat(line.trim())}
        </div>
      );
      i++;
      continue;
    }

    // The first paragraph is the direct answer: a little larger, so it reads first
    const isLead = elements.every(el => (el as any)?.props?.className === 'h-2');
    elements.push(<p key={i} className={isLead ? 'mb-1 font-medium' : 'mb-1'}>{inlineFormat(line)}</p>);
    i++;
  }

  return elements;
}

function inlineFormat(text: string): React.ReactNode {
  // Bold **text** or __text__
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
  return parts.map((part, i) => {
    if (/^\*\*(.+)\*\*$/.test(part) || /^__(.+)__$/.test(part)) {
      const inner = part.replace(/^\*\*|\*\*$|^__|__$/g, '');
      return <strong key={i} className="font-semibold text-[#3A1A08]">{inner}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

// Show rating prompt on ~40% of responses, but never two in a row
function shouldShowRating(messages: Message[]): boolean {
  const lastRated = [...messages].reverse().findIndex(m => m.showRating);
  if (lastRated !== -1 && lastRated < 2) return false; // cooldown
  return Math.random() < 0.4;
}

// Conversations kept on this device, newest first. Storage can be full or blocked: the chat works without it
interface Chat {
  id: string;
  title: string;
  updated: number;
  messages: Message[];
}

const STORE = 'anndal.conversations';
const KEPT = 50;
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function loadChats(): Chat[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function Chatbot() {
  const { t, i18n } = useTranslation();
  usePageMeta('chatbot');
  const isFr = i18n.language.startsWith('fr');

  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<Chat[]>(loadChats);
  const [chatId, setChatId] = useState(newId);
  // Open beside the chat on a wide screen, closed on a phone
  const [panelOpen, setPanelOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState<number | null>(null);   // the bar of the balafon the reader touched
  const [noticeOpen, setNoticeOpen] = useState(false);           // the full legal notice under the question box
  // Short or detailed answers: the choice stays on this device
  const [brief, setBrief] = useState(() => localStorage.getItem('anndal.brief') === '1');
  // The owner's settings from the brain (admin/settings.ini); the site keeps its own defaults when they are not there
  const [config, setConfig] = useState<SiteConfig | null>(null);
  useEffect(() => {
    getConfig().then((c) => {
      setConfig(c);
      if (c && localStorage.getItem('anndal.brief') === null) setBrief(c.chat.default_length === 'short');
    });
  }, []);
  const chooseLength = (short: boolean) => { setBrief(short); localStorage.setItem('anndal.brief', short ? '1' : '0'); };
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // An empty chat stays at the top, so its title is not scrolled under the header
    if (messages.length === 0) window.scrollTo({ top: 0 });
    else messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // The box follows its text, also when an example fills it or sending empties it
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, 150)}px`;
  }, [input, messages.length]);

  // The cursor comes back once the answer has landed; not on a phone, where the keyboard would cover the answer
  const wasLoading = useRef(false);
  useEffect(() => {
    if (wasLoading.current && !loading && window.matchMedia('(hover: hover)').matches) inputRef.current?.focus({ preventScroll: true });
    wasLoading.current = loading;
  }, [loading]);

  // Keep the conversation on screen in the saved list
  useEffect(() => {
    if (messages.length === 0) return;
    setChats((all) => {
      const before = all.find((c) => c.id === chatId);
      const changed = !before || before.messages !== messages;
      if (!changed) return all;
      const chat = { id: chatId, title: messages[0].content.slice(0, 60), updated: Date.now(), messages };
      return [chat, ...all.filter((c) => c.id !== chatId)].slice(0, KEPT);
    });
  }, [messages, chatId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(chats));
    } catch {
      // storage refused: the conversations last as long as the page
    }
  }, [chats]);

  const closeOnPhone = () => {
    if (!window.matchMedia('(min-width: 1024px)').matches) setPanelOpen(false);
  };
  const startNew = () => {
    setChatId(newId());
    setMessages([]);
    setInput('');
    closeOnPhone();
    inputRef.current?.focus();
  };
  const openChat = (id: string) => {
    const chat = chats.find((c) => c.id === id);
    if (!chat) return;
    setChatId(id);
    setMessages(chat.messages);
    closeOnPhone();
  };
  const deleteChat = (id: string) => {
    setChats((all) => all.filter((c) => c.id !== id));
    if (id === chatId) startNew();
  };
  const clearChats = () => {
    const sure = window.confirm(isFr ? 'Effacer toutes les conversations de cet appareil ?' : 'Erase every conversation on this device?');
    if (!sure) return;
    setChats([]);
    startNew();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    return send(input);
  };

  // shown: what appears in the reader's bubble; clarified: the reader has just answered our question
  const send = async (text: string, opts: { shown?: string; clarified?: boolean } = {}) => {
    if (!text.trim() || loading) return;

    const userMessage: Message = { role: 'user', content: (opts.shown ?? text).trim(), apiText: opts.shown ? text.trim() : undefined };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    const french = isFrenchText(userMessage.content, isFr);

    try {
      const history = newMessages.map(m => ({ role: m.role, content: m.apiText ?? m.content }));
      const result = await chatbot(text.trim(), history, french ? 'fr' : 'en', brief ? 'short' : 'full', !!opts.clarified);
      const showRating = shouldShowRating(newMessages);
      // the band goes under every Nth answer that rests on sources (the owner sets N)
      const withSources = newMessages.filter(m => m.role === 'assistant' && m.offer).length + 1;
      const every = config?.sponsors.every_n_answers ?? 1;
      const showBand = (config?.sponsors.enabled ?? true) && result.offer && withSources % every === 0;
      setMessages([...newMessages, {
        role: 'assistant',
        content: result.answer,
        sources: result.sources,
        showRating: showRating && !result.clarify,      // a question to the reader is not an answer to rate
        french,
        brief,
        sponsors: result.sponsors,
        offer: result.offer,
        showBand,
        // the question that was not understood stays with the choice, so the context is never lost
        clarify: result.clarify ? { ...result.clarify, original: text.trim() } : undefined,
      }]);
    } catch {
      setMessages([...newMessages, {
        role: 'assistant',
        content: french ? 'Une erreur est survenue. Veuillez réessayer.' : 'An error occurred. Please try again.',
        french,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleRate = useCallback(async (msgIdx: number, rating: 'up' | 'down') => {
    setMessages(prev => prev.map((m, i) =>
      i === msgIdx ? { ...m, rated: rating } : m
    ));
    const msg = messages[msgIdx];
    const userMsg = messages[msgIdx - 1];
    await submitFeedback(
      userMsg?.content ?? '',
      msg.content,
      rating,
      msg.french ? 'fr' : 'en'
    );
  }, [messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  // The start screen: a bar of the balafon brings its own questions. When the owner has written questions in the
  // settings, those come first, until the reader touches a bar.
  const atStart = messages.length === 0;
  const subjects = isFr ? SUBJECTS.fr : SUBJECTS.en;
  const ownQuestions = (isFr ? config?.chat.suggested_fr : config?.chat.suggested_en) ?? [];
  const chosen = subject ?? (ownQuestions.length > 0 ? null : 0);
  const examples = chosen === null ? ownQuestions : subjects[chosen].questions;
  const useExample = (question: string) => { setInput(question); inputRef.current?.focus(); };

  return (
    <div className="anndal min-h-screen flex flex-col">
      <Header simple={true} chatMode={true} />
      <ChatSidebar
        open={panelOpen}
        chats={chats}
        currentId={chatId}
        busy={loading}
        french={isFr}
        onToggle={() => setPanelOpen((o) => !o)}
        onNew={startNew}
        onPick={openChat}
        onDelete={deleteChat}
        onClear={clearChats}
      />

      <div className={`flex-1 flex flex-col transition-[padding] duration-200 ${panelOpen ? 'lg:pl-[18.5rem]' : ''}`}>
      <main className={`flex-1 flex flex-col w-full mx-auto pt-32 sm:pt-40 lg:pt-28 px-4 ${atStart ? 'max-w-[792px] justify-center pb-10' : 'max-w-[880px]'}`}>

        {atStart ? (
          <div className="animate-fade-in-up">
            <h1 className="anndal-title">{t('chatbot_title')}</h1>
            <Balafon subjects={subjects} chosen={chosen} label={isFr ? 'Choisissez un sujet' : 'Choose a subject'} onChoose={setSubject} />
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto py-4 sm:py-8">
          <div className="space-y-6">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start items-start'} animate-slide-up`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white border border-[#EAD9C6] flex items-center justify-center">
                    <img src="/tools/anndal-symbol.svg" alt="Anndal" className="w-10 h-10 object-contain" />
                  </div>
                )}

                <div className={`flex flex-col gap-2 min-w-0 max-w-[85vw] ${msg.role === 'assistant' ? 'sm:max-w-[44rem]' : 'sm:max-w-xl'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 sm:px-5 sm:py-4 text-base sm:text-[17px] leading-[1.65] ${
                      msg.role === 'assistant'
                        ? `bg-[#FCFAF7] border border-[#622504]/10 text-[#3A1A08] shadow-card ${idx === messages.length - 1 ? 'answer-rim answer-arrived' : ''}`
                        : 'bg-[#F7E6CD] text-[#3A1A08]'
                    }`}
                  >
                    {/* Rendered content */}
                    <div
                      className={msg.role === 'assistant' ? 'prose-sm' : 'prose-sm'}
                      lang={msg.role === 'assistant' ? (msg.french ? 'fr' : 'en') : undefined}
                    >
                      {msg.role === 'assistant'
                        ? renderMarkdown(msg.content)
                        : <p>{msg.content}</p>
                      }
                    </div>

                    {/* Legal sources */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[#EAD9C6]">
                        <p className="text-xs font-bold text-[#622504] uppercase tracking-widest mb-3">
                          {msg.french ? 'Sources juridiques' : 'Legal Sources'}
                        </p>
                        {/* every reference is shown whole: a long title goes on to the next line, never cut */}
                        <ol className="space-y-2">
                          {msg.sources.map((source, i) => (
                            <li key={i} className="px-3 py-2.5 bg-[#FCF8F2] rounded-lg border border-[#EAD9C6]">
                              <p className="flex items-start gap-2.5 text-[15px] leading-6 font-semibold text-[#3A1A08]">
                                <span className="shrink-0 min-w-6 h-6 px-1.5 rounded-full bg-[#F7E6CD] flex items-center justify-center text-xs font-bold text-[#622504] border border-[#AC571C]/20">
                                  {source.num ?? i + 1}
                                </span>
                                <span className="min-w-0 break-words">{source.article}</span>
                              </p>
                              {/* a number such as 0001/R/SG/2016 may only turn at a slash */}
                              <p className="mt-1 sm:pl-[2.125rem] text-sm leading-normal text-[#6B4A35] break-words">
                                {source.law.split('/').map((part, n) => <Fragment key={n}>{n > 0 && <>/<wbr /></>}{part}</Fragment>)}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>

                  {msg.role === 'assistant' && msg.clarify && idx === messages.length - 1 && !loading && (
                    <ClarifyChoices
                      options={msg.clarify.options}
                      french={!!msg.french}
                      onPick={(choice) => send(`${msg.clarify!.original} (${choice})`, { shown: choice, clarified: true })}
                      onOther={(own) => send(`${msg.clarify!.original} (${own})`, { shown: own, clarified: true })}
                    />
                  )}

                  {msg.role === 'assistant' && idx === messages.length - 1 && idx > 0 && !loading && msg.offer && config?.chat.practice_link !== false && (
                    <button
                      onClick={() => send(msg.french ? 'Testez-moi sur cette réponse' : 'Test me on this answer')}
                      className="self-start pl-1 text-[13px] text-[#AC571C] hover:text-[#622504] underline underline-offset-2"
                    >
                      {msg.french ? 'Testez-vous sur cette réponse' : 'Test yourself on this answer'}
                    </button>
                  )}

                  {msg.role === 'assistant' && idx === messages.length - 1 && !loading && msg.showBand && (
                    <Suspense fallback={null}>
                      <SponsorBand
                        sponsors={msg.sponsors && msg.sponsors.length > 0 ? msg.sponsors : openSlots(!!msg.french)}
                        rotateSeconds={config?.sponsors.rotate_seconds ?? 12}
                        hideAfterSeconds={config?.sponsors.hide_after_seconds ?? 0}
                        french={!!msg.french}
                        photoBase={getBackendUrl()}
                      />
                    </Suspense>
                  )}

                  {/* Rating prompt — shown on selected assistant messages */}
                  {msg.role === 'assistant' && msg.showRating && (
                    <div className="flex items-center gap-2 pl-1">
                      {msg.rated ? (
                        <span className="text-[13px] text-[#80604B] italic">
                          {msg.rated === 'up'
                            ? (msg.french ? 'Merci pour votre retour !' : 'Thanks for your feedback!')
                            : (msg.french ? 'Noté, nous allons améliorer cela.' : 'Noted, we\'ll work on improving this.')}
                        </span>
                      ) : (
                        <>
                          <span className="text-[13px] text-[#80604B]">
                            {msg.french ? 'Cette réponse vous a-t-elle aidé ?' : 'Was this response helpful?'}
                          </span>
                          <button
                            onClick={() => handleRate(idx, 'up')}
                            className="p-1.5 rounded-lg hover:bg-green-50 hover:text-green-600 text-[#80604B]/70 transition-colors"
                            title={msg.french ? 'Utile' : 'Helpful'}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleRate(idx, 'down')}
                            className="p-1.5 rounded-lg hover:bg-red-50 hover:text-red-500 text-[#80604B]/70 transition-colors"
                            title={msg.french ? 'Pas utile' : 'Not helpful'}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018c.163 0 .326.02.485.06L17 4m-7 10v2a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-[#622504] flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-3 justify-start animate-fade-in">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white border border-[#EAD9C6] flex items-center justify-center">
                  <img src="/tools/anndal-symbol.svg" alt="Anndal" className="w-10 h-10 object-contain animate-pulse" />
                </div>
                {/* the waiting pill slowly takes the shape of the answer box */}
                <div className="flex-1 min-w-0 max-w-[85vw] sm:max-w-3xl">
                  <div
                    className="answer-rim answer-waiting bg-white shadow-card flex items-center justify-center gap-2 px-6"
                    onAnimationEnd={(e) => {
                      if (e.animationName === 'answer-grow') messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <div className="flex space-x-1">
                      <div className="w-1.5 h-1.5 bg-[#622504] rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
                      <div className="w-1.5 h-1.5 bg-[#AC571C] rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                      <div className="w-1.5 h-1.5 bg-[#EBA01C] rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                    </div>
                    <WaitingWord />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
        )}

        {/* The question box: in the middle of the start screen, then at the bottom of the window while the answers scroll */}
        <div className={atStart ? 'relative z-30' : 'sticky bottom-0 z-30 w-full pb-4 pt-10 bg-gradient-to-t from-[#FCF8F2] from-80% to-transparent'}>
          <form onSubmit={handleSubmit} className={`ask ${atStart ? '' : 'ask-talking'}`}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('chatbot_placeholder')}
              aria-label={isFr ? 'Votre question' : 'Your question'}
              rows={atStart ? 2 : 1}
              disabled={loading}
            />
            <div className="ask-row">
              <div className="ask-length" role="group" aria-label={isFr ? 'Longueur de la réponse' : 'Answer length'}>
                {[true, false].map(short => (
                  <button key={String(short)} type="button" onClick={() => chooseLength(short)} aria-pressed={brief === short}>
                    {short ? (isFr ? 'Courte' : 'Short') : (isFr ? 'Détaillée' : 'Detailed')}
                  </button>
                ))}
              </div>
              <LocalLanguageButton isFr={isFr} />
              <button type="submit" className="ask-send" disabled={loading || !input.trim()} aria-label={isFr ? 'Envoyer' : 'Send'}>
                {loading ? (
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
                    <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
                  </svg>
                )}
              </button>
            </div>
          </form>
          <p className="ask-warning">
            {noticeOpen ? t('disclaimer_text') : t('disclaimer_short')}{' '}
            <button type="button" onClick={() => setNoticeOpen(o => !o)} aria-expanded={noticeOpen}>
              {noticeOpen ? (isFr ? 'Réduire' : 'Show less') : (isFr ? 'En savoir plus' : 'Learn more')}
            </button>
          </p>
        </div>

        {atStart && (
          <div className="ask-examples">
            {examples.map((q, i) => (
              // on a phone only the first two fit comfortably
              <button key={q} type="button" onClick={() => useExample(q)} className={i >= 2 ? 'hidden sm:block' : ''}>
                {q.replace(/ \?/g, '\u00a0?')}
              </button>
            ))}
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
