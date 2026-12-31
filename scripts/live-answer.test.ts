// The answer shown while it is written. Run: npm test
// Author: A.Njock
import assert from 'node:assert/strict';
import test from 'node:test';
import { draftOf } from '../src/lib/answerParts.ts';
import { readLive, type Draft } from '../src/lib/liveAnswer.ts';

const stream = (text: string, size: number) => {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(c) { for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size)); c.close(); },
  });
};
const lines = '\n{"draft":"Le préavis"}\n{"add":" est dû [1]."}\n\n{"checking":true}\n{"final":{"answer":"Le préavis est dû [1]."},"revised":false}\n';

for (const size of [1, 7, 4096]) test(`the lines are read whatever the size of the pieces (${size})`, async () => {
  const seen: Draft[] = [];
  const { data, revised } = await readLive(stream(lines, size), (d) => seen.push(d));
  assert.equal(data.answer, 'Le préavis est dû [1].');
  assert.equal(revised, false);
  if (size < 4096) assert.deepEqual(seen.at(-1), { text: 'Le préavis est dû [1].', checking: true });
});

test('an answer that stops before its end, or a failure, is an error', async () => {
  await assert.rejects(readLive(stream('{"draft":"Le"}\n', 5), () => {}), /cut off/);
  await assert.rejects(readLive(stream('{"detail":"Query failed"}\n', 5), () => {}), { code: 'failed' });
});

const LEAD = 'Oui, le salarié licencié a droit à un préavis, à une indemnité et à son certificat de travail, sauf en cas de faute lourde reconnue par le juge compétent [1].';

test('an answer with titles shows its opening and the names of what follows', () => {
  const view = draftOf(`${LEAD}\n\n## 1. Le préavis\n\nSa durée dépend de l'ancienneté [2].\n\n## 2. L'indemn`);
  assert.equal(view.shown, LEAD);
  assert.deepEqual(view.titles, ['1. Le préavis', "2. L'indemn"]);
});

test('an answer that starts on a title shows its first part', () => {
  const view = draftOf(`## Vos droits\n\n${LEAD}\n\n## La suite\n\nTexte`);
  assert.match(view.shown, /Vos droits[^]*sauf en cas/);
  assert.deepEqual(view.titles, ['La suite']);
});

test('an answer without titles is shown as far as it goes, with no loose sign', () => {
  assert.equal(draftOf(`${LEAD}\n\nLe délai est de **trois mo`).shown, `${LEAD}\n\nLe délai est de **trois mo**`);
  assert.equal(draftOf(`${LEAD}\n\nLe délai est de **`).shown, `${LEAD}\n\nLe délai est de`);
  assert.equal(draftOf(`${LEAD}\n\n##`).shown, LEAD);
});
