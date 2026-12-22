import React, { useMemo, useState } from 'react';
import {
  Brain,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  X,
  User as UserIcon,
  LogIn,
  LogOut,
  Pencil,
  Check,
  CheckSquare,
  Compass,
  Square,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView, ChatThread } from '../types/nanoMech';

interface SidebarProps {
  view: AppView;
  onSelectView: (view: AppView) => void;
  chats: ChatThread[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: (mode?: 'chat' | 'research') => void;
  onDeleteChat: (chatId: string) => void;
  onDeleteChats: (chatIds: string[], deletedAll?: boolean) => void;
  onTogglePin: (chatId: string) => void;
  onRenameChat: (chatId: string, title: string) => void;
  memoryCount: number;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  onSelectView,
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onDeleteChats,
  onTogglePin,
  onRenameChat,
  memoryCount,
  user,
  onSignIn,
  onSignOut,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmMode, setConfirmMode] = useState<'selected' | 'all' | null>(null);

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
    );
  }, [chats, search]);

  const validSelectedIds = useMemo(() => {
    const existing = new Set(chats.map((c) => c.id));
    const next = new Set<string>();
    selectedIds.forEach((id) => {
      if (existing.has(id)) next.add(id);
    });
    return next;
  }, [chats, selectedIds]);

  const allFilteredSelected =
    filteredChats.length > 0 && filteredChats.every((c) => validSelectedIds.has(c.id));

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
    setConfirmMode(null);
  };

  const toggleSelectChat = (chatId: string) => {
    setConfirmMode(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(chatId)) next.delete(chatId);
      else next.add(chatId);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setConfirmMode(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredChats.forEach((c) => next.delete(c.id));
      } else {
        filteredChats.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const handleConfirmDelete = () => {
    if (confirmMode === 'all') {
      const allIds = chats.map((c) => c.id);
      if (allIds.length > 0) onDeleteChats(allIds, true);
      exitSelectMode();
      return;
    }
    if (confirmMode === 'selected') {
      const ids = Array.from(validSelectedIds);
      if (ids.length > 0) onDeleteChats(ids, ids.length === chats.length);
      exitSelectMode();
    }
  };

  const startRename = (chat: ChatThread) => {
    setEditingId(chat.id);
    setDraftTitle(chat.title);
  };

  const commitRename = (chatId: string) => {
    const clean = draftTitle.trim();
    if (clean) onRenameChat(chatId, clean);
    setEditingId(null);
  };

  const handleNav = (next: AppView) => {
    onSelectView(next);
    onCloseMobile?.();
  };

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode; meta?: string }> = [
    { id: 'chat', label: 'Conversas', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'memory', label: 'Memória', icon: <Brain className="w-4 h-4" />, meta: String(memoryCount) },
    { id: 'anonymous', label: 'Anônimo', icon: <Shield className="w-4 h-4" /> },
    { id: 'settings', label: 'Configurações', icon: <Settings className="w-4 h-4" /> },
  ];

  const content = (
    <div className="flex flex-col h-full bg-[var(--nm-surface)] border-r border-[var(--nm-border)] text-[var(--nm-text)]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-[var(--nm-border)] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('chat')}
          className="font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
        >
          Nano Mech
        </button>
        {onCloseMobile && (
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={onCloseMobile}
            className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--nm-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Primary actions */}
      <div className="p-3 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat('chat');
            onCloseMobile?.();
          }}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--nm-accent)] px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nova conversa
        </button>

        <nav className="grid grid-cols-1 gap-0.5 pt-1" aria-label="Navegação principal">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full min-h-[40px] flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                    : 'text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.meta !== undefined && (
                  <span className="font-mono text-xs text-[var(--nm-muted)]">{item.meta}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* History section */}
      <div className="px-3 pt-2 pb-2 border-t border-[var(--nm-border)] flex-1 min-h-0 flex flex-col">
        {!selectMode || chats.length === 0 ? (
          <div className="flex items-center justify-between mb-2 px-1 gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-medium text-[var(--nm-muted)]">Histórico</span>
              <span className="font-mono text-xs text-[var(--nm-muted)]">{chats.length}</span>
            </div>
            {chats.length > 0 && (
              <button
                type="button"
                aria-label="Apagar histórico de conversas"
                onClick={() => {
                  setEditingId(null);
                  setConfirmMode(null);
                  setSelectMode(true);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--nm-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Apagar</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between mb-2 px-1 gap-2">
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--nm-text)] hover:text-[var(--nm-accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {allFilteredSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-[var(--nm-accent)] shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 text-[var(--nm-muted)] shrink-0" />
              )}
              <span>{allFilteredSelected ? 'Desmarcar' : 'Todas'}</span>
            </button>
            <button
              type="button"
              onClick={exitSelectMode}
              className="rounded-md px-2 py-1 text-[11px] font-medium text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        )}

        <label className="relative mb-2 block">
          <span className="sr-only">Buscar no histórico</span>
          <Search className="w-3.5 h-3.5 text-[var(--nm-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar conversas..."
            className="w-full rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] pl-8 pr-3 py-2 text-xs text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
          />
        </label>

        <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
          {filteredChats.length === 0 ? (
            <p className="text-xs text-[var(--nm-muted)] px-2 py-6 text-center leading-relaxed">
              {search ? 'Nenhuma conversa encontrada.' : 'Suas conversas e pesquisas aparecerão aqui.'}
            </p>
          ) : (
            filteredChats.map((chat) => {
              const isActive = view === 'chat' && activeChatId === chat.id;
              const isChecked = validSelectedIds.has(chat.id);

              if (selectMode && chats.length > 0) {
                return (
                  <button
                    key={chat.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    aria-label={`Selecionar conversa ${chat.title}`}
                    onClick={() => toggleSelectChat(chat.id)}
                    className={`w-full text-left flex items-center gap-2 px-2 py-2.5 rounded-lg transition-colors cursor-pointer ${
                      isChecked
                        ? 'bg-red-500/12 text-[var(--nm-text)]'
                        : 'text-[var(--nm-muted)] hover:bg-[var(--nm-surface-alt)]/70 hover:text-[var(--nm-text)]'
                    }`}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                    ) : (
                      <Square className="w-4 h-4 shrink-0 text-[var(--nm-muted)]" />
                    )}
                    <span className="truncate text-xs font-medium flex-1 min-w-0">{chat.title}</span>
                  </button>
                );
              }

              return (
                <div
                  key={chat.id}
                  className={`group rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[var(--nm-surface-alt)] text-[var(--nm-text)]'
                      : 'text-[var(--nm-muted)] hover:bg-[var(--nm-surface-alt)]/70 hover:text-[var(--nm-text)]'
                  }`}
                >
                  {editingId === chat.id ? (
                    <div className="flex items-center gap-1 p-1.5">
                      <input
                        type="text"
                        autoFocus
                        aria-label="Novo título da conversa"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(chat.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 min-w-0 rounded border border-[var(--nm-accent)] bg-[var(--nm-bg)] px-2 py-1 text-xs text-[var(--nm-text)] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Salvar título"
                        onClick={() => commitRename(chat.id)}
                        className="p-1.5 rounded hover:bg-[var(--nm-surface)] text-[var(--nm-accent)] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-2 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChat(chat.id);
                          onCloseMobile?.();
                        }}
                        className="flex-1 min-w-0 text-left flex items-center gap-2 cursor-pointer"
                      >
                        {chat.mode === 'research' ? (
                          <Compass className="w-3.5 h-3.5 shrink-0 text-[var(--nm-accent)]" />
                        ) : chat.pinned ? (
                          <Pin className="w-3.5 h-3.5 shrink-0 text-[var(--nm-accent)]" />
                        ) : null}
                        <span className="truncate text-xs font-medium">{chat.title}</span>
                      </button>
                      <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          aria-label={chat.pinned ? `Desafixar ${chat.title}` : `Fixar ${chat.title}`}
                          onClick={() => onTogglePin(chat.id)}
                          className="p-1 rounded hover:bg-[var(--nm-surface)] cursor-pointer"
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Renomear ${chat.title}`}
                          onClick={() => startRename(chat)}
                          className="p-1 rounded hover:bg-[var(--nm-surface)] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir ${chat.title}`}
                          onClick={() => onDeleteChat(chat.id)}
                          className="p-1 rounded hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Batch delete action bar */}
        {selectMode && chats.length > 0 && (
          <div className="pt-2 mt-2 border-t border-[var(--nm-border)] shrink-0">
            {confirmMode ? (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 space-y-2">
                <p className="text-[11px] font-medium text-[var(--nm-text)] leading-snug">
                  {confirmMode === 'all'
                    ? chats.length === 1
                      ? 'Apagar a única conversa do histórico?'
                      : `Apagar todas as ${chats.length} conversas?`
                    : validSelectedIds.size === 1
                    ? 'Apagar 1 conversa selecionada?'
                    : `Apagar ${validSelectedIds.size} conversas selecionadas?`}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="flex-1 min-h-[34px] rounded-md bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode(null)}
                    className="flex-1 min-h-[34px] rounded-md border border-[var(--nm-border)] bg-[var(--nm-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] transition-colors cursor-pointer"
                  >
                    Voltar
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={validSelectedIds.size === 0}
                  onClick={() => setConfirmMode('selected')}
                  className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>Apagar ({validSelectedIds.size})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmMode('all')}
                  className="min-h-[36px] inline-flex items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Apagar todas
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Account footer */}
      <div className="p-3 border-t border-[var(--nm-border)] shrink-0">
        {user ? (
          <div className="flex items-center gap-2.5">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Conta Google'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-[var(--nm-border)]"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[var(--nm-surface-alt)] flex items-center justify-center shrink-0">
                <UserIcon className="w-4 h-4 text-[var(--nm-muted)]" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate">{user.displayName || 'Usuário Google'}</p>
              <p className="text-[11px] text-[var(--nm-muted)] truncate">{user.email}</p>
            </div>
            <button
              type="button"
              aria-label="Sair da conta Google"
              onClick={onSignOut}
              className="p-2 rounded-lg text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3 py-2 text-xs font-medium text-[var(--nm-text)] hover:bg-[var(--nm-surface-alt)] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Entrar com Google
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 h-full">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Fechar histórico"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/60 cursor-pointer"
          />
          <div className="relative w-[84%] max-w-[300px] h-full z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
