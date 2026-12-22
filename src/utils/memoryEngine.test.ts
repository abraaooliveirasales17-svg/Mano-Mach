import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOfflineAnswer,
  cosineSimilarity,
  isDuplicateMemory,
  normalizeText,
  retrieveRelevantMemories,
  tokenizeQuery,
} from './memoryEngine';
import type { MemoryItem } from '../types/nanoMech';

const sampleMemories: MemoryItem[] = [
  {
    id: 'm1',
    ownerId: 'local',
    content: 'Meu celular principal é um Galaxy com Android 14 e foco em economia de bateria.',
    category: 'preferencia',
    tags: ['android', 'bateria'],
    importance: 5,
    sourceChatId: '',
    createdAt: 1000,
    updatedAt: 2000,
  },
  {
    id: 'm2',
    ownerId: 'local',
    content: 'Estou desenvolvendo o aplicativo Nano Mech em português.',
    category: 'projeto',
    tags: ['nano-mech', 'app'],
    importance: 4,
    sourceChatId: '',
    createdAt: 1000,
    updatedAt: 3000,
  },
  {
    id: 'm3',
    ownerId: 'local',
    content: 'Receita favorita de café coado: 15g de café para 250ml de água.',
    category: 'fato',
    tags: ['cafe'],
    importance: 2,
    sourceChatId: '',
    createdAt: 1000,
    updatedAt: 1500,
  },
];

test('normalizeText strips accents and punctuation', () => {
  assert.equal(normalizeText('Memória Infinita, Café!'), 'memoria infinita cafe');
});

test('tokenizeQuery removes Portuguese stopwords', () => {
  const tokens = tokenizeQuery('Qual é o meu projeto de bateria no Android?');
  assert.deepEqual(tokens, ['projeto', 'bateria', 'android']);
});

test('retrieveRelevantMemories prioritizes tag and lexical matches', () => {
  const results = retrieveRelevantMemories('economia de bateria android', sampleMemories, 2);
  assert.equal(results[0].id, 'm1');
  assert.equal(results.length, 1);
});

test('retrieveRelevantMemories ranks by cosine similarity when embeddings exist', () => {
  const withEmb: MemoryItem[] = sampleMemories.map((m, idx) => ({
    ...m,
    embedding: idx === 2 ? [1, 0] : [0, 1],
  }));
  const results = retrieveRelevantMemories('bebida quente', withEmb, 1, [0.99, 0.01]);
  assert.equal(results[0].id, 'm3');
});

test('cosineSimilarity returns 1 for identical vectors and 0 for orthogonal', () => {
  assert.ok(Math.abs(cosineSimilarity([1, 2, 3], [1, 2, 3]) - 1) < 1e-6);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
});

test('isDuplicateMemory detects near-identical facts', () => {
  assert.equal(
    isDuplicateMemory('Meu celular principal e um Galaxy com Android 14 e foco em economia de bateria', sampleMemories),
    true
  );
  assert.equal(
    isDuplicateMemory('Prefiro temas escuros para programar à noite.', sampleMemories),
    false
  );
});

test('buildOfflineAnswer includes matched memories and offline notice', () => {
  const reply = buildOfflineAnswer('bateria', [sampleMemories[0]], 4);
  assert.match(reply, /Modo Offline Local Ativo/);
  assert.match(reply, /Android 14/);
  assert.match(reply, /4/);
});
