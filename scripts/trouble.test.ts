// What the reader sees when there is no answer, and very long messages. Run: npm test
// Author: A.Njock
import assert from 'node:assert/strict';
import test from 'node:test';
import { chatbot } from '../src/lib/api.ts';
import { before, latest, lengthNote, MOST_LETTERS, plainFailures, sentenceFor, told, Trouble, troubleOf } from '../src/lib/trouble.ts';

const SECRET = 'Query failed: sk-secret at RAG.py line 12';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

async function asked(replies: Array<Response | Error>, language = 'fr', history: Array<{ role: string; content: string }> = []) {
  const calls: Array<{ path: string; body: any }> = [];
  const real = globalThis.fetch;
  const quiet = console.error;
  const quietToo = console.warn;
  console.error = console.warn = () => {};
  globalThis.fetch = (async (path: string, init: any) => {
    calls.push({ path, body: JSON.parse(init.body) });
    const reply = replies[Math.min(calls.length, replies.length) - 1];
    if (reply instanceof Error) throw reply;
    return reply.clone();
  }) as any;
  try {
    return { reply: await chatbot('Quel délai ?', history, language, 'full', false, [], () => {}), calls: calls.map((c) => c.path), body: calls[0].body };
  } finally {
    globalThis.fetch = real;
    console.error = quiet;
    console.warn = quietToo;
  }
}

test('no technical word reaches the reader, in either language', async () => {
  for (const language of ['fr', 'en']) {
    for (const reply of [json({ detail: SECRET }, 500), json({ detail: SECRET, code: 'nonsense' }), new Response(`<html>${SECRET}</html>`, { status: 502 }),
                         new Response(`{"detail":"${SECRET}"}\n`), new Response(`${SECRET}`), json({}), new Error(SECRET), new TypeError(SECRET)]) {
      const { reply: { answer, failed } } = await asked([reply], language);
      assert.equal(failed, true);
      assert.doesNotMatch(answer, /secret|RAG|Query|\d{3}|Error:|Erreur:/);
      assert.match(answer, language === 'fr' ? /(réessay|Vérifiez)/i : /try again/i);
    }
  }
});

test('a visitor over the limit is told so once: the site does not ask again', async () => {
  for (const code of ['too_many', 'at_once', 'busy']) {
    const { reply, calls } = await asked([json({ detail: 'x', code }, 429)], 'en');
    assert.deepEqual(calls, ['/answer/live']);
    assert.equal(reply.answer, sentenceFor(new Trouble(code), 'en'));
  }
});

test('a line that breaks is still asked again, and the answer comes', async () => {
  const { reply, calls } = await asked([new TypeError('Failed to fetch'), json({ answer: 'Un mois [1].', sources: [{ num: 1 }] })]);
  assert.deepEqual(calls, ['/answer/live', '/answer']);
  assert.equal(reply.answer, 'Un mois [1].');
  assert.equal(reply.failed, undefined);
});

test('a brain without the newer addresses still answers', async () => {
  const { reply, calls } = await asked([json({}, 404), json({}, 404), json({ answer: 'Oui.' })]);
  assert.deepEqual(calls, ['/answer/live', '/answer', '/query']);
  assert.equal(reply.answer, 'Oui.');
});

test('a refusal without a code is read from its status', async () => {
  assert.equal((await troubleOf(json({ detail: 'x' }, 413))).code, 'too_long');
  assert.equal((await troubleOf(new Response('<html>', { status: 503 }))).code, 'starting');
  assert.equal(new Trouble('constructor').code, 'failed');
});

test('a very long conversation keeps its latest messages', async () => {
  const long = Array.from({ length: 50 }, (_, i) => ({ role: 'user', content: String(i).padEnd(10_000, 'x') }));
  assert.equal(latest(long).length, 30);
  assert.equal(latest(long).at(-1), long.at(-1));
  assert.deepEqual(latest(long.slice(0, 5)), long.slice(0, 5));
  assert.equal(latest([{ content: 'x'.repeat(400_000) }]).length, 1);
  assert.deepEqual(latest([]), []);
  assert.equal((await asked([json({ answer: 'Oui.' })], 'fr', long)).body.history.length, 30);
});

const u = (content: string, more = {}) => ({ role: 'user', content, ...more });
const a = (content: string, more = {}) => ({ role: 'assistant', content, ...more });

test('the same question asked again takes the place of the try that failed', () => {
  const good = [u('1'), a('un')];
  assert.deepEqual(before([...good, u('2'), a('oups', { failed: true })], ' 2 '), good);
  assert.deepEqual(before([...good, u('Bail', { apiText: 'Contrat ? (Bail)' }), a('oups', { failed: true })], 'Contrat ? (Bail)'), good);
  assert.deepEqual(before(good, '1'), good);
  assert.deepEqual(before([a('oups', { failed: true })], '1'), [a('oups', { failed: true })]);
});

test('"try again" still finds the question that failed, and never our sentence about the failure', () => {
  const talk = [u('Quel préavis ?'), a('oups', { failed: true })];
  assert.deepEqual(told([...before(talk, 'Réessayez'), u('Réessayez')]), [u('Quel préavis ?'), u('Réessayez')]);
});

test('a conversation saved before loses the technical text of its failures', () => {
  const old = [u('q'), a(`Erreur: Backend error: 500 - ${SECRET}`, { french: true }), u('q'), a('Connection error. Please check that the server is online.', { french: false }),
               u('q'), a('Erreur: aucune réponse du serveur.'), u('Erreur: que faire ?'), a("Erreur de droit : l'article 5 s'applique [1].", { sources: [{}] })];
  const now = plainFailures(old);
  assert.deepEqual(now.map((m: any) => !!m.failed), [false, true, false, true, false, true, false, false]);
  assert.equal(now[1].content, sentenceFor(new Trouble('failed'), 'fr'));
  assert.equal(now[3].content, sentenceFor(new Trouble('failed'), 'en'));
  assert.deepEqual([now[6], now[7]], [old[6], old[7]]);
});

test('the network is blamed only when the device has none', () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const said = (onLine: boolean) => {
    Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true });
    return sentenceFor(new TypeError('Failed to fetch'), 'fr');
  };
  assert.match(said(true), /^Anndal ne répond pas/);
  assert.match(said(false), /^Connexion impossible/);
  if (real) Object.defineProperty(globalThis, 'navigator', real);
});

test('the note under the box appears only for a long text', () => {
  assert.equal(lengthNote(4_000, true), null);
  assert.match(lengthNote(4_001, true)!, /début et la fin/);
  assert.match(lengthNote(MOST_LETTERS, false)!, /only its start/);
});
