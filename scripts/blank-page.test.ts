import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { orNothing } from '../src/lib/orNothing.ts';

// The page must never stay blank because a file of an earlier version is gone.

test('a missing file is answered as missing, and every page still opens', () => {
  const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const rule = new RegExp(`^${rewrites[0].source}$`);
  for (const path of ['/', '/chatbot', '/training', '/solutions', '/a/b', '/assets-page']) assert.ok(rule.test(path), path);
  assert.ok(!rule.test('/assets/index-old.js'));
});

/** Runs the script of index.html in a make-believe browser tab; store lives on from one load to the next */
function visit(store: Map<string, string> | null, { drawn = false } = {}) {
  const script = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)![1];
  const heard: { name: string; f: (e?: unknown) => void; capture: boolean }[] = [];
  const timers: { f: () => void; wait: number }[] = [];
  const button: { onclick?: () => void } = {};
  const page = {
    html: '', reloads: 0, stops: 0, drawn, button,
    waits: () => timers.map((t) => t.wait),
    later: () => timers.splice(0).forEach((t) => t.f()),
    // a file's error does not climb from its tag: only a capturing listener hears it
    tell: (name: string, e?: unknown) => heard.filter((h) => h.name === name && (h.capture || name !== 'error')).forEach((h) => h.f(e)),
    lost: (url: string) => page.tell('error', { target: url.endsWith('.css') ? { tagName: 'LINK', href: url } : { tagName: 'SCRIPT', src: url } }),
  };
  const root = { get firstChild() { return page.drawn || page.html ? {} : null; }, set innerHTML(html: string) { page.html = html; }, querySelector: () => button };
  vm.runInNewContext(script, {
    addEventListener: (name: string, f: () => void, capture = false) => { heard.push({ name, f, capture }); },
    document: { getElementById: () => root, readyState: 'interactive' },
    window: { stop: () => { page.stops++; } },
    location: { origin: 'https://site', reload: () => { page.reloads++; } },
    setTimeout: (f: () => void, wait: number) => { timers.push({ f, wait }); },
    get sessionStorage() {
      if (!store) throw new Error('blocked');
      return { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
    },
  });
  return page;
}
const FILE = 'https://site/assets/index-old.js', STYLE = 'https://site/assets/index-old.css';
const spent = () => new Map([['ganp-reload', '3']]);

test('the page is loaded again three times at most, then says so, and its button starts afresh', () => {
  const store = new Map<string, string>();
  for (const wait of [1000, 3000, 8000]) {
    const v = visit(store);
    v.lost(FILE); v.tell('load');
    assert.deepEqual([v.waits(), v.reloads], [[wait], 0]);
    v.later();
    assert.equal(v.reloads, 1);
  }
  const last = visit(store);
  last.lost(FILE); last.later();
  assert.equal(last.reloads, 0);
  assert.match(last.html, /Recharger/);
  last.button.onclick!();
  assert.deepEqual([last.reloads, store.size], [1, 0]);
});

test('a page that loads well starts the count again', () => {
  const store = new Map<string, string>();
  visit(store).lost(FILE);
  visit(store).tell('load');
  assert.equal(store.size, 0);
});

test('two missing files make one reload', () => {
  const v = visit(new Map());
  v.lost(STYLE); v.lost(FILE); v.later();
  assert.equal(v.reloads, 1);
});

test('without its style file, a page nobody has touched is loaded again', () => {
  const v = visit(new Map());
  v.lost(STYLE); v.drawn = true; v.later();
  assert.equal(v.reloads, 1);
});

test('a page the visitor has started to use is never reloaded', () => {
  for (const act of ['input', 'keydown', 'click']) {
    const v = visit(new Map());
    v.lost(STYLE); v.drawn = true; v.tell(act); v.later();
    assert.equal(v.reloads, 0, act);
  }
  const chat = visit(new Map(), { drawn: true });
  chat.lost(FILE); chat.later();
  assert.equal(chat.reloads, 0);
});

test('a page used while the new one is on its way is kept', () => {
  const v = visit(new Map());
  v.lost(STYLE); v.drawn = true; v.later();
  assert.deepEqual([v.reloads, v.stops], [1, 0]);
  v.tell('keydown'); v.tell('input');
  assert.equal(v.stops, 1);
  const calm = visit(new Map(), { drawn: true });
  calm.tell('input');
  assert.equal(calm.stops, 0);
});

test('a tap on the page while it is still empty does not count as use', () => {
  const v = visit(new Map());
  v.lost(STYLE); v.tell('click'); v.drawn = true; v.later();
  assert.equal(v.reloads, 1);
});

test("a file that is not the site's own changes nothing", () => {
  for (const url of ['https://fonts.example/font.css', 'chrome-extension://abc/assets/inject.js']) {
    const v = visit(new Map());
    v.lost(url); v.later();
    assert.deepEqual([v.reloads, v.html], [0, ''], url);
  }
});

test('without storage the page explains instead of reloading for ever', () => {
  const v = visit(null);
  v.lost(FILE); v.later();
  assert.equal(v.reloads, 0);
  assert.match(v.html, /could not load/);
});

test('the message waits while the page can still arrive without its style file', () => {
  const arrives = visit(spent());
  arrives.lost(STYLE);
  assert.equal(arrives.html, '');
  arrives.drawn = true; arrives.tell('load'); arrives.later();
  assert.equal(arrives.html, '');
  const never = visit(spent());
  never.lost(STYLE); never.lost(FILE); never.tell('load'); never.later();
  assert.match(never.html, /could not load/);
});

test('a part that cannot be fetched is left empty', async () => {
  const part = await orNothing(() => Promise.reject(new Error('gone')));
  assert.equal((part.default as () => null)(), null);
  const Band = () => null;
  assert.equal((await orNothing(async () => ({ default: Band }))).default, Band);
});

test('every part loaded later goes through optional()', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/Optional\.tsx$/.test(f));
  for (const file of files) assert.doesNotMatch(readFileSync(`src/${file}`, 'utf8'), /\blazy\(/, file);
});
