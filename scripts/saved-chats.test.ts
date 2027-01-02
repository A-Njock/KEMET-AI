// The conversations kept on a device: two tabs, damaged pieces, full storage. Run: npm test
// Author: A.Njock
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { savedChats, type Chat } from '../src/lib/savedChats.ts';

const KEY = 'anndal.conversations';
const device = new Map<string, string>();
let room = Infinity;
(globalThis as any).localStorage = {
  getItem: (key: string) => device.get(key) ?? null,
  setItem: (key: string, value: string) => { if (value.length > room) throw new Error('full'); device.set(key, value); },
};
// Every tab hears the others: tell() stands for the browser
const heard: Array<(e: any) => void> = [];
(globalThis as any).window = {
  addEventListener: (name: string, f: (e: any) => void) => { if (name === 'storage') heard.push(f); },
  removeEventListener: () => {},
};
const tell = () => heard.forEach((f) => f({ key: KEY }));
const chat = (id: string, more: object = {}): Chat => ({ id, title: id, updated: 1, messages: [{ role: 'user', content: id }], ...more });
const names = (chats: Chat[]) => chats.map((c) => c.id);

beforeEach(() => { device.clear(); heard.length = 0; room = Infinity; });

test('what one tab erases does not come back from another', () => {
  const a = savedChats();
  a.change(() => [chat('divorce'), chat('loyer')]);
  const b = savedChats();
  a.change(() => []);
  b.change((all) => [chat('travail'), ...all]);          // even when the other tab has heard nothing
  assert.deepEqual(names(JSON.parse(device.get(KEY)!)), ['travail']);
  a.change((all) => [chat('bail'), ...all]);
  a.change((all) => all.filter((c) => c.id !== 'travail'));
  b.change((all) => all);
  assert.deepEqual(names(JSON.parse(device.get(KEY)!)), ['bail']);
});

test('the list on screen follows the other tabs', () => {
  const a = savedChats();
  const b = savedChats();
  let told = 0;
  b.follow(() => { told++; });
  a.change(() => [chat('loyer')]);
  tell();
  assert.deepEqual([names(b.all()), told], [['loyer'], 1]);
});

test('only what can be shown is taken from the device', () => {
  const bad = [null, 3, 'text', {}, chat('a', { title: {} }), chat('b', { messages: 'x' }), chat('c', { messages: [] }), chat('d', { messages: [{ role: 'user', content: 4 }] }),
    chat('e', { messages: [{ role: 'system', content: 'x' }] }), chat('f', { updated: 'yesterday' }), chat('g', { messages: [null] })];
  device.set(KEY, JSON.stringify([...bad, chat('good', { messages: [{ role: 'assistant', content: 'oui', sources: [null, { article: 'Art. 1' }, { article: 'Art. 2', law: 'Code' }], clarify: { options: [{}] } }] })]));
  const [good, ...others] = savedChats().all();
  assert.deepEqual([good.id, others.length, good.messages[0].sources!.length, good.messages[0].clarify], ['good', 0, 1, undefined]);
  for (const broken of ['{', '{}', '3', 'null', '"x"']) {
    device.set(KEY, broken);
    assert.deepEqual(savedChats().all(), [], broken);
  }
});

test('without room on the device the conversations last as long as the page', () => {
  room = 10;
  const a = savedChats();
  a.change((all) => [chat('un'), ...all]);
  a.change((all) => [chat('deux'), ...all]);
  assert.deepEqual(names(a.all()), ['deux', 'un']);
});

test('the chat page writes its conversations through this list only', () => {
  const page = readFileSync('src/pages/Chatbot.tsx', 'utf8');
  for (const [, key] of page.matchAll(/localStorage\.setItem\(([^,]+),/g)) assert.equal(key, "'anndal.brief'");
  assert.match(page, /unkept \? others :/);
});

test('an address nobody knows leads to the home page, and a sponsor link is a web address', () => {
  assert.match(readFileSync('src/App.tsx', 'utf8'), /<Route path="\*" element=\{<Navigate to="\/" replace \/>\} \/>\s*<\/Routes>/);
  assert.match(readFileSync('src/components/sponsor-band/SponsorBand.tsx', 'utf8'), /\{\/\^https\?:\\\/\\\/\/i\.test\(s\.website\) &&/);
});
