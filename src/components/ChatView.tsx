import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowUp,
  Brain,
  Compass,
  Copy,
  Check,
  ExternalLink,
  Shield,
  Square,
  WifiOff,
  Loader2,
} from 'lucide-react';
import type { ChatMessage, ChatMode, MemoryItem } from '../types/nanoMech';

const CORE_IMAGE_URL = '/src/assets/images/nano_mech_core_1797972956665.jpg';

interface ChatViewProps {
  messages: ChatMessage[];
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  isAnonymous: boolean;
  onToggleAnonymous: () => void;
  isStreaming: boolean;
  streamStage: string;
  errorMessage: string | null;
  onSend: (text: string, modeOverride?: ChatMode) => void;
  onStop: () => void;
  isOnline: boolean;
  effectiveEco: boolean;
  memories: MemoryItem[];
  onOpenMemory: () => void;
  onSaveMemoryFromMessage: (content: string) => void;
}

const STARTER_PROMPTS: Array<{ title: string; subtitle: string; mode: ChatMode; prompt: string }> = [
  {
    title: 'Pesquisa profunda local',
    subtitle: 'Cruza memória, histórico e base interna sem internet',
    mode: 'research',
    prompt: 'Compare PWA e aplicativo nativo para economia de bateria no Android',
  },
  {
    title: 'Registrar na memória infinita',
    subtitle: 'Guarda suas preferências direto no cofre offline',
    mode: 'chat',
    prompt: 'Lembre que prefiro respostas curtas, em português, com foco em economia de bateria.',
  },
  {
    title: 'Cálculo e conversão rápida',
    subtitle: 'Resolve contas e unidades na hora sem API',
    mode: 'chat',
    prompt: '15% de 240',
  },
  {
    title: 'Gerar senha segura local',
    subtitle: 'Usa criptografia nativa do aparelho',
    mode: 'chat',
    prompt: 'Gere uma senha forte de 20 caracteres',
  },
];

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  mode,
  onModeChange,
  isAnonymous,
  onToggleAnonymous,
  isStreaming,
  streamStage,
  errorMessage,
  onSend,
  onStop,
  isOnline,
  effectiveEco,
  memories,
  onOpenMemory,
  onSaveMemoryFromMessage,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: effectiveEco ? 'auto' : 'smooth' });
  }, [messages, streamStage, effectiveEco]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    }).catch(() => {});
  };

  const handleStarter = (item: (typeof STARTER_PROMPTS)[number]) => {
    onModeChange(item.mode);
    onSend(item.prompt, item.mode);
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Message scroll area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 lg:px-8 py-6">
        <div className="max-w-3xl mx-auto">
          {!hasMessages ? (
            <div className="flex flex-col items-center text-center pt-4 md:pt-10 pb-6">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border border-[var(--nm-border)] bg-[#0B0E14] mb-5 md:mb-6 shrink-0">
                {!imgFailed ? (
                  <img
                    src={CORE_IMAGE_URL}
                    alt="Núcleo óptico do Nano Mech"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[var(--nm-surface-alt)]">
                    <Compass className="w-10 h-10 text-[var(--nm-accent)]" />
                  </div>
                )}
              </div>

              <h1
                className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight mb-2.5"
                style={{ textWrap: 'balance' }}
              >
                {isAnonymous ? 'Sessão anônima no dispositivo' : 'Como posso ajudar agora?'}
              </h1>

              <p className="text-sm md:text-base text-[var(--nm-muted)] max-w-xl leading-relaxed">
                {isAnonymous
                  ? 'Esta conversa não é salva no histórico, não envia dados para a memória infinita e não é gravada na nuvem.'
                  : 'Motor local 100% autônomo — sem API e sem modelo externo. Funciona offline, em Android 5 a 16 e computadores, com gasto mínimo de bateria.'}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[var(--nm-muted)]">
                <span>100% local · Sem API</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {memories.length} {memories.length === 1 ? 'memória' : 'memórias'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{effectiveEco ? 'Economia de bateria ativa' : 'Desempenho adaptativo'}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full mt-6 md:mt-8 text-left">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleStarter(item)}
                    className="rounded-xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-4 hover:border-[var(--nm-accent)]/50 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-sm font-semibold text-[var(--nm-text)]">{item.title}</span>
                      {item.mode === 'research' && (
                        <Compass className="w-3.5 h-3.5 text-[var(--nm-accent)] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--nm-muted)] leading-relaxed">{item.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[88%] md:max-w-[78%] rounded-2xl bg-[var(--nm-surface-alt)] border border-[var(--nm-border)] px-4 py-3 text-sm leading-relaxed text-[var(--nm-text)] whitespace-pre-wrap">
                      {msg.content}
                      {msg.offlinePending && (
                        <div className="mt-2 pt-2 border-t border-[var(--nm-border)] flex items-center gap-1.5 text-[11px] text-amber-500">
                          <WifiOff className="w-3 h-3" />
                          <span>Salvo offline na fila</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-[var(--nm-muted)]">
                        <span className="font-display font-semibold text-[var(--nm-text)]">Nano Mech</span>
                        <span aria-hidden="true">·</span>
                        <span>{msg.mode === 'research' ? 'Pesquisa profunda' : 'Conversa'}</span>
                        {msg.memoryRefs.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={onOpenMemory}
                              className="inline-flex items-center gap-1 hover:text-[var(--nm-accent)] transition-colors cursor-pointer"
                            >
                              <Brain className="w-3 h-3" />
                              <span className="font-mono">{msg.memoryRefs.length} mem</span>
                            </button>
                          </>
                        )}
                      </div>

                      <div className="nm-prose text-[15px] text-[var(--nm-text)]">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>

                      {msg.sources.length > 0 && (
                        <div className="pt-2 border-t border-[var(--nm-border)]">
                          <p className="text-xs font-medium text-[var(--nm-muted)] mb-2">
                            Fontes consultadas ({msg.sources.length})
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {msg.sources.map((src, idx) =>
                              src.url.startsWith('local://') ? (
                                <button
                                  key={`${src.url}-${idx}`}
                                  type="button"
                                  onClick={() => {
                                    if (src.url.startsWith('local://memoria/')) {
                                      onOpenMemory();
                                    }
                                  }}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface)] px-3 py-2 text-xs text-left hover:border-[var(--nm-accent)]/60 transition-colors cursor-pointer"
                                >
                                  <span className="truncate text-[var(--nm-text)]">
                                    {src.title || 'Fonte local'}
                                  </span>
                                  <Brain className="w-3 h-3 shrink-0 text-[var(--nm-accent)]" />
                                </button>
                              ) : (
                                <a
                                  key={`${src.url}-${idx}`}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface)] px-3 py-2 text-xs hover:border-[var(--nm-accent)]/60 transition-colors"
                                >
                                  <span className="truncate text-[var(--nm-text)]">
                                    {src.title || src.url.replace(/^https?:\/\//, '')}
                                  </span>
                                  <ExternalLink className="w-3 h-3 shrink-0 text-[var(--nm-muted)]" />
                                </a>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-1 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--nm-accent)]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                        {!isAnonymous && msg.content.length > 10 && (
                          <button
                            type="button"
                            onClick={() => onSaveMemoryFromMessage(msg.content.slice(0, 600))}
                            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] transition-colors cursor-pointer"
                          >
                            <Brain className="w-3.5 h-3.5" />
                            <span>Salvar na memória</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              ))}

              {isStreaming && (
                <div className="flex items-center gap-2 text-xs text-[var(--nm-accent)] py-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{streamStage || 'Processando...'}</span>
                </div>
              )}

              {errorMessage && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {errorMessage}
                </div>
              )}

              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-[var(--nm-border)] bg-[var(--nm-bg)] px-3 md:px-6 lg:px-8 pt-2.5 pb-3">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* Interactive mode controls */}
          <div className="flex items-center justify-between gap-2 flex-nowrap overflow-x-auto">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--nm-surface)] border border-[var(--nm-border)] shrink-0">
              <button
                type="button"
                onClick={() => onModeChange('chat')}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'chat'
                    ? 'bg-[var(--nm-surface-alt)] text-[var(--nm-text)]'
                    : 'text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
                }`}
              >
                Conversa
              </button>
              <button
                type="button"
                onClick={() => onModeChange('research')}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'research'
                    ? 'bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                    : 'text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="sm:hidden">Pesquisa</span>
                <span className="hidden sm:inline">Pesquisa profunda</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAnonymous}
              aria-pressed={isAnonymous}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAnonymous
                  ? 'border-[var(--nm-accent)] bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                  : 'border-[var(--nm-border)] text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="sm:hidden">{isAnonymous ? 'Ativo' : 'Anônimo'}</span>
              <span className="hidden sm:inline">{isAnonymous ? 'Anônimo ativo' : 'Modo anônimo'}</span>
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-2 focus-within:border-[var(--nm-accent)]/70 transition-colors"
          >
            <label htmlFor="nm-composer" className="sr-only">
              Mensagem para o Nano Mech
            </label>
            <textarea
              id="nm-composer"
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={
                mode === 'research'
                  ? 'Pesquise na memória, histórico e base local...'
                  : 'Digite um comando, pergunta, conta ou "lembre que..."'
              }
              className="flex-1 min-w-0 bg-transparent px-2 py-2 text-sm text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none resize-none max-h-[160px]"
            />
            {isStreaming ? (
              <button
                type="button"
                aria-label="Parar resposta"
                onClick={onStop}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[var(--nm-surface-alt)] text-[var(--nm-text)] hover:opacity-90 shrink-0 cursor-pointer"
              >
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Enviar mensagem"
                disabled={!input.trim()}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[var(--nm-accent)] text-slate-950 disabled:opacity-35 hover:opacity-90 transition-opacity shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
