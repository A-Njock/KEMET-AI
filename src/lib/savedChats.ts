// Conversations kept on this device, newest first. Storage can be full or blocked: the chat works without it.
// Author: A.Njock

import { withoutCopyRemarks } from './copyRemarks.ts';
import { plainFailures } from './trouble.ts';
import type { Source } from '../components/SourceList';

export interface Message {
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
  drafted?: 'whole' | 'titles';   // the reader saw the answer being written
  revised?: boolean;      // the check changed something they had seen
  failed?: boolean;       // there was no answer: the content says so
  clarified?: boolean;    // the reader was answering our question
  apiText?: string;       // what was sent to the brain when it differs from what the reader sees (a chosen option)
  clarify?: { question: string; options: string[]; original: string };   // a choice put to the reader: in place of an answer, or under a broad one
}

export interface Chat {
  id: string;
  title: string;
  updated: number;
  messages: Message[];
}

const STORE = 'anndal.conversations';
export const KEPT = 50;

// What is on the device may have been cut short or changed: one wrong piece must not take the page with it
const isText = (x: unknown): x is string => typeof x === 'string';
const isThing = (x: any) => typeof x === 'object' && x !== null;
const isMessage = (m: any) => isThing(m) && (m.role === 'user' || m.role === 'assistant') && isText(m.content);
const isChat = (c: any) => isThing(c) && isText(c.id) && isText(c.title) && Number.isFinite(c.updated)
  && Array.isArray(c.messages) && c.messages.length > 0 && c.messages.every(isMessage);

/** The words of a message stay; what comes with them stays only when it can be shown. */
const mended = (m: Message): Message => ({
  ...m,
  apiText: isText(m.apiText) ? m.apiText : undefined,
  sources: Array.isArray(m.sources) ? m.sources.filter((s) => isThing(s) && isText(s.article) && isText(s.law)) : undefined,
  sponsors: Array.isArray(m.sponsors) ? m.sponsors.filter(isThing) : undefined,
  clarify: isThing(m.clarify) && isText(m.clarify!.original) && Array.isArray(m.clarify!.options) && m.clarify!.options.every(isText) ? m.clarify : undefined,
});

function read(): Chat[] {
  try {
    const saved = JSON.parse(withoutCopyRemarks(localStorage.getItem(STORE) ?? '[]'));
    return Array.isArray(saved) ? saved.filter(isChat).map((chat) => ({ ...chat, messages: plainFailures(chat.messages.map(mended)) })) : [];
  } catch {
    return [];
  }
}

function write(chats: Chat[]): boolean {
  try {
    localStorage.setItem(STORE, JSON.stringify(chats));
  } catch {
    // storage full: the articles go first, the conversations stay
    try {
      localStorage.setItem(STORE, JSON.stringify(chats, (key, value) => (key === 'text' ? undefined : value)));
    } catch {
      return false;       // storage refused: the conversations last as long as the page
    }
  }
  return true;
}

/** The saved conversations as one tab sees them. Every change starts from what is on the device at that moment: a tab
    that wrote back its own copy would bring back what another one has erased. */
export function savedChats() {
  let chats = read();
  let written = true;
  const followers = new Set<() => void>();
  const show = (now: Chat[]) => { chats = now; followers.forEach((tell) => tell()); };
  const reload = () => {
    const there = read();
    if (written || there.length === 0) { written = true; show(there); }      // otherwise we hold more than the device could take
  };
  const elsewhere = (e: StorageEvent) => { if (e.key === STORE || e.key === null) reload(); };   // another tab
  const back = (e: PageTransitionEvent) => { if (e.persisted) reload(); };                       // a page the browser had put to sleep
  return {
    all: () => chats,
    change(by: (all: Chat[]) => Chat[]) {
      const now = by(written ? read() : chats);
      written = write(now);
      show(now);
    },
    follow(tell: () => void) {
      if (followers.size === 0) {
        window.addEventListener('storage', elsewhere);
        window.addEventListener('pageshow', back);
      }
      followers.add(tell);
      return () => {
        followers.delete(tell);
        if (followers.size > 0) return;
        window.removeEventListener('storage', elsewhere);
        window.removeEventListener('pageshow', back);
      };
    },
  };
}
