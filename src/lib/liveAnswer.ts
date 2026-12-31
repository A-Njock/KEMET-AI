// Reads an answer while the brain writes it: one JSON object per line, as described at /answer/live in the brain.
// Author: A.Njock
import { Trouble } from './trouble.ts';

export interface Draft {
  text: string;
  checking: boolean;     // written to the end, and being compared with the articles
}

export interface Arrived {
  data: any;             // what /answer returns
  revised: boolean;      // the check changed something the reader had seen
}

/** Follows the lines to the end. Throws when the connection ends before the answer. */
export async function readLive(body: ReadableStream<Uint8Array>, onDraft: (draft: Draft) => void): Promise<Arrived> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const draft: Draft = { text: '', checking: false };
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split('\n');
    rest = done ? '' : lines.pop()!;
    let moved = false;
    for (const line of lines) {
      if (!line.trim()) continue;                      // an empty line only keeps the connection busy
      const event = JSON.parse(line);
      if (event.detail) throw new Trouble(event.code);
      if (event.final) return { data: event.final, revised: !!event.revised };
      if (typeof event.draft === 'string') draft.text = event.draft;
      if (typeof event.add === 'string') draft.text += event.add;
      if (event.checking) draft.checking = true;
      moved = true;
    }
    if (moved) onDraft({ ...draft });
    if (done) throw new Error('The answer was cut off');
  }
}
