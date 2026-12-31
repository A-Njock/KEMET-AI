import { readLive, type Draft } from './liveAnswer';

export function getBackendUrl(): string {
  const env = import.meta.env.VITE_RAG_BACKEND_URL;
  return (!env || env === 'proxy' || env === '') ? '' : env;
}

interface Reply {
  answer: string; sources: any[]; sponsors: any[]; offer: boolean;
  clarify?: { question: string; options: string[] };
  revised?: boolean;     // the check changed something the reader had seen while it was written
}

// Chatbot API. onDraft receives the answer while it is being written
export async function chatbot(
  query: string,
  conversationHistory: Array<{ role: string; content: string }> = [],
  language: string = 'fr',
  length: 'short' | 'full' = 'full',
  clarified: boolean = false,
  cited: string[] = [],
  onDraft?: (draft: Draft) => void
): Promise<Reply> {
  try {
    const backendUrl = getBackendUrl();
    const body = JSON.stringify({
      question: query,
      history: conversationHistory,
      top_k: 5,
      language,
      length,
      clarified,
      cited,
    });
    const post = (path: string) =>
      fetch(`${backendUrl}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

    let data: any;
    let revised = false;
    if (onDraft) {
      try {
        const live = await post('/answer/live');
        if (live.ok && live.body) ({ data, revised } = await readLive(live.body, onDraft));
      } catch (error) {
        // the line broke: the whole answer is asked for below, and the brain may already have it ready
        console.warn('Live answer interrupted:', error);
      }
    }

    // A brain without /answer/live: /answer keeps the connection busy while a long answer is made; a phone drops a silent request after
    // about a minute ("Load failed"). A brain without /answer still serves /query.
    if (!data) {
      let response = await post('/answer');
      if (response.status === 404 || response.status === 405) response = await post('/query');

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend error: ${response.status} - ${errorText}`);
      }
      data = await response.json();
    }
    if (data.detail && !data.answer) throw new Error(`Backend error: ${data.detail}`);
    // offer: whether the answer carries the professionals line (a brain without the field offers it with sources)
    return { answer: data.answer || 'Erreur: aucune réponse du serveur.', sources: data.sources || [], sponsors: data.sponsors || [],
             revised, offer: data.offer ?? (data.sources || []).length > 0,
             // a choice for the reader, when the question can be read several ways and nothing was found
             clarify: data.clarify && Array.isArray(data.clarify.options) && data.clarify.options.length >= 2 ? data.clarify : undefined };
  } catch (error) {
    console.error('Error calling RAG backend:', error);
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed')) {
      return { answer: language === 'en'
        ? 'Connection error. Please check that the server is online.'
        : 'Erreur de connexion au serveur. Veuillez vérifier que le serveur est en ligne.',
        sources: [], sponsors: [], offer: false };
    }
    return { answer: `Erreur: ${msg}`, sources: [], sponsors: [], offer: false };
  }
}

// What the owner set in the brain's admin/settings.ini (the site keeps its own defaults when this fails)
export interface SiteConfig {
  chat: { default_length: 'short' | 'full'; practice_link: boolean; suggested_fr: string[]; suggested_en: string[] };
  sponsors: { enabled: boolean; rotate_seconds: number; every_n_answers: number; hide_after_seconds: number };
  stats?: { questions_answered: number };   // the running count Anndal shows on its start screen; absent on an older brain
}

export async function getConfig(): Promise<SiteConfig | null> {
  try {
    const backendUrl = getBackendUrl();
    const response = await fetch(backendUrl ? `${backendUrl}/config` : '/config');
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

// Submit thumbs-up / thumbs-down rating
export async function submitFeedback(
  question: string,
  answer: string,
  rating: 'up' | 'down',
  language: string = 'fr'
): Promise<void> {
  try {
    const backendUrl = getBackendUrl();
    const url = backendUrl ? `${backendUrl}/feedback` : '/feedback';
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, answer, rating, language }),
    });
  } catch {
    // non-blocking — rating failure must never break the chat
  }
}
