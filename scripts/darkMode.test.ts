// Anndal in dark mode: a colour written straight into a component stays light on the dark page, and a colour missing
// from one of the two sets leaves a text or a box without any. Author: A.Njock
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const css = read('src/pages/Chatbot.css');
const colours = (from: string) => {
  const start = css.indexOf(from);
  const rules = css.slice(start, css.indexOf('}', start));
  return new Map([...rules.matchAll(/--c-([a-z]+): (\d+ \d+ \d+);/g)].map(([, name, value]) => [name, value]));
};
const light = colours('\n.anndal {');
const dark = colours("html[data-anndal='dark'] .anndal {");

const PARTS = ['pages/Chatbot', ...['Answer', 'AnsweredCount', 'ArticleSheet', 'Balafon', 'ChatSidebar', 'LawText', 'ListenButton',
  'LocalLanguageButton', 'SourceList', 'sponsor-band/SponsorBand'].map((name) => `components/${name}`)];

test('every colour of Anndal has a light and a dark value', () => {
  assert.ok(light.size > 20);
  assert.deepEqual([...dark.keys()].sort(), [...light.keys()].sort());
});

test('the chat takes its colours from the two sets, never from a fixed value', () => {
  for (const part of PARTS) {
    const fixed = read(`src/${part}.tsx`).match(/-\[#[0-9a-f]{3,8}\]|\bbg-white\b|(?:fill|stroke)="#/gi);
    assert.equal(fixed, null, `${part}: ${fixed}`);
  }
});

test('the colours used by name exist', () => {
  const named = read('tailwind.config.js').match(/anndal = [\s\S]*?\[([^\]]+)\]/)![1].match(/[a-z]+/g)!;
  for (const name of named) assert.ok(light.has(name), name);
  for (const part of PARTS) {
    for (const [, name] of read(`src/${part}.tsx`).matchAll(/-ann-([a-z]+)/g)) assert.ok(named.includes(name), `${part}: ${name}`);
  }
  for (const [, name] of css.matchAll(/var\(--c-([a-z]+)\)/g)) assert.ok(light.has(name), name);
});

test('the texts stay readable on the dark surfaces', () => {
  const light = (colour: string) => {
    const [r, g, b] = colour.split(' ').map((part) => Number(part) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const text of ['ink', 'brown', 'deep', 'wood', 'soft', 'note', 'hint', 'warn']) {
    for (const surface of ['page', 'sheet', 'card']) {
      const contrast = (light(dark.get(text)!) + 0.05) / (light(dark.get(surface)!) + 0.05);
      assert.ok(contrast >= 4.5, `${text} on ${surface}: ${contrast.toFixed(2)}`);
    }
  }
});

test('the dark is set before the first image, on the Anndal page only', () => {
  const page = read('index.html');
  assert.match(page, /\^\\\/chatbot\\\/\?\$.*anndal\.theme.*dataset\.anndal = 'dark'/);
  assert.match(read('src/lib/theme.ts'), /return \(\) => \{ delete page\.dataset\.anndal; \}/);
  assert.match(read('src/index.css'), new RegExp(`html\\[data-anndal='dark'\\] body \\{ background-color: #${dark.get('page')!.split(' ').map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`));
});
