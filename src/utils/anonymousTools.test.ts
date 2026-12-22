import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeLocalText,
  cleanLocalText,
  formatLocalJson,
  generateSecurePassword,
} from './anonymousTools';
import {
  clampImportance,
  isValidEntityId,
  sanitizeTags,
  sanitizeTitle,
} from './validators';

test('generateSecurePassword respects length and character sets', () => {
  const pw = generateSecurePassword({
    length: 24,
    uppercase: true,
    lowercase: false,
    numbers: false,
    symbols: false,
  });
  assert.equal(pw.length, 24);
  assert.match(pw, /^[A-Z]+$/);
});

test('analyzeLocalText counts words, lines, and extracts keywords', () => {
  const res = analyzeLocalText('Nano Mech roda leve.\nNano Mech economiza bateria.');
  assert.equal(res.words, 8);
  assert.equal(res.lines, 2);
  assert.equal(res.sentences, 2);
  assert.equal(res.topKeywords[0].word, 'nano');
  assert.equal(res.topKeywords[0].count, 2);
});

test('formatLocalJson validates and formats valid JSON and reports invalid JSON', () => {
  const ok = formatLocalJson('{"a":1,"b":true}');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.match(ok.output, /\n  "a": 1/);

  const bad = formatLocalJson('{invalid}');
  assert.equal(bad.ok, false);
});

test('cleanLocalText collapses redundant spaces and blank lines', () => {
  assert.equal(cleanLocalText('  oi   mundo  \n\n\n  teste  '), 'oi mundo\n\nteste');
});

test('validators enforce blueprint limits and patterns', () => {
  assert.equal(isValidEntityId('chat_123-abc'), true);
  assert.equal(isValidEntityId('../bad'), false);
  assert.equal(isValidEntityId('a'.repeat(130)), false);
  assert.equal(sanitizeTitle(''), 'Nova conversa');
  assert.equal(sanitizeTags(['A', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k']).length, 10);
  assert.equal(clampImportance(9), 5);
  assert.equal(clampImportance(0), 1);
});
