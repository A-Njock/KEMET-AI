import { useState, useRef, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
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
          className="self-start max-w-full text-left rounded-xl border border-[#622504]/20 bg-[#FCFAF7] px-4 py-2 text-[15px] text-navy hover:border-[#AC571C] hover:bg-white transition-colors"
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
          className="flex-1 min-w-0 rounded-xl border border-[#622504]/20 bg-white px-3 py-2 text-[15px] text-navy focus:outline-none focus:border-[#AC571C]"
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
    <span className="text-sm text-slate font-medium ml-1">{words[step % words.length]}...</span>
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
      elements.push(<hr key={i} className="border-[#DDE2EE] my-3" />);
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
      return <strong key={i} className="font-semibold text-navy">{inner}</strong>;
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
      inputRef.current?.focus();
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

  const suggestedFr = [
    'Quels sont mes droits en cas de licenciement?',
    'Comment créer une SARL au Cameroun?',
    "Qu'est-ce que le code pénal prévoit pour le vol?",
    "C'est quoi le mandat impératif?",
  ];
  const suggestedEn = [
    'What are my rights if dismissed?',
    'How to create a company in Cameroon?',
    'What does the penal code say about theft?',
  ];

  return (
    <div className="min-h-screen bg-ivory font-sans flex flex-col">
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
      <main className="flex-1 flex flex-col max-w-5xl w-full mx-auto pt-28 sm:pt-40 lg:pt-24 pb-4 px-3 sm:px-4">

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto py-4 sm:py-8">
          {messages.length === 0 && (
            <div className="text-center py-8 sm:py-16 animate-fade-in-up">
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-navy mb-4">{t('chatbot_title')}</h2>
              <p className="text-slate text-base sm:text-lg max-w-md mx-auto">{t('chatbot_start')}</p>

              <div className="mt-6 sm:mt-10 flex flex-wrap justify-center gap-2 sm:gap-3 max-w-lg mx-auto px-1">
                {((isFr ? config?.chat.suggested_fr : config?.chat.suggested_en)?.length
                  ? (isFr ? config!.chat.suggested_fr : config!.chat.suggested_en)
                  : (isFr ? suggestedFr : suggestedEn)).map((q) => (
                  <button
                    key={q}
                    onClick={() => setInput(q)}
                    className="px-3 py-2 sm:px-4 bg-white border border-[#DDE2EE] rounded-full text-sm sm:text-base text-slate hover:border-royal hover:text-royal transition-all duration-200 text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start items-start'} animate-slide-up`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white border border-[#DDE2EE] flex items-center justify-center">
                    <img src="/tools/anndal-symbol.svg" alt="Anndal" className="w-10 h-10 object-contain" />
                  </div>
                )}

                <div className={`flex flex-col gap-2 min-w-0 max-w-[85vw] ${msg.role === 'assistant' ? 'sm:max-w-[44rem]' : 'sm:max-w-xl'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 sm:px-5 sm:py-4 text-base sm:text-[17px] leading-[1.65] ${
                      msg.role === 'assistant'
                        ? `bg-[#FCFAF7] border border-[#622504]/10 text-navy shadow-card ${idx === messages.length - 1 ? 'answer-rim answer-arrived' : ''}`
                        : 'bg-royal text-white'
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
                      <div className="mt-4 pt-4 border-t border-[#DDE2EE]">
                        <p className="text-xs font-bold text-[#622504] uppercase tracking-widest mb-3">
                          {msg.french ? 'Sources juridiques' : 'Legal Sources'}
                        </p>
                        <div className="space-y-2">
                          {msg.sources.map((source, i) => (
                            <div key={i} className="flex flex-col px-3 py-2 bg-ivory rounded-lg border border-[#DDE2EE]">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="w-4 h-4 rounded-full bg-royal-pale flex items-center justify-center text-[11px] font-bold text-royal border border-royal/20">
                                  {source.num ?? i + 1}
                                </span>
                                <span className="text-sm font-semibold text-navy">{source.article}</span>
                              </div>
                              <span className="text-xs text-slate italic pl-6 truncate">{source.law}</span>
                            </div>
                          ))}
                        </div>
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
                        <span className="text-[13px] text-slate/60 italic">
                          {msg.rated === 'up'
                            ? (msg.french ? 'Merci pour votre retour !' : 'Thanks for your feedback!')
                            : (msg.french ? 'Noté, nous allons améliorer cela.' : 'Noted, we\'ll work on improving this.')}
                        </span>
                      ) : (
                        <>
                          <span className="text-[13px] text-slate/60">
                            {msg.french ? 'Cette réponse vous a-t-elle aidé ?' : 'Was this response helpful?'}
                          </span>
                          <button
                            onClick={() => handleRate(idx, 'up')}
                            className="p-1.5 rounded-lg hover:bg-green-50 hover:text-green-600 text-slate/40 transition-colors"
                            title={msg.french ? 'Utile' : 'Helpful'}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleRate(idx, 'down')}
                            className="p-1.5 rounded-lg hover:bg-red-50 hover:text-red-500 text-slate/40 transition-colors"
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
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white border border-[#DDE2EE] flex items-center justify-center">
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

        {/* Input: stays at the bottom of the window while the answers scroll */}
        <div className="sticky bottom-0 z-30 pb-6 pt-12 bg-gradient-to-t from-ivory from-75% to-transparent">
          <p className="text-xs text-center text-slate/60 mb-3 max-w-lg mx-auto">
            <span className="font-semibold text-red-700">{t('disclaimer_text').split(':')[0].trim()}</span>
            {t('disclaimer_text').slice(t('disclaimer_text').split(':')[0].trimEnd().length)}
          </p>
          <form onSubmit={handleSubmit} className="bg-white border border-[#DDE2EE] rounded-2xl shadow-card flex flex-col p-2">
            <div className="flex items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px';
              }}
              onKeyDown={handleKeyDown}
              placeholder={t('chatbot_placeholder')}
              rows={1}
              className="flex-1 bg-transparent text-navy px-4 py-3 max-h-[150px] resize-none focus:outline-none placeholder-slate/40 text-base sm:text-[17px]"
              disabled={loading}
              style={{ minHeight: '48px' }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className={`flex-shrink-0 mb-1 mr-1 p-3 rounded-xl transition-all duration-200 ${
                loading || !input.trim()
                  ? 'bg-[#DDE2EE] text-slate/40 cursor-not-allowed'
                  : 'bg-royal text-white hover:bg-royal-light hover:shadow-btn'
              }`}
            >
              {loading ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 px-2 pb-1 pt-0.5">
              <div className="inline-flex rounded-md border border-[#DDE2EE] bg-[#F6F7FB] p-0.5 text-[13px]" role="group" aria-label={isFr ? 'Longueur de la réponse' : 'Answer length'}>
                {[true, false].map(short => (
                  <button
                    key={String(short)}
                    type="button"
                    onClick={() => chooseLength(short)}
                    aria-pressed={brief === short}
                    className={`px-3 py-1 rounded-[5px] transition-colors ${brief === short ? 'bg-royal/80 text-white font-semibold' : 'text-slate/70 hover:text-[#622504]'}`}
                  >
                    {short ? (isFr ? 'Réponse courte' : 'Short answer') : (isFr ? 'Détaillée' : 'Detailed')}
                  </button>
                ))}
              </div>
              <LocalLanguageButton isFr={isFr} />
            </div>
          </form>
        </div>
      </main>
      </div>
    </div>
  );
}
