function getBackendUrl(): string {
  const env = import.meta.env.VITE_RAG_BACKEND_URL;
  return (!env || env === 'proxy' || env === '') ? '' : env;
}

// Chatbot API
export async function chatbot(
  query: string,
  conversationHistory: Array<{ role: string; content: string }> = [],
  language: string = 'fr',
  length: 'short' | 'full' = 'full'
): Promise<{ answer: string; sources: any[] }> {
  try {
    const backendUrl = getBackendUrl();
    const queryUrl = backendUrl ? `${backendUrl}/query` : '/query';

    const response = await fetch(queryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: query,
        history: conversationHistory,
        top_k: 5,
        language,
        length,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Backend error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return { answer: data.answer || 'Erreur: aucune réponse du serveur.', sources: data.sources || [] };
  } catch (error) {
    console.error('Error calling RAG backend:', error);
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      return { answer: language === 'en'
        ? 'Connection error. Please check that the server is online.'
        : 'Erreur de connexion au serveur. Veuillez vérifier que le serveur est en ligne.',
        sources: [] };
    }
    return { answer: `Erreur: ${msg}`, sources: [] };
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
