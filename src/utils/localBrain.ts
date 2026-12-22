import type {
  ChatMessage,
  ChatMode,
  ChatThread,
  DeviceInfo,
  MemoryCategory,
  MemoryItem,
  SourceCitation,
} from '../types/nanoMech';
import {
  analyzeLocalText,
  cleanLocalText,
  formatLocalJson,
  generateSecurePassword,
} from './anonymousTools';
import { LOCAL_KNOWLEDGE_BASE } from './localKnowledge';
import {
  normalizeText,
  retrieveRelevantMemories,
  tokenizeQuery,
} from './memoryEngine';

export interface LocalMemoryDraft {
  content: string;
  category: MemoryCategory;
  tags: string[];
  importance: number;
}

export interface LocalBrainInput {
  query: string;
  mode: ChatMode;
  isAnonymous: boolean;
  autoMemory: boolean;
  memories: MemoryItem[];
  chats: ChatThread[];
  messagesByChat: Record<string, ChatMessage[]>;
  deviceInfo: DeviceInfo;
  now?: Date;
}

export interface LocalBrainOutput {
  content: string;
  sources: SourceCitation[];
  memoryRefs: string[];
  extractedMemories: LocalMemoryDraft[];
  stageLog: string[];
}

/**
 * Safe recursive-descent arithmetic evaluator (zero eval/Function).
 * Supports +, -, *, /, ^, parentheses, decimal numbers (comma or dot).
 */
export function evaluateSafeMath(exprRaw: string): number | null {
  const cleaned = exprRaw
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');

  if (!cleaned || !/^[0-9+\-*/().^]+$/.test(cleaned)) {
    return null;
  }

  let pos = 0;

  const peek = () => cleaned[pos];
  const consume = () => cleaned[pos++];

  const parseNumber = (): number | null => {
    const start = pos;
    let seenDot = false;
    while (pos < cleaned.length) {
      const ch = cleaned[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) return null;
    const val = Number(cleaned.slice(start, pos));
    return Number.isFinite(val) ? val : null;
  };

  const parseFactor = (): number | null => {
    if (peek() === '+') {
      consume();
      return parseFactor();
    }
    if (peek() === '-') {
      consume();
      const v = parseFactor();
      return v === null ? null : -v;
    }
    if (peek() === '(') {
      consume();
      const inside = parseAddSub();
      if (inside === null || peek() !== ')') return null;
      consume();
      return inside;
    }
    return parseNumber();
  };

  const parsePower = (): number | null => {
    const base = parseFactor();
    if (base === null) return null;
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      const val = Math.pow(base, exp);
      return Number.isFinite(val) ? val : null;
    }
    return base;
  };

  const parseMulDiv = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
      if (!Number.isFinite(left)) return null;
    }
    return left;
  };

  const parseAddSub = (): number | null => {
    let left = parseMulDiv();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseMulDiv();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
      if (!Number.isFinite(left)) return null;
    }
    return left;
  };

  const result = parseAddSub();
  if (result === null || pos !== cleaned.length) return null;
  return result;
}

export function tryParseCalculation(query: string): { label: string; value: string } | null {
  // Percentage pattern: "15% de 240"
  const pctMatch = query.match(/(-?\d+(?:[.,]\d+)?)\s*%\s*(?:de|of)\s*(-?\d+(?:[.,]\d+)?)/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1].replace(',', '.'));
    const base = Number(pctMatch[2].replace(',', '.'));
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const val = (pct / 100) * base;
      return {
        label: `${pct}% de ${base}`,
        value: formatNumberPt(val),
      };
    }
  }

  // Square root pattern: "raiz de 144"
  const sqrtMatch = query.match(/raiz(?:\s+quadrada)?\s+(?:de\s+)?(\d+(?:[.,]\d+)?)/i);
  if (sqrtMatch) {
    const num = Number(sqrtMatch[1].replace(',', '.'));
    if (Number.isFinite(num) && num >= 0) {
      return {
        label: `√${num}`,
        value: formatNumberPt(Math.sqrt(num)),
      };
    }
  }

  // Strip natural Portuguese lead-in for math expressions
  const stripped = query
    .replace(/^\s*(?:quanto\s+(?:e|é|da|dá|fica)|calcule|calcular|resolva)\s+/i, '')
    .replace(/[?=]+$/g, '')
    .trim();

  if (!/\d/.test(stripped) || !/[+\-*/^×÷]/.test(stripped)) {
    return null;
  }

  const val = evaluateSafeMath(stripped);
  if (val === null) return null;
  return { label: stripped, value: formatNumberPt(val) };
}

