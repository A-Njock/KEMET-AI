// What our pages may load is written once, in vercel.json. Run: npm test
// Author: A.Njock
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fingerprints, pageRules } from './page-rules.mjs';

const rules: Record<string, string[]> = pageRules();
const scripts = rules['script-src'];
const marks = scripts.filter((allowed) => allowed.startsWith("'sha256-"));

test('the scripts written in index.html are the ones the rules allow, and no other', () => {
  assert.deepEqual(fingerprints(readFileSync('index.html', 'utf8')), marks);
});

test('the built pages carry the same scripts', { skip: !existsSync('dist/index.html') || statSync('dist/index.html').mtimeMs < statSync('index.html').mtimeMs }, () => {
  const pages = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
  assert.ok(pages.length >= 6);
  for (const page of pages) assert.deepEqual(fingerprints(readFileSync(`dist/${page}`, 'utf8')), marks, page);
});

test('the fingerprint is the one the browser computes, whatever the line ends', () => {
  // the example of the standard: https://www.w3.org/TR/CSP3/
  assert.deepEqual(fingerprints("<script>alert('Hello, world.');</script>"), ["'sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng='"]);
  assert.deepEqual(fingerprints('<script>a\r\nb</script>'), fingerprints('<script>a\nb</script>'));
});

test('no script from elsewhere, and the addresses the pages need', () => {
  assert.deepEqual(scripts.filter((allowed) => !marks.includes(allowed)), ["'self'"]);
  for (const [rule, allowed] of Object.entries({ 'object-src': "'none'", 'base-uri': "'self'", 'form-action': "'self'", 'frame-ancestors': "'self'" })) {
    assert.deepEqual(rules[rule], [allowed], rule);
  }
  for (const [, address] of readFileSync('index.html', 'utf8').matchAll(/<link href="(https:\/\/[^/"]+)[^"]*" rel="stylesheet"/g)) assert.ok(rules['style-src'].includes(address), address);
  assert.ok(rules['font-src'].includes('https://fonts.gstatic.com'));
});
