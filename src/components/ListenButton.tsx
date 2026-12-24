// "Écouter": the device reads the answer aloud, passage by passage. Pausing stops the voice and remembers the passage,
// because Android phones do not know how to pause. Nothing is shown when the device has no voice for the language.
// Author: A.Njock

import { useCallback, useEffect, useRef, useState } from 'react';
import { pickVoice, speakable } from '../lib/speech';

/** A stretch of the answer to read; `part` is the title it stands behind. */
export interface Reading { label: string; text: string; part?: number }

const WORDS = {
  fr: { listen: 'Écouter', stop: 'Arrêter', pause: 'Pause', resume: 'Reprendre', reading: 'Lecture' },
  en: { listen: 'Listen', stop: 'Stop', pause: 'Pause', resume: 'Resume', reading: 'Reading' },
};

let hush: (() => void) | null = null;   // one answer is read at a time
export const stopReading = () => hush?.();

function useVoice(french: boolean) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    // phones hand over their list of voices late, and not all of them say when it is ready
    const look = () => setVoice(pickVoice(synth.getVoices(), french));
    look();
    const later = setTimeout(look, 1000);
    synth.addEventListener?.('voiceschanged', look);
    return () => {
      clearTimeout(later);
      synth.removeEventListener?.('voiceschanged', look);
    };
  }, [french]);
  return voice;
}

export default function ListenButton({ readings, french, onPart }: { readings: Reading[]; french: boolean; onPart: (part: number) => void }) {
  const voice = useVoice(french);
  const words = french ? WORDS.fr : WORDS.en;
  const [state, setState] = useState<'off' | 'reading' | 'paused'>('off');
  const [label, setLabel] = useState('');
  const queue = useRef<{ said: string; from: Reading }[]>([]);
  const at = useRef(0);
  const turn = useRef(0);                                   // a voice we have stopped must not start the next passage
  const spoken = useRef<SpeechSynthesisUtterance | null>(null);   // kept, or some browsers forget to say when it ends

  const quiet = useCallback(() => {
    turn.current++;
    spoken.current = null;
    window.speechSynthesis?.cancel();
  }, []);
  const stop = useCallback(() => {
    quiet();
    setState('off');
    if (hush === stop) hush = null;
  }, [quiet]);
  useEffect(() => () => { if (hush === stop) { quiet(); hush = null; } }, [quiet, stop]);
  useEffect(() => {
    window.addEventListener('pagehide', stop);
    return () => window.removeEventListener('pagehide', stop);
  }, [stop]);

  if (!voice) return null;

  const read = (index: number) => {
    const mine = turn.current;
    const passage = queue.current[index];
    if (!passage) return stop();
    at.current = index;
    if (passage.from !== queue.current[index - 1]?.from || index === 0) {
      setLabel(passage.from.label);
      if (passage.from.part !== undefined) onPart(passage.from.part);
    }
    const utterance = new SpeechSynthesisUtterance(passage.said);
    utterance.voice = voice;
    utterance.lang = voice.lang.replace('_', '-');
    utterance.onend = () => { if (turn.current === mine) read(index + 1); };
    utterance.onerror = () => { if (turn.current === mine) stop(); };
    spoken.current = utterance;
    window.speechSynthesis.speak(utterance);
  };
  const start = () => {
    hush?.();
    hush = stop;
    queue.current = readings.flatMap((from) => speakable(from.text, french).map((said) => ({ said, from })));
    setState('reading');
    read(0);
  };
  const pause = () => { quiet(); setState('paused'); };
  const resume = () => { setState('reading'); read(at.current); };

  return (
    <>
      <button type="button" className="listen" onClick={state === 'off' ? start : stop}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {state === 'off' ? <path d="M4 10v4h3.5L12 18V6L7.5 10H4zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11" /> : <path d="M7 7h10v10H7z" />}
        </svg>
        {state === 'off' ? words.listen : words.stop}
      </button>
      {state !== 'off' && (
        <div className="player" role="group" aria-label={words.reading}>
          <span className="player-label">{label}</span>
          <button type="button" onClick={state === 'reading' ? pause : resume}>{state === 'reading' ? words.pause : words.resume}</button>
          <button type="button" onClick={stop}>{words.stop}</button>
        </div>
      )}
    </>
  );
}
