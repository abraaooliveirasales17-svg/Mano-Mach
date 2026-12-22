export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export function generateSecurePassword(options: PasswordOptions): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const syms = '!@#$%&*_-+=?';

  let charset = '';
  if (options.uppercase) charset += upper;
  if (options.lowercase) charset += lower;
  if (options.numbers) charset += nums;
  if (options.symbols) charset += syms;
  if (!charset) charset = lower + nums;

  const length = Math.max(8, Math.min(64, Math.floor(options.length)));
  const randomValues = new Uint32Array(length);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(randomValues);
  } else {
    for (let i = 0; i < length; i++) {
      randomValues[i] = Math.floor(Math.random() * 0xffffffff);
    }
  }

  let out = '';
  for (let i = 0; i < length; i++) {
    out += charset[randomValues[i] % charset.length];
  }
  return out;
}

export interface TextAnalysis {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  lines: number;
  sentences: number;
  readingSeconds: number;
  topKeywords: Array<{ word: string; count: number }>;
}

export function analyzeLocalText(text: string): TextAnalysis {
  const trimmed = text.trim();
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s+/g, '').length;
  const wordsArr = trimmed ? trimmed.split(/\s+/) : [];
  const words = wordsArr.length;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
  const readingSeconds = Math.ceil((words / 200) * 60);

  const ignore = new Set(['de', 'da', 'do', 'que', 'para', 'com', 'uma', 'por', 'mais', 'como', 'the', 'and', 'for']);
  const freq = new Map<string, number>();
  for (const w of wordsArr) {
    const clean = w.toLowerCase().replace(/[^a-zà-ÿ0-9]/gi, '');
    if (clean.length >= 4 && !ignore.has(clean)) {
      freq.set(clean, (freq.get(clean) ?? 0) + 1);
    }
  }

  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  return {
    characters,
    charactersNoSpaces,
    words,
    lines,
    sentences,
    readingSeconds,
    topKeywords,
  };
}

export function formatLocalJson(raw: string): { ok: true; output: string } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    return { ok: true, output: JSON.stringify(parsed, null, 2) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'JSON inválido.' };
  }
}

export function cleanLocalText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
    .trim();
}
