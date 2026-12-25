// The remarks about our copy leave old conversations, and nothing else does. Run: npm test
// Author: A.Njock
import assert from 'node:assert/strict';
import test from 'node:test';
import { withoutCopyRemarks } from '../src/lib/copyRemarks.ts';

const cases: [string, string][] = [
  ['CODE DE LA NATIONALITE (copie non officielle)', 'CODE DE LA NATIONALITE'],
  ['CODE ELECTORAL (COPIE NON OFFICIELLE)', 'CODE ELECTORAL'],
  ['LOI X (version consolidée non officielle)', 'LOI X'],
  ['LOI Y (transcription non officielle, à vérifier sur le Journal officiel)', 'LOI Y'],
  ['LOI Z (texte lu par reconnaissance, à vérifier)', 'LOI Z'],
  ['ORDONNANCE (copie non officielle ; modification de 1983 non intégrée)', 'ORDONNANCE (modification de 1983 non intégrée)'],
  ['Une copie non officielle ne vaut pas preuve (article 5).', 'Une copie non officielle ne vaut pas preuve (article 5).'],
];

for (const [before, after] of cases) test(before, () => assert.equal(withoutCopyRemarks(before), after));

test('a saved conversation stays readable once cleaned', () => {
  const chats = [{ messages: [{ content: 'Voir "la loi" (copie non officielle).', sources: [{ law: cases[0][0] }] }] }];
  const read = JSON.parse(withoutCopyRemarks(JSON.stringify(chats)));
  assert.equal(read[0].messages[0].content, 'Voir "la loi".');
  assert.equal(read[0].messages[0].sources[0].law, cases[0][1]);
});
