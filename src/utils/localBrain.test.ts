import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSafeMath,
  extractiveSummarize,
  extractMemoriesLocally,
  runLocalNanoMech,
  tryConvertUnit,
  tryParseCalculation,
} from './localBrain';
import type { DeviceInfo, MemoryItem } from '../types/nanoMech';

const mockDevice: DeviceInfo = {
  isMobile: true,
  osLabel: 'Android 11',
  browserLabel: 'Chrome',
  batteryLevel: 65,
  isCharging: false,
  effectiveEco: false,
  memoryGb: 3,
  cores: 8,
};

const sampleMemories: MemoryItem[] = [
  {
    id: 'm1',
    ownerId: 'local',
    content: 'Preferência: respostas curtas em português',
    category: 'preferencia',
    tags: ['respostas', 'portugues'],
    importance: 5,
    sourceChatId: '',
    createdAt: 1000,
    updatedAt: 2000,
  },
];

test('evaluateSafeMath handles operator precedence and rejects unsafe chars', () => {
  assert.equal(evaluateSafeMath('2 + 3 * 4'), 14);
  assert.equal(evaluateSafeMath('(2 + 3) * 4'), 20);
  assert.equal(evaluateSafeMath('2^5'), 32);
  assert.equal(evaluateSafeMath('10 / 0'), null);
  assert.equal(evaluateSafeMath('alert(1)'), null);
});

test('tryParseCalculation handles percentages, square roots, and natural Portuguese lead-in', () => {
  assert.equal(tryParseCalculation('15% de 200')?.value, '30');
  assert.equal(tryParseCalculation('raiz de 144')?.value, '12');
  assert.equal(tryParseCalculation('quanto é 50 * 2?')?.value, '100');
});

test('tryConvertUnit converts km/mi, C/F, and GB/MB accurately', () => {
  assert.match(tryConvertUnit('10 km em mi') ?? '', /6,2137/);
  assert.match(tryConvertUnit('0 c em f') ?? '', /32 F/);
  assert.match(tryConvertUnit('2 gb em mb') ?? '', /2\.048 MB/);
});

test('extractMemoriesLocally captures explicit remember directives and personal facts', () => {
  const explicit = extractMemoriesLocally('lembre que eu uso Android 9 e gosto de modo escuro');
  assert.equal(explicit.length, 1);
  assert.match(explicit[0].content, /Android 9/);

  const implicit = extractMemoriesLocally('meu nome é Lucas e prefiro foco em bateria');
  assert.ok(implicit.some((m) => m.category === 'contato' && m.content.includes('Lucas')));
  assert.ok(implicit.some((m) => m.category === 'preferencia'));
});

test('extractiveSummarize condenses long paragraphs to top sentences', () => {
  const text =
    'A bateria do celular dura mais com modo escuro. O consumo de energia reduz bastante em telas OLED. Animações pesadas gastam bateria rapidamente no Android. Hoje o céu está azul em algumas cidades. Desativar processos em segundo plano melhora a bateria.';
  const out = extractiveSummarize(text, 2);
  assert.ok(out.length < text.length);
  assert.match(out, /bateria/i);
});

test('runLocalNanoMech handles deep local research without any API or model', () => {
  const res = runLocalNanoMech({
    query: 'Compare PWA e aplicativo nativo para economia de bateria no Android',
    mode: 'research',
    isAnonymous: false,
    autoMemory: true,
    memories: sampleMemories,
    chats: [],
    messagesByChat: {},
    deviceInfo: mockDevice,
  });
  assert.match(res.content, /Pesquisa Profunda Local/);
  assert.match(res.content, /Base de Conhecimento Local/);
  assert.ok(res.sources.length > 0);
});

test('runLocalNanoMech respects anonymous mode and does not leak or extract memories', () => {
  const res = runLocalNanoMech({
    query: 'lembre que meu segredo é 1234',
    mode: 'chat',
    isAnonymous: true,
    autoMemory: true,
    memories: sampleMemories,
    chats: [],
    messagesByChat: {},
    deviceInfo: mockDevice,
  });
  assert.equal(res.extractedMemories.length, 0);
  assert.equal(res.memoryRefs.length, 0);
  assert.match(res.content, /Modo anônimo/);
});

test('runLocalNanoMech answers math, passwords, and device info locally', () => {
  const calc = runLocalNanoMech({
    query: '12 * 8',
    mode: 'chat',
    isAnonymous: false,
    autoMemory: true,
    memories: [],
    chats: [],
    messagesByChat: {},
    deviceInfo: mockDevice,
  });
  assert.match(calc.content, /96/);

  const pw = runLocalNanoMech({
    query: 'gere uma senha forte de 18',
    mode: 'chat',
    isAnonymous: true,
    autoMemory: false,
    memories: [],
    chats: [],
    messagesByChat: {},
    deviceInfo: mockDevice,
  });
  assert.match(pw.content, /18 caracteres/);

  const info = runLocalNanoMech({
    query: 'bateria do meu celular',
    mode: 'chat',
    isAnonymous: false,
    autoMemory: false,
    memories: [],
    chats: [],
    messagesByChat: {},
    deviceInfo: mockDevice,
  });
  assert.match(info.content, /Android 11/);
  assert.match(info.content, /65%/);
});