function formatNumberPt(n: number): string {
  return Number.isInteger(n)
    ? n.toLocaleString('pt-BR')
    : Number(n.toFixed(4)).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
}

export function tryConvertUnit(query: string): string | null {
  const norm = normalizeText(query);
  const unitGroup =
    '(gb|mb|kb|quilometros?|km|milhas?|mi|centimetros?|cm|metros?|quilos?|kg|libras?|lb|gramas?|celsius|fahrenheit|minutos?|min|horas?|m|g|c|f|h)';
  const match = norm.match(
    new RegExp(`(-?\\d+(?:\\.\\d+)?)\\s*${unitGroup}\\s+(?:em|para|to)\\s+${unitGroup}`)
  );
  if (!match) return null;

  const val = Number(query.match(/-?\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.') ?? match[1]);
  if (!Number.isFinite(val)) return null;

  const unitKey = (u: string): string => {
    if (u.startsWith('km') || u.startsWith('quilometro')) return 'km';
    if (u === 'mi' || u.startsWith('milha')) return 'mi';
    if (u === 'm' || u.startsWith('metro')) return 'm';
    if (u === 'cm' || u.startsWith('centimetro')) return 'cm';
    if (u === 'kg' || u.startsWith('quilo')) return 'kg';
    if (u === 'lb' || u.startsWith('libra')) return 'lb';
    if (u === 'g' || u.startsWith('grama')) return 'g';
    if (u === 'c' || u.startsWith('celsius')) return 'c';
    if (u === 'f' || u.startsWith('fahrenheit')) return 'f';
    if (u === 'gb') return 'gb';
    if (u === 'mb') return 'mb';
    if (u === 'kb') return 'kb';
    if (u === 'h' || u.startsWith('hora')) return 'h';
    if (u === 'min' || u.startsWith('minuto')) return 'min';
    return u;
  };

  const from = unitKey(match[2]);
  const to = unitKey(match[3]);
  const pair = `${from}->${to}`;

  let result: number | null = null;
  if (pair === 'km->mi') result = val * 0.621371;
  else if (pair === 'mi->km') result = val * 1.60934;
  else if (pair === 'km->m') result = val * 1000;
  else if (pair === 'm->km') result = val / 1000;
  else if (pair === 'm->cm') result = val * 100;
  else if (pair === 'cm->m') result = val / 100;
  else if (pair === 'kg->lb') result = val * 2.20462;
  else if (pair === 'lb->kg') result = val / 2.20462;
  else if (pair === 'kg->g') result = val * 1000;
  else if (pair === 'g->kg') result = val / 1000;
  else if (pair === 'c->f') result = (val * 9) / 5 + 32;
  else if (pair === 'f->c') result = ((val - 32) * 5) / 9;
  else if (pair === 'gb->mb') result = val * 1024;
  else if (pair === 'mb->gb') result = val / 1024;
  else if (pair === 'mb->kb') result = val * 1024;
  else if (pair === 'kb->mb') result = val / 1024;
  else if (pair === 'h->min') result = val * 60;
  else if (pair === 'min->h') result = val / 60;

  if (result === null) return null;
  return `**Conversão local:** ${formatNumberPt(val)} ${from.toUpperCase()} = **${formatNumberPt(result)} ${to.toUpperCase()}**`;
}

/**
 * Rule-based local memory extractor (zero API, zero model).
 */
export function extractMemoriesLocally(text: string): LocalMemoryDraft[] {
  const trimmed = text.trim();
  if (trimmed.length < 6) return [];

  const drafts: LocalMemoryDraft[] = [];

  const explicitMatch = trimmed.match(
    /(?:lembre(?:-se)?\s+(?:que|de)?|guarde\s+(?:que)?|anote\s+(?:que)?|n[ãa]o\s+esque[çc]a\s+(?:que)?|salve\s+na\s+mem[óo]ria(?:\s+que)?)\s+(.+)/i
  );
  if (explicitMatch && explicitMatch[1].trim().length >= 4) {
    const content = explicitMatch[1].trim().replace(/[.]+$/, '');
    const tags = tokenizeQuery(content).slice(0, 4);
    drafts.push({
      content: content.charAt(0).toUpperCase() + content.slice(1),
      category: inferMemoryCategory(content),
      tags,
      importance: 4,
    });
    return drafts;
  }

  // Implicit durable personal facts
  const patterns: Array<{ regex: RegExp; category: MemoryCategory; importance: number; prefix: string }> = [
    { regex: /\bmeu\s+nome\s+[eé]\s+([A-Za-zÀ-ÿ\s]{2,40})/i, category: 'contato', importance: 5, prefix: 'Nome do usuário: ' },
    { regex: /\b(?:eu\s+)?moro\s+(?:em|na|no)\s+([A-Za-zÀ-ÿ\s]{2,50})/i, category: 'fato', importance: 4, prefix: 'Localidade: ' },
    { regex: /\b(?:eu\s+)?trabalho\s+(?:como|com)\s+([A-Za-zÀ-ÿ0-9\s]{2,60})/i, category: 'fato', importance: 4, prefix: 'Trabalho: ' },
    { regex: /\bmeu\s+projeto\s+(?:principal\s+|se\s+chama\s+|[eé]\s+)([A-Za-zÀ-ÿ0-9\s\-_]{2,60})/i, category: 'projeto', importance: 4, prefix: 'Projeto: ' },
    { regex: /\b(?:eu\s+)?prefiro\s+(.{4,90})/i, category: 'preferencia', importance: 4, prefix: 'Preferência: ' },
    { regex: /\bmeu\s+celular\s+(?:principal\s+)?(?:[eé]|usa)\s+(.{3,60})/i, category: 'fato', importance: 3, prefix: 'Celular: ' },
  ];

  for (const p of patterns) {
    const m = trimmed.match(p.regex);
    if (m && m[1]) {
      const value = m[1].trim().replace(/[.,;!?]+$/, '');
      if (value.length >= 2) {
        const content = `${p.prefix}${value}`;
        drafts.push({
          content,
          category: p.category,
          tags: tokenizeQuery(value).slice(0, 4),
          importance: p.importance,
        });
      }
    }
  }

  return drafts.slice(0, 3);
}

function inferMemoryCategory(content: string): MemoryCategory {
  const norm = normalizeText(content);
  if (/prefiro|gosto|odeio|melhor|sempre|nunca|formato|idioma|tema/.test(norm)) return 'preferencia';
  if (/projeto|app|aplicativo|sistema|site|codigo|lancamento/.test(norm)) return 'projeto';
  if (/contato|telefone|email|amigo|mae|pai|irma|irmao|equipe/.test(norm)) return 'contato';
  if (/android|bateria|cidade|nome|trabalho|carro|celular|computador|idade/.test(norm)) return 'fato';
  return 'conhecimento';
}

export function extractiveSummarize(rawText: string, maxSentences = 3): string {
  const text = cleanLocalText(rawText);
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  if (sentences.length <= maxSentences) {
    return text;
  }

  const freq = new Map<string, number>();
  for (const tok of tokenizeQuery(text)) {
    freq.set(tok, (freq.get(tok) ?? 0) + 1);
  }

  const scored = sentences.map((sentence, index) => {
    const toks = tokenizeQuery(sentence);
    const score = toks.reduce((sum, t) => sum + (freq.get(t) ?? 0), 0) / Math.max(1, Math.sqrt(toks.length));
    return { sentence, index, score };
  });

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index);

  return top.map((t) => t.sentence).join(' ');
}

function searchKnowledgeBase(query: string, limit = 3) {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return LOCAL_KNOWLEDGE_BASE.slice(0, Math.min(2, limit));

  const scored = LOCAL_KNOWLEDGE_BASE.map((article) => {
    const titleNorm = normalizeText(article.title);
    const summaryNorm = normalizeText(article.summary);
    const keySet = new Set(article.keywords.map((k) => normalizeText(k)));
    let score = 0;
    for (const tok of tokens) {
      if (keySet.has(tok)) score += 3;
      if (titleNorm.includes(tok)) score += 2.5;
      if (summaryNorm.includes(tok)) score += 1;
      for (const p of article.points) {
        if (normalizeText(p).includes(tok)) score += 0.5;
      }
    }
    return { article, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.article);
}

function searchChatHistory(
  query: string,
  chats: ChatThread[],
  messagesByChat: Record<string, ChatMessage[]>,
  limit = 4
): Array<{ chatTitle: string; chatId: string; snippet: string }> {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];

  const matches: Array<{ chatTitle: string; chatId: string; snippet: string; score: number }> = [];

  for (const chat of chats) {
    const msgs = messagesByChat[chat.id] || [];
    for (const msg of msgs) {
      if (msg.role !== 'user' && msg.role !== 'assistant') continue;
      const norm = normalizeText(msg.content);
      let score = 0;
      for (const tok of tokens) {
        if (norm.includes(tok)) score += 1;
      }
      if (score >= Math.min(2, tokens.length)) {
        matches.push({
          chatId: chat.id,
          chatTitle: chat.title,
          snippet: msg.content.replace(/\s+/g, ' ').trim().slice(0, 180),
          score,
        });
      }
    }
  }

  matches.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const unique: Array<{ chatTitle: string; chatId: string; snippet: string }> = [];
  for (const m of matches) {
    const key = `${m.chatId}:${m.snippet.slice(0, 40)}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push({ chatTitle: m.chatTitle, chatId: m.chatId, snippet: m.snippet });
    }
    if (unique.length >= limit) break;
  }
  return unique;
}

function buildDeepLocalResearchReport(
  query: string,
  matchedMemories: MemoryItem[],
  historyMatches: Array<{ chatTitle: string; chatId: string; snippet: string }>,
  articles: typeof LOCAL_KNOWLEDGE_BASE
): { content: string; sources: SourceCitation[] } {
  const sources: SourceCitation[] = [];
  const sections: string[] = [
    `## Pesquisa Profunda Local: ${query}`,
    '',
    '### Resumo Executivo',
    `Realizei uma varredura 100% local (sem API e sem modelo externo) em sua **Memória Infinita**, no **histórico salvo** e na **base de referência interna** para reunir tudo relacionado ao tema.`,
  ];

  if (matchedMemories.length > 0) {
    sections.push('', '### Encontrado na sua Memória Infinita');
    for (const mem of matchedMemories) {
      sections.push(`- **${mem.category}** (prioridade ${mem.importance}/5): ${mem.content}`);
      sources.push({ url: `local://memoria/${mem.id}`, title: `Memória: ${mem.content.slice(0, 48)}` });
    }
  }

  if (articles.length > 0) {
    sections.push('', '### Base de Conhecimento Local');
    for (const art of articles) {
      sections.push(`#### ${art.title}`);
      sections.push(art.summary);
      for (const p of art.points) {
        sections.push(`- ${p}`);
      }
      sections.push('');
      sources.push({ url: `local://base/${art.id}`, title: `Referência: ${art.title}` });
    }
  }

  if (historyMatches.length > 0) {
    sections.push('### Ocorrências no Histórico Offline');
    for (const h of historyMatches) {
      sections.push(`- **${h.chatTitle}**: "${h.snippet}${h.snippet.length >= 180 ? '...' : ''}"`);
      sources.push({ url: `local://chat/${h.chatId}`, title: `Conversa: ${h.chatTitle}` });
    }
  }

  if (matchedMemories.length === 0 && articles.length === 0 && historyMatches.length === 0) {
    sections.push(
      '',
      '### Resultado da Varredura',
      'Não encontrei registros correspondentes no seu cofre ou na base interna para esses termos exatos.',
      '',
      '### Próximos Passos',
      '- Use **lembre que...** para salvar fatos novos sobre este assunto na sua Memória Infinita.',
      '- Importe ou adicione anotações diretamente na aba **Memória** para enriquecer futuras pesquisas locais.'
    );
  } else {
    sections.push(
      '',
      '### Próximos Passos',
      `- Total de fontes internas cruzadas: **${sources.length}**.`,
      '- Você pode salvar qualquer conclusão acima na **Memória Infinita** clicando em **Salvar na memória**.'
    );
  }

  return { content: sections.join('\n'), sources };
}

function buildPlanTemplate(topic: string): string {
  const cleanTopic = topic
    .replace(/^(?:me\s+ajude\s+a\s+|crie\s+um\s+|fa[çc]a\s+um\s+)?(?:planejar|plano(?:\s+para|\s+de)?|checklist(?:\s+de|\s+para)?)\s*/i, '')
    .trim();
  const title = cleanTopic || 'seu objetivo';
  return [
    `## Plano em etapas para: ${title}`,
    '',
    '1. **Definir escopo mínimo** — escolha o resultado essencial que precisa funcionar primeiro.',
    '2. **Listar recursos e restrições** — anote prazos, orçamento e compatibilidade (ex.: celular antigo ou desktop).',
    '3. **Executar o bloco inicial (Semana 1)** — entregue a versão mais simples e teste no uso real.',
    '4. **Medir e ajustar (Semana 2)** — corrija atritos, reduza consumo e remova o que não gera valor.',
    '5. **Consolidar e guardar histórico** — salve aprendizados na aba **Memória** para reutilizar depois.',
    '',
    'Se quiser guardar sua meta agora, digite: `lembre que minha meta é ...`',
  ].join('\n');
}

export function runLocalNanoMech(input: LocalBrainInput): LocalBrainOutput {
  const query = input.query.trim();
  const norm = normalizeText(query);
  const now = input.now ?? new Date();
  const stageLog: string[] = ['Analisando intenção localmente...'];

  const matchedMemories = input.isAnonymous
    ? []
    : retrieveRelevantMemories(query, input.memories, 6);
  const memoryRefs = matchedMemories.map((m) => m.id);

  // Explicit or implicit memory extraction (only when not anonymous)
  const extractedMemories =
    !input.isAnonymous && input.autoMemory ? extractMemoriesLocally(query) : [];

  // 1. Explicit "lembre que..." command
  const isExplicitRemember = /^(?:lembre(?:-se)?\s+(?:que|de)?|guarde\s+(?:que)?|anote\s+(?:que)?|n[ãa]o\s+esque[çc]a\s+(?:que)?|salve\s+na\s+mem[óo]ria)/i.test(query);
  if (isExplicitRemember) {
    if (input.isAnonymous) {
      return {
        content: 'O **Modo anônimo** está ativo, então não salvei essa informação na Memória Infinita. Desative o modo anônimo se quiser gravá-la.',
        sources: [],
        memoryRefs: [],
        extractedMemories: [],
        stageLog,
      };
    }
    const saved = extractMemoriesLocally(query);
    if (saved.length > 0) {
      return {
        content: `Registrado na **Memória Infinita local** (${saved[0].category}, prioridade ${saved[0].importance}/5):\n\n> ${saved[0].content}\n\nVocê pode consultar ou editar esse registro a qualquer momento na aba **Memória**.`,
        sources: [],
        memoryRefs: [],
        extractedMemories: saved,
        stageLog: ['Gravando na memória local...'],
      };
    }
  }

  // 2. Summarize command
  const sumMatch = query.match(/^(?:resuma|resumo|resumir)\s*:?\s+([\s\S]{40,})/i);
  if (sumMatch) {
    stageLog.push('Extraindo frases-chave localmente...');
    const summary = extractiveSummarize(sumMatch[1], 3);
    const stats = analyzeLocalText(sumMatch[1]);
    return {
      content: `**Resumo local (extrativo):**\n\n${summary}\n\n*Texto original: ${stats.words} palavras · Leitura estimada: ${stats.readingSeconds}s.*`,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog,
    };
  }

  // 3. JSON formatter command
  const jsonMatch = query.match(/^(?:formate?|valide?)\s+json\s*:?\s*([\s\S]+)/i);
  if (jsonMatch) {
    const res = formatLocalJson(jsonMatch[1].trim());
    return {
      content: res.ok
        ? `**JSON válido e formatado localmente:**\n\n\`\`\`json\n${res.output}\n\`\`\``
        : `**JSON inválido:** ${res.error}`,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog: ['Validando estrutura JSON localmente...'],
    };
  }

  // 4. Clean text command
  const cleanMatch = query.match(/^limp[ea]\s*:?\s+([\s\S]+)/i);
  if (cleanMatch) {
    return {
      content: `**Texto limpo localmente:**\n\n${cleanLocalText(cleanMatch[1])}`,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog: ['Limpando texto localmente...'],
    };
  }

  // 5. Secure password generation
  if (/(?:gere?|criar?|faca|nova)\s+(?:uma\s+)?senha|senha\s+(?:forte|segura|aleatoria)/i.test(norm)) {
    const lenMatch = query.match(/\b(\d{1,2})\b/);
    const length = lenMatch ? Math.max(8, Math.min(64, Number(lenMatch[1]))) : 20;
    const pw = generateSecurePassword({
      length,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    });
    return {
      content: `**Senha gerada localmente (${length} caracteres):**\n\n\`${pw}\`\n\nGerada via criptografia nativa do dispositivo, sem envio à internet.`,
      sources: [],
      memoryRefs: [],
      extractedMemories: [],
      stageLog: ['Gerando senha criptográfica local...'],
    };
  }

  // 6. Unit conversion
  const converted = tryConvertUnit(query);
  if (converted) {
    return {
      content: converted,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog: ['Calculando conversão localmente...'],
    };
  }

  // 7. Safe math calculation
  const calc = tryParseCalculation(query);
  if (calc) {
    return {
      content: `**Resultado local:**\n\n\`${calc.label}\` = **${calc.value}**`,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog: ['Calculando expressão localmente...'],
    };
  }

  // 8. Date / time / battery / device info (skip when explicitly in research mode or comparing topics)
  const isResearchOrCompare =
    input.mode === 'research' ||
    /\b(?:pesquis[ae]|procure|compare|comparativo|diferenca\s+entre|analise|como\s+|economia\s+de)\b/.test(norm);

  if (!isResearchOrCompare && /\b(?:que\s+horas|hora\s+atual|agora)\b/.test(norm)) {
    return {
      content: `Agora são **${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}** (horário local do dispositivo).`,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog,
    };
  }
  if (!isResearchOrCompare && /\b(?:que\s+dia|data\s+de\s+hoje|data\s+atual)\b/.test(norm)) {
    return {
      content: `Hoje é **${now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}**.`,
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog,
    };
  }
  if (!isResearchOrCompare && /\b(?:bateria|meu\s+dispositivo|meu\s+celular|status\s+do\s+aparelho|diagnostico)\b/.test(norm)) {
    const bat = input.deviceInfo.batteryLevel !== null
      ? `${input.deviceInfo.batteryLevel}%${input.deviceInfo.isCharging ? ' (carregando)' : ''}`
      : 'não exposta por este navegador';
    return {
      content: [
        '**Informações do dispositivo (lidas localmente):**',
        `- Sistema: **${input.deviceInfo.osLabel}**`,
        `- Navegador: **${input.deviceInfo.browserLabel}**`,
        `- Layout atual: **${input.deviceInfo.isMobile ? 'Celular' : 'Computador'}**`,
        `- Bateria: **${bat}**`,
        `- Economia ativa: **${input.deviceInfo.effectiveEco ? 'Sim (Ultra eco)' : 'Não'}**`,
        `- Cofre offline: **${input.chats.length}** conversa(s) · **${input.memories.length}** memória(s)`,
      ].join('\n'),
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog,
    };
  }

  // 9. Query infinite memory directly
  if (/(?:o\s+que\s+voce\s+sabe|o\s+que\s+lembra|voce\s+lembra|minhas\s+memorias|listar\s+memorias|qual\s+(?:e\s+)?meu)/.test(norm)) {
    if (input.isAnonymous) {
      return {
        content: 'No **Modo anônimo** não acesso suas memórias salvas. Desative o modo anônimo para consultar o cofre.',
        sources: [],
        memoryRefs: [],
        extractedMemories: [],
        stageLog,
      };
    }
    const items = /minhas\s+memorias|listar\s+memorias/.test(norm)
      ? input.memories.slice(0, 15)
      : matchedMemories;
    if (items.length === 0) {
      return {
        content: 'Ainda não há registros salvos correspondentes na sua **Memória Infinita**. Experimente escrever: `lembre que eu prefiro respostas curtas`.',
        sources: [],
        memoryRefs: [],
        extractedMemories,
        stageLog,
      };
    }
    return {
      content: [
        `Encontrei **${items.length}** ${items.length === 1 ? 'registro' : 'registros'} na sua **Memória Infinita**:`,
        '',
        ...items.map((m) => `- **${m.category}** (prioridade ${m.importance}/5): ${m.content}`),
      ].join('\n'),
      sources: items.map((m) => ({ url: `local://memoria/${m.id}`, title: `Memória: ${m.content.slice(0, 48)}` })),
      memoryRefs: items.map((m) => m.id),
      extractedMemories,
      stageLog: ['Consultando cofre de memória local...'],
    };
  }

  // 10. Deep local research mode or explicit research/compare intent
  const wantsResearch =
    input.mode === 'research' ||
    /\b(?:pesquis[ae]|procure|compare|comparativo|diferenca\s+entre|analise\s+sobre|tudo\s+sobre)\b/.test(norm);

  if (wantsResearch) {
    stageLog.push('Pesquisando memória, histórico e base local...');
    const articles = searchKnowledgeBase(query, 3);
    const historyMatches = input.isAnonymous
      ? []
      : searchChatHistory(query, input.chats, input.messagesByChat, 4);
    const report = buildDeepLocalResearchReport(query, matchedMemories, historyMatches, articles);
    return {
      content: report.content,
      sources: report.sources,
      memoryRefs,
      extractedMemories,
      stageLog,
    };
  }

  // 11. Planning intent
  if (/\b(?:planejar|plano|etapas|checklist|roteiro|organizar\s+projeto)\b/.test(norm)) {
    return {
      content: buildPlanTemplate(query),
      sources: [],
      memoryRefs,
      extractedMemories,
      stageLog,
    };
  }

  // 12. Greetings & help
  if (/^(?:oi|ola|bom\s+dia|boa\s+tarde|boa\s+noite|e\s+ai|salve|hello|hi)\b/.test(norm) && norm.length < 30) {
    const nameMem = matchedMemories.find((m) => /^nome do usuario:/i.test(normalizeText(m.content)));
    const firstName = nameMem ? nameMem.content.replace(/^nome do usuário:\s*/i, '').split(' ')[0] : '';
    return {
      content: `Olá${firstName ? `, **${firstName}**` : ''}! Sou o **Nano Mech** operando **100% localmente, sem API e sem modelo externo**.\n\nPosso ajudar agora com:\n- **Memória infinita:** diga \`lembre que...\` ou pergunte \`o que você sabe sobre...\`\n- **Pesquisa profunda local:** cruza sua memória, histórico offline e base de referência\n- **Cálculos e conversões:** ex.: \`15% de 240\`, \`(120 * 3) / 4\`, \`10 km em mi\`\n- **Utilitários privados:** \`gere uma senha\`, \`resuma: ...\`, \`formate json: ...\`, \`bateria\``,
      sources: [],
      memoryRefs: nameMem ? [nameMem.id] : [],
      extractedMemories,
      stageLog,
    };
  }

  if (/\b(?:obrigado|obrigada|valeu|agradeco)\b/.test(norm)) {
    return {
      content: 'Por nada! Continuo disponível localmente no seu dispositivo sempre que precisar.',
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog,
    };
  }

  if (/\b(?:ajuda|comandos|o\s+que\s+voce\s+faz|como\s+funciona)\b/.test(norm)) {
    return {
      content: [
        '## O que o Nano Mech faz sem API e sem modelo',
        '- **Memória Infinita:** salve com `lembre que ...` ou pesquise com `minhas memórias` / `o que você sabe sobre ...`',
        '- **Pesquisa Profunda Local:** ative o botão **Pesquisa profunda** para cruzar seu cofre, histórico e base interna',
        '- **Matemática segura:** `250 * 1.15`, `raiz de 144`, `20% de 850`',
        '- **Conversões:** `30 c em f`, `5 gb em mb`, `10 km em mi`, `120 min em h`',
        '- **Resumo local:** `resuma: <cole seu texto longo>`',
        '- **Formatação:** `formate json: {"a":1}` ou `limpe: <texto com espaços>`',
        '- **Segurança:** `gere uma senha` ou use a aba **Anônimo**',
        '- **Dispositivo:** `bateria`, `que horas são`, `que dia é hoje`',
      ].join('\n'),
      sources: [],
      memoryRefs: [],
      extractedMemories,
      stageLog,
    };
  }

  // 13. Default helpful local synthesis using KB + memory + history
  const articles = searchKnowledgeBase(query, 2);
  const historyMatches = input.isAnonymous
    ? []
    : searchChatHistory(query, input.chats, input.messagesByChat, 2);

  if (matchedMemories.length > 0 || articles.length > 0 || historyMatches.length > 0) {
    const parts: string[] = [];
    const sources: SourceCitation[] = [];

    if (matchedMemories.length > 0) {
      parts.push('**Da sua Memória Infinita:**');
      for (const m of matchedMemories.slice(0, 3)) {
        parts.push(`- ${m.content}`);
        sources.push({ url: `local://memoria/${m.id}`, title: `Memória: ${m.content.slice(0, 48)}` });
      }
      parts.push('');
    }

    if (articles.length > 0) {
      for (const art of articles) {
        parts.push(`**${art.title}**`);
        parts.push(art.summary);
        for (const pt of art.points.slice(0, 3)) {
          parts.push(`- ${pt}`);
        }
        parts.push('');
        sources.push({ url: `local://base/${art.id}`, title: `Referência: ${art.title}` });
      }
    }

    if (historyMatches.length > 0) {
      parts.push('**No seu histórico offline:**');
      for (const h of historyMatches) {
        parts.push(`- **${h.chatTitle}**: "${h.snippet}"`);
        sources.push({ url: `local://chat/${h.chatId}`, title: `Conversa: ${h.chatTitle}` });
      }
    }

    return {
      content: parts.join('\n').trim(),
      sources,
      memoryRefs,
      extractedMemories,
      stageLog,
    };
  }

  return {
    content: [
      `Processado localmente no dispositivo (sem API e sem modelo externo).`,
      '',
      'Não encontrei um comando exato ou registro salvo para essa frase ainda. Você pode:',
      '- Salvar esse assunto na memória: `lembre que ...`',
      '- Pedir um cálculo ou conversão: `15% de 320` ou `10 km em mi`',
      '- Resumir um texto: `resuma: <texto>`',
      '- Digitar `ajuda` para ver todos os comandos locais disponíveis.',
    ].join('\n'),
    sources: [],
    memoryRefs: [],
    extractedMemories,
    stageLog,
  };
}
