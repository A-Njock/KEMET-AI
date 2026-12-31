// What the reader sees when there is no answer: one plain sentence in their language, never the technical reason.
// The codes are those of guard.py in the brain; "connection" and "silent" are ours.
// Author: A.Njock

const SAY = {
  connection: ['Connexion impossible. Vérifiez votre réseau, puis réessayez.', 'No connection. Check your network, then try again.'],
  silent: ['Anndal ne répond pas pour le moment. Vérifiez votre connexion ou réessayez dans une minute.', 'Anndal is not answering at the moment. Check your connection or try again in a minute.'],
  failed: ['Une erreur est survenue de notre côté. Veuillez réessayer dans un instant.', 'Something went wrong on our side. Please try again in a moment.'],
  starting: ['Anndal est en train de démarrer. Veuillez réessayer dans une minute.', 'Anndal is starting up. Please try again in a minute.'],
  at_once: ['Trop de questions sont en cours depuis votre connexion, peut-être partagée. Réessayez dans un instant.', 'Too many questions are being answered on your connection, which may be shared. Try again in a moment.'],
  too_many: ['Beaucoup de questions sont arrivées depuis votre connexion, peut-être partagée. Veuillez réessayer plus tard.', 'Many questions have come from your connection, which may be shared. Please try again later.'],
  busy: ['Anndal reçoit trop de questions en ce moment. Veuillez réessayer plus tard.', 'Anndal is receiving too many questions right now. Please try again later.'],
  too_long: ['Votre message est trop long. Raccourcissez-le ou commencez une nouvelle conversation.', 'Your message is too long. Shorten it or start a new conversation.'],
  unreadable: ["Nous n'avons pas pu lire votre demande. Veuillez la reformuler.", 'We could not read your request. Please write it again.'],
} as const;

export type Code = keyof typeof SAY;

export class Trouble extends Error {
  readonly code: Code;
  constructor(code: unknown) {
    const known = typeof code === 'string' && Object.keys(SAY).includes(code) ? (code as Code) : 'failed';
    super(known);
    this.code = known;
  }
  /** Asking again at once would bring the same reply. */
  get final(): boolean {
    return this.code !== 'failed';
  }
}

const BY_STATUS: Record<number, Code> = { 413: 'too_long', 422: 'unreadable', 429: 'too_many', 502: 'starting', 503: 'starting', 504: 'starting' };

/** The trouble behind a reply that is not an answer. An older brain, or the host in front of it, sends no code. */
export async function troubleOf(response: Response): Promise<Trouble> {
  const said = await response.json().catch(() => null);
  return new Trouble(said?.code ?? BY_STATUS[response.status]);
}

export function sentenceFor(error: unknown, language: string): string {
  // fetch reports a line that breaks and a brain that is down in the same way: we blame the network only when there is none
  const lost: Code = globalThis.navigator?.onLine === false ? 'connection' : 'silent';
  const code = error instanceof Trouble ? error.code : error instanceof TypeError ? lost : 'failed';
  return SAY[code][language === 'en' ? 1 : 0];
}

export const MOST_LETTERS = 100_000;     // of one message, as in the brain
const MOST_IN_ALL = 300_000;             // of a conversation, the latest messages first
export const READ_WHOLE = 4_000;         // of a question: beyond, the brain reads its start and its end

/** The end of a very long conversation: the brain keeps no more, and refuses a request that is far too large. */
export function latest<T extends { content: string }>(history: T[]): T[] {
  let left = MOST_IN_ALL;
  let from = history.length;
  while (from > 0 && (left -= history[from - 1].content.length) >= 0) from--;
  return from < history.length ? history.slice(from) : history.slice(-1);
}

interface Turn { role: string; content: string; failed?: boolean; apiText?: string; sources?: unknown[] }

/** The conversation a message comes after. The same question asked again takes the place of the try that got no answer. */
export function before<T extends Turn>(messages: T[], text: string): T[] {
  const asked = messages.at(-1)?.failed ? messages.at(-2) : undefined;
  return asked?.role === 'user' && (asked.apiText ?? asked.content).trim() === text.trim() ? messages.slice(0, -2) : messages;
}

/** What the brain is told of a conversation: our own sentences about a failure are not answers. */
export const told = (messages: Turn[]) => messages.filter((m) => !m.failed).map((m) => ({ role: m.role, content: m.apiText ?? m.content }));

// How a failure was written in the conversation before 2027, technical reason included
const OLD_FAILURE = /^(Erreur ?: |Erreur de connexion au serveur\.|Connection error\.|Une erreur est survenue\. Veuillez réessayer\.$|An error occurred\. Please try again\.$)/;

/** A saved conversation, its old failures put in plain words. */
export function plainFailures<T extends Turn & { french?: boolean }>(messages: T[]): T[] {
  return messages.map((m) => m.role === 'assistant' && !m.failed && !m.sources?.length && OLD_FAILURE.test(m.content)
    ? { ...m, failed: true, content: SAY.failed[m.french === false ? 1 : 0] } : m);
}

/** The line under the question box when the text is long; null for an ordinary question. */
export function lengthNote(letters: number, french: boolean): string | null {
  if (letters >= MOST_LETTERS) return french ? 'Texte trop long : seul le début a été gardé.' : 'Text too long: only its start was kept.';
  if (letters > READ_WHOLE) return french ? 'Texte long : Anndal lit surtout le début et la fin. Mettez votre question au début.'
    : 'Long text: Anndal mostly reads the start and the end. Put your question first.';
  return null;
}
