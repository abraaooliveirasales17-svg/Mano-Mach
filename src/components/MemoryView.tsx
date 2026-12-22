import React, { useMemo, useState } from 'react';
import { Brain, Plus, Search, Trash2, Edit3, Check, X } from 'lucide-react';
import type { MemoryCategory, MemoryItem } from '../types/nanoMech';
import { retrieveRelevantMemories } from '../utils/memoryEngine';

const VAULT_IMAGE_URL = '/src/assets/images/nano_mech_vault_1797972964448.jpg';

const CATEGORIES: Array<{ id: MemoryCategory | 'todas'; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'preferencia', label: 'Preferências' },
  { id: 'projeto', label: 'Projetos' },
  { id: 'fato', label: 'Fatos' },
  { id: 'conhecimento', label: 'Conhecimento' },
  { id: 'contato', label: 'Contatos' },
];

interface MemoryViewProps {
  memories: MemoryItem[];
  onAddMemory: (content: string, category: MemoryCategory, tags: string[], importance: number) => void;
  onUpdateMemory: (id: string, content: string, category: MemoryCategory, tags: string[], importance: number) => void;
  onDeleteMemory: (id: string) => void;
  isCloudConnected: boolean;
}

export const MemoryView: React.FC<MemoryViewProps> = ({
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  isCloudConnected,
}) => {
  const [filter, setFilter] = useState<MemoryCategory | 'todas'>('todas');
  const [search, setSearch] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('conhecimento');
  const [tagsText, setTagsText] = useState('');
  const [importance, setImportance] = useState(3);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<MemoryCategory>('fato');
  const [editTags, setEditTags] = useState('');
  const [editImportance, setEditImportance] = useState(3);
  const [imgFailed, setImgFailed] = useState(false);

  const visibleMemories = useMemo(() => {
    const byCat = filter === 'todas' ? memories : memories.filter((m) => m.category === filter);
    const q = search.trim();
    if (!q) return byCat;
    return retrieveRelevantMemories(q, byCat, 100);
  }, [memories, filter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = content.trim();
    if (!clean) return;
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onAddMemory(clean, category, tags, importance);
    setContent('');
    setTagsText('');
    setImportance(3);
    setFormOpen(false);
  };

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditContent(item.content);
    setEditCategory(item.category);
    setEditTags(item.tags.join(', '));
    setEditImportance(item.importance);
  };

  const saveEdit = (id: string) => {
    const clean = editContent.trim();
    if (!clean) return;
    const tags = editTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onUpdateMemory(id, clean, editCategory, tags, editImportance);
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Hero Banner */}
        <section className="relative rounded-2xl overflow-hidden border border-[var(--nm-border)] bg-[var(--nm-surface)] min-h-[168px] flex items-end">
          {!imgFailed ? (
            <img
              src={VAULT_IMAGE_URL}
              alt="Cofre de memória óptica do Nano Mech"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30" />
          <div className="relative z-10 w-full p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-white tracking-tight">
                Memória Infinita
              </h1>
              <p className="text-sm text-slate-200 mt-1 max-w-xl">
                Indexação local e em nuvem: apenas os fatos mais relevantes são injetados em cada conversa.
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-300">
                <span className="font-mono">
                  {memories.length} {memories.length === 1 ? 'registro' : 'registros'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isCloudConnected ? 'Sincronizado na nuvem Google' : 'Salvo offline neste dispositivo'}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen((v) => !v)}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--nm-accent)] px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Adicionar memória
            </button>
          </div>
        </section>

        {/* Add form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Novo registro de longo prazo</h2>
              <button
                type="button"
                aria-label="Fechar formulário"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="mem-content" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                O que o Nano Mech deve lembrar?
              </label>
              <textarea
                id="mem-content"
                rows={3}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Ex.: Meu celular principal usa Android 14 e priorizo baixo consumo de bateria."
                className="w-full rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3 py-2.5 text-sm text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="mem-category" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                  Categoria
                </label>
                <select
                  id="mem-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                  className="w-full rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3 py-2 text-sm text-[var(--nm-text)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
                >
                  {CATEGORIES.filter((c) => c.id !== 'todas').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mem-tags" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                  Tags (separadas por vírgula)
                </label>
                <input
                  id="mem-tags"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="android, bateria, trabalho"
                  className="w-full rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3 py-2 text-sm text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
                />
              </div>

              <div>
                <label htmlFor="mem-importance" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                  Prioridade (1 a 5): <span className="font-mono text-[var(--nm-text)]">{importance}</span>
                </label>
                <input
                  id="mem-importance"
                  type="range"
                  min={1}
                  max={5}
                  value={importance}
                  onChange={(e) => setImportance(Number(e.target.value))}
                  className="w-full accent-cyan-400 mt-2 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--nm-muted)] hover:bg-[var(--nm-surface-alt)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--nm-accent)] text-sm font-semibold text-slate-950 hover:opacity-90 cursor-pointer"
              >
                Salvar memória
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === cat.id
                    ? 'bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                    : 'text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <label className="relative block md:w-72 shrink-0">
            <span className="sr-only">Buscar na memória infinita</span>
            <Search className="w-4 h-4 text-[var(--nm-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar memórias..."
              className="w-full rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface)] pl-9 pr-3 py-2 text-sm text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
            />
          </label>
        </div>

        {/* Memory list */}
        {visibleMemories.length === 0 ? (
          <div className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] px-6 py-12 text-center">
            <Brain className="w-8 h-8 text-[var(--nm-muted)] mx-auto mb-3" />
            <p className="text-sm font-medium text-[var(--nm-text)]">
              {search ? 'Nenhuma memória encontrada para esta busca.' : 'Seu cofre de memória está vazio.'}
            </p>
            <p className="text-xs text-[var(--nm-muted)] mt-1 max-w-sm mx-auto">
              Adicione preferências, fatos ou projetos manualmente, ou ative a captura automática durante as conversas.
            </p>
            {!search && (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--nm-surface-alt)] border border-[var(--nm-border)] px-4 py-2 text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar primeiro registro
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--nm-border)] rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] overflow-hidden">
            {visibleMemories.map((item) => (
              <div key={item.id} className="p-4 md:p-5">
                {editingId === item.id ? (
                  <div className="space-y-3">
                    <textarea
                      rows={2}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full rounded-lg border border-[var(--nm-accent)] bg-[var(--nm-bg)] px-3 py-2 text-sm text-[var(--nm-text)] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as MemoryCategory)}
                        className="rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-2.5 py-1.5 text-xs text-[var(--nm-text)]"
                      >
                        {CATEGORIES.filter((c) => c.id !== 'todas').map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        placeholder="Tags"
                        className="rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-2.5 py-1.5 text-xs text-[var(--nm-text)]"
                      />
                      <select
                        value={editImportance}
                        onChange={(e) => setEditImportance(Number(e.target.value))}
                        aria-label="Prioridade"
                        className="rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-2.5 py-1.5 text-xs text-[var(--nm-text)]"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            Prioridade {n}
                          </option>
                        ))}
                      </select>
                      <div className="ml-auto flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-2 rounded-lg text-[var(--nm-muted)] hover:bg-[var(--nm-surface-alt)] cursor-pointer"
                          aria-label="Cancelar edição"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(item.id)}
                          className="p-2 rounded-lg bg-[var(--nm-accent)] text-slate-950 cursor-pointer"
                          aria-label="Confirmar edição"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[var(--nm-text)] leading-relaxed whitespace-pre-wrap">
                        {item.content}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--nm-muted)]">
                        <span className="capitalize">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">Prioridade {item.importance}/5</span>
                        {item.tags.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.tags.join(', ')}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {new Date(item.updatedAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Editar memória ${item.content.slice(0, 20)}`}
                        onClick={() => startEdit(item)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir memória ${item.content.slice(0, 20)}`}
                        onClick={() => onDeleteMemory(item.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--nm-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
