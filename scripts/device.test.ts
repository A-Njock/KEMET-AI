// A browser that refuses storage must not leave the page blank. Author: A.Njock
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { remember, remembered } from '../src/lib/device.ts';

test('a refused storage is silent', () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  assert.equal(remembered('anndal.brief'), null);
  assert.doesNotThrow(() => remember('anndal.brief', '1'));
});

test('every other use of the storage is protected too', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
  const loose = files.filter((f) => {
    const code = readFileSync(`src/${f}`, 'utf8');
    return /localStorage/.test(code) && !/\btry\b/.test(code);
  });
  assert.deepEqual(loose, []);
});
