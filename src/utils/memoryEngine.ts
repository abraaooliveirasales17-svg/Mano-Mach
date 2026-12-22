import type { MemoryItem } from '../types/nanoMech';

const STOP_WORDS_PT = new Set([
  'a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'um', 'uma', 'uns', 'umas', 'para', 'por', 'com', 'sem', 'sobre', 'que', 'se',
  'me', 'te', 'eu', 'voce', 'ele', 'ela', 'nos', 'eles', 'meu', 'minha', 'seu',
  'sua', 'isso', 'isto', 'aquilo', 'como', 'qual', 'quais', 'quando', 'onde',
  'porque', 'mais', 'menos', 'muito', 'ja', 'foi', 'ser', 'estar', 'tem', 'ter',
  'nao', 'sim', 'ou', 'mas', 'tambem', 'entre', 'ate', 'so', 'pode', 'fazer',
]);

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeQuery(input: string): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .filter((token) => token.length >= 2 && !STOP_WORDS_PT.has(token));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Ranks memories from an unbounded local/cloud bank using lexical overlap,
 * tag matching, importance weighting, and optional vector cosine similarity.
 */
export function retrieveRelevantMemories(
  query: string,
  memories: MemoryItem[],
  limit = 6,
  queryEmbedding?: number[]
): MemoryItem[] {
  if (memories.length === 0 || limit <= 0) return [];
  const tokens = tokenizeQuery(query);

  const scored = memories.map((memory) => {
    const contentNorm = normalizeText(memory.content);
    const contentTokens = new Set(tokenizeQuery(memory.content));
    const tagTokens = new Set(memory.tags.flatMap((t) => tokenizeQuery(t)));

    let lexicalScore = 0;
    for (const token of tokens) {
      if (tagTokens.has(token)) {
        lexicalScore += 3.0;
      } else if (contentTokens.has(token)) {
        lexicalScore += 2.0;
      } else if (contentNorm.includes(token)) {
        lexicalScore += 1.0;
      }
    }

    const vectorScore =
      queryEmbedding && memory.embedding && memory.embedding.length === queryEmbedding.length
        ? Math.max(0, cosineSimilarity(queryEmbedding, memory.embedding)) * 8.0
        : 0;

    const importanceBoost = Math.max(1, Math.min(5, memory.importance)) * 0.45;
    const total = lexicalScore + vectorScore + (tokens.length === 0 ? importanceBoost : importanceBoost * 0.5);

    return { memory, lexicalScore, vectorScore, total };
  });

  const relevant = tokens.length > 0
    ? scored.filter((entry) => entry.lexicalScore > 0 || entry.vectorScore > 1.8)
    : scored;

  const pool = relevant.length > 0 ? relevant : scored;
  pool.sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return b.memory.updatedAt - a.memory.updatedAt;
  });

  return pool.slice(0, limit).map((entry) => entry.memory);
}

export function isDuplicateMemory(candidate: string, existing: MemoryItem[]): boolean {
  const normCandidate = normalizeText(candidate);
  if (normCandidate.length < 4) return true;
  return existing.some((item) => {
    const normExisting = normalizeText(item.content);
    if (normExisting === normCandidate) return true;
    const candTokens = tokenizeQuery(candidate);
    const existTokens = new Set(tokenizeQuery(item.content));
    if (candTokens.length === 0 || existTokens.size === 0) return false;
    let overlap = 0;
    for (const t of candTokens) {
      if (existTokens.has(t)) overlap++;
    }
    return overlap / Math.max(candTokens.length, existTokens.size) >= 0.85;
  });
}

export function buildOfflineAnswer(query: string, matchedMemories: MemoryItem[], chatCount: number): string {
  const parts: string[] = [
    '**Modo Offline Local Ativo** — Estou operando sem conexão com a internet no momento.',
  ];

  if (matchedMemories.length > 0) {
    parts.push('\nEncontrei informações relevantes na sua **Memória Infinita local**:');
    for (const mem of matchedMemories) {
      parts.push(`- **${mem.category}**: ${mem.content}`);
    }
  } else {
    parts.push('\nNão encontrei nenhuma anotação exata na memória local para essa busca.');
  }

  parts.push(
    `\nSeu histórico offline mantém **${chatCount}** conversa(s) acessível(is) neste dispositivo. Esta pergunta foi salva localmente e poderá ser reenviada à nuvem de IA assim que a conexão voltar.`
  );
  return parts.join('\n');
}
