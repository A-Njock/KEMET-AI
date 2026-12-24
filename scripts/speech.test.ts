// Tests of the text handed to the phone's voice. Run: npm test. Author: A.Njock
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickVoice, speakable } from '../src/lib/speech.ts';

const fr = (text: string) => speakable(text, true).join(' ');
const en = (text: string) => speakable(text, false).join(' ');

test('marks that the eye skips are not read', () => {
  assert.equal(fr('## Le délai\n\n- **Dix jours** pour rendre *la caution* [2][3].'), 'Le délai. Dix jours pour rendre la caution.');
  assert.equal(fr('⚠ À vérifier : Article 9.'), 'À vérifier : Article 9.');
});

test('a number written twice is read once', () => {
  assert.equal(fr('de cinq (05) à dix (10) ans'), 'de cinq à dix ans');
  assert.equal(fr('deux millions (2 000 000) de francs'), 'deux millions de francs');
  assert.equal(en('at least two (2) years'), 'at least two years');
  assert.equal(fr('article 27 (1) du code (2016)'), 'article 27 (1) du code (2016)');
});

test('amounts are read as one number', () => {
  assert.equal(fr('100 000 FCFA ou 1\u202f000\u00a0000 F CFA'), '100000 francs céfa ou 1000000 francs céfa');
  assert.equal(en('500,000 FCFA'), '500000 C F A francs');
});

test('the number of a law is read without its slash', () => {
  assert.equal(fr('la loi N° 2050/007 du 3 mai'), 'la loi numéro 2050 007 du 3 mai');
});

test('a long text is cut at sentences, in pieces a phone can say in one go', () => {
  const pieces = speakable(`${'Une phrase courte. '.repeat(30)}${'mot, '.repeat(120)}fin.`, true);
  assert.ok(pieces.length > 5);
  assert.ok(pieces.every((p) => p.length <= 220 && p.trim()));
  assert.equal(pieces.join(' ').match(/courte/g)!.length, 30);
  assert.equal(pieces.join(' ').match(/mot/g)!.length, 120);
});

test('only a voice that lives on the device, in the right language, is used', () => {
  const voice = (lang: string, localService: boolean, isDefault = false) => ({ lang, localService, default: isDefault, name: lang, voiceURI: lang });
  assert.equal(pickVoice([voice('en-US', true), voice('fr-FR', false)], true), null);
  assert.equal(pickVoice([voice('fr-CA', true), voice('fr_FR', true)], true)?.lang, 'fr_FR');
  assert.equal(pickVoice([voice('fr-CA', true)], true)?.lang, 'fr-CA');
  assert.equal(pickVoice([voice('en-IN', true), voice('en-GB', true, true)], false)?.lang, 'en-GB');
});
