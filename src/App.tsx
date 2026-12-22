import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Brain, Menu, MessageSquare, Plus, Settings, Shield, WifiOff } from 'lucide-react';
import { auth, googleProvider, testConnection } from './firebase/config';
import {
  createCloudMessage,
  deleteCloudChat,
  deleteCloudMemory,
  fetchCloudChats,
  fetchCloudMemories,
  fetchCloudMessages,
  fetchCloudSettings,
  saveCloudSettings,
  updateCloudChatMeta,
  upsertCloudChat,
  upsertCloudMemory,
} from './firebase/cloudSync';
import type {
  AppView,
  BatteryMode,
  ChatMessage,
  ChatMode,
  ChatThread,
  DeviceProfile,
  MemoryCategory,
  MemoryItem,
  ThemeMode,
  UserSettings,
} from './types/nanoMech';
import { createSafeId } from './utils/id';
import {
  clearAllLocalVault,
  deleteLocalChat,
  deleteLocalChatsBatch,
  deleteLocalMemory,
  exportLocalVaultJson,
  loadLocalChats,
  loadLocalMemories,
  loadLocalMessages,
  loadLocalSettings,
  saveLocalChat,
  saveLocalMemory,
  saveLocalMessage,
  saveLocalSettings,
} from './utils/offlineStore';
import { isDuplicateMemory } from './utils/memoryEngine';
import { runLocalNanoMech } from './utils/localBrain';
import {
  clampImportance,
  isBatteryMode,
  isDeviceProfile,
  isMemoryCategory,
  isThemeMode,
  sanitizeMemoryContent,
  sanitizePreview,
  sanitizeTags,
  sanitizeTitle,
} from './utils/validators';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useDeviceAdaptive } from './hooks/useDeviceAdaptive';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './components/ChatView';
import { MemoryView } from './components/MemoryView';
import { AnonymousView } from './components/AnonymousView';
import { SettingsView } from './components/SettingsView';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppShell() {
  const isOnline = useOnlineStatus();

  const [view, setView] = useState<AppView>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Settings
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [batteryMode, setBatteryMode] = useState<BatteryMode>('auto');
  const [deviceProfile, setDeviceProfile] = useState<DeviceProfile>('auto');
  const [autoMemory, setAutoMemory] = useState(true);
  const [deepResearchDefault, setDeepResearchDefault] = useState(false);

  // Auth & Cloud sync
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasCloudSettingsDoc, setHasCloudSettingsDoc] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Chats & Memories
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, ChatMessage[]>>({});
  const [memories, setMemories] = useState<MemoryItem[]>([]);

  // Active composer / anonymous session
  const [chatMode, setChatMode] = useState<ChatMode>('chat');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [anonMessages, setAnonMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamStage, setStreamStage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const deviceInfo = useDeviceAdaptive(batteryMode, deviceProfile);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  }, []);

  // Apply theme & eco mode classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0B0E14' : '#F4F6F9');
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (deviceInfo.effectiveEco) {
      root.classList.add('eco-mode');
    } else {
      root.classList.remove('eco-mode');
    }
  }, [deviceInfo.effectiveEco]);

  // Boot local offline vault immediately
  useEffect(() => {
    const localSettings = loadLocalSettings();
    if (isThemeMode(localSettings.theme)) setTheme(localSettings.theme);
    if (isBatteryMode(localSettings.batteryMode)) setBatteryMode(localSettings.batteryMode);
    if (isDeviceProfile(localSettings.deviceProfile)) setDeviceProfile(localSettings.deviceProfile);
    if (typeof localSettings.autoMemory === 'boolean') setAutoMemory(localSettings.autoMemory);
    if (typeof localSettings.deepResearchDefault === 'boolean') {
      setDeepResearchDefault(localSettings.deepResearchDefault);
      setChatMode(localSettings.deepResearchDefault ? 'research' : 'chat');
    }

    Promise.all([loadLocalChats(), loadLocalMemories()]).then(([localChats, localMems]) => {
      setChats(localChats);
      setMemories(localMems);
      if (localChats.length > 0) {
        setActiveChatId((prev) => prev ?? localChats[0].id);
        loadLocalMessages(localChats[0].id).then((msgs) => {
          setMessagesByChat((prev) => ({ ...prev, [localChats[0].id]: msgs }));
        });
      }
    });

    testConnection().catch(() => {});
  }, []);

  // Persist settings locally
  const persistSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      const next = {
        theme,
        batteryMode,
        deviceProfile,
        autoMemory,
        deepResearchDefault,
        ...patch,
      };
      saveLocalSettings(next);
      if (user && isOnline) {
        const payload: UserSettings = {
          uid: user.uid,
          displayName: user.displayName || '',
          email: user.email || '',
          theme: next.theme,
          batteryMode: next.batteryMode,
          deviceProfile: next.deviceProfile,
          autoMemory: next.autoMemory,
          deepResearchDefault: next.deepResearchDefault,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        saveCloudSettings(user.uid, payload, hasCloudSettingsDoc)
          .then(() => setHasCloudSettingsDoc(true))
          .catch(() => {});
      }
    },
    [theme, batteryMode, deviceProfile, autoMemory, deepResearchDefault, user, isOnline, hasCloudSettingsDoc]
  );

  // Sync cloud data when Google user signs in
  const syncWithCloud = useCallback(
    async (activeUser: User) => {
      if (!navigator.onLine) return;
      setIsSyncing(true);
      try {
        const [cloudSettings, cloudChats, cloudMems] = await Promise.all([
          fetchCloudSettings(activeUser.uid),
          fetchCloudChats(activeUser.uid),
          fetchCloudMemories(activeUser.uid),
        ]);

        if (cloudSettings) {
          setHasCloudSettingsDoc(true);
          setTheme(cloudSettings.theme);
          setBatteryMode(cloudSettings.batteryMode);
          setDeviceProfile(cloudSettings.deviceProfile);
          setAutoMemory(cloudSettings.autoMemory);
          setDeepResearchDefault(cloudSettings.deepResearchDefault);
          saveLocalSettings(cloudSettings);
        } else {
          setHasCloudSettingsDoc(false);
          const local = loadLocalSettings();
          const initial: UserSettings = {
            uid: activeUser.uid,
            displayName: activeUser.displayName || '',
            email: activeUser.email || '',
            theme: isThemeMode(local.theme) ? local.theme : 'dark',
            batteryMode: isBatteryMode(local.batteryMode) ? local.batteryMode : 'auto',
            deviceProfile: isDeviceProfile(local.deviceProfile) ? local.deviceProfile : 'auto',
            autoMemory: typeof local.autoMemory === 'boolean' ? local.autoMemory : true,
            deepResearchDefault: Boolean(local.deepResearchDefault),
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          await saveCloudSettings(activeUser.uid, initial, false);
          setHasCloudSettingsDoc(true);
        }

        // Merge chats (cloud wins on duplicate ID, preserve offline-only chats)
        const localChats = await loadLocalChats();
        const chatMap = new Map<string, ChatThread>();
        for (const c of localChats) chatMap.set(c.id, c);
        for (const c of cloudChats) chatMap.set(c.id, c);
        const mergedChats = Array.from(chatMap.values()).sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt - a.updatedAt;
        });
        setChats(mergedChats);
        for (const c of cloudChats) await saveLocalChat(c);

        // Merge memories
        const localMems = await loadLocalMemories();
        const memMap = new Map<string, MemoryItem>();
        for (const m of localMems) memMap.set(m.id, m);
        for (const m of cloudMems) memMap.set(m.id, m);
        const mergedMems = Array.from(memMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);
        setMemories(mergedMems);
        for (const m of cloudMems) await saveLocalMemory(m);

        showToast('Nuvem sincronizada com sucesso.');
      } catch (err) {
        console.error('Sync error:', err);
        showToast('Usando cache local (falha ao sincronizar nuvem).');
      } finally {
        setIsSyncing(false);
      }
    },
    [showToast]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser && navigator.onLine) {
        syncWithCloud(currentUser);
      }
    });
    return unsub;
  }, [syncWithCloud]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Conta Google conectada.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível entrar com Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setHasCloudSettingsDoc(false);
    showToast('Sessão Google encerrada.');
  };

  const handleSelectChat = async (chatId: string) => {
    setIsAnonymous(false);
    setActiveChatId(chatId);
    setView('chat');
    setErrorMessage(null);

    const thread = chats.find((c) => c.id === chatId);
    if (thread) setChatMode(thread.mode);

    const localMsgs = await loadLocalMessages(chatId);
    if (localMsgs.length > 0) {
      setMessagesByChat((prev) => ({ ...prev, [chatId]: localMsgs }));
    }
    if (user && isOnline) {
      fetchCloudMessages(user.uid, chatId)
        .then((cloudMsgs) => {
          if (cloudMsgs.length >= localMsgs.length) {
            setMessagesByChat((prev) => ({ ...prev, [chatId]: cloudMsgs }));
            cloudMsgs.forEach((m) => saveLocalMessage(m));
          }
        })
        .catch(() => {});
    }
  };

  const handleNewChat = (mode?: ChatMode) => {
    setIsAnonymous(false);
    setActiveChatId(null);
    setErrorMessage(null);
    setChatMode(mode ?? (deepResearchDefault ? 'research' : 'chat'));
    setView('chat');
  };

  const handleDeleteChat = async (chatId: string) => {
    setChats((prev) => prev.filter((c) => c.id !== chatId));
    setMessagesByChat((prev) => {
      const next = { ...prev };
      delete next[chatId];
      return next;
    });
    if (activeChatId === chatId) setActiveChatId(null);
    await deleteLocalChat(chatId);
    if (user && isOnline) {
      deleteCloudChat(user.uid, chatId).catch(() => {});
    }
    showToast('Conversa removida.');
  };

  const handleDeleteChats = async (chatIds: string[], deletedAll = false) => {
    const uniqueIds = Array.from(new Set(chatIds.filter(Boolean)));
    if (uniqueIds.length === 0) return;
    const idSet = new Set(uniqueIds);

    setChats((prev) => prev.filter((c) => !idSet.has(c.id)));
    setMessagesByChat((prev) => {
      const next = { ...prev };
      for (const id of uniqueIds) delete next[id];
      return next;
    });
    if (activeChatId && idSet.has(activeChatId)) {
      setActiveChatId(null);
    }

    await deleteLocalChatsBatch(uniqueIds);
    if (user && isOnline) {
      await Promise.allSettled(uniqueIds.map((id) => deleteCloudChat(user.uid, id)));
    }

    if (deletedAll) {
      showToast('Todo o histórico foi apagado.');
    } else if (uniqueIds.length === 1) {
      showToast('1 conversa removida.');
    } else {
      showToast(`${uniqueIds.length} conversas removidas.`);
    }
  };

  const handleTogglePin = async (chatId: string) => {
    const target = chats.find((c) => c.id === chatId);
    if (!target) return;
    const updated: ChatThread = { ...target, pinned: !target.pinned, updatedAt: Date.now() };
    setChats((prev) =>
      prev
        .map((c) => (c.id === chatId ? updated : c))
        .sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.updatedAt - a.updatedAt))
    );
    await saveLocalChat(updated);
    if (user && isOnline) {
      updateCloudChatMeta(user.uid, chatId, updated.title, updated.pinned).catch(() => {});
    }
  };

  const handleRenameChat = async (chatId: string, title: string) => {
    const target = chats.find((c) => c.id === chatId);
    if (!target) return;
    const cleanTitle = sanitizeTitle(title);
    const updated: ChatThread = { ...target, title: cleanTitle, updatedAt: Date.now() };
    setChats((prev) => prev.map((c) => (c.id === chatId ? updated : c)));
    await saveLocalChat(updated);
    if (user && isOnline) {
      updateCloudChatMeta(user.uid, chatId, cleanTitle, updated.pinned).catch(() => {});
    }
  };

  const handleAddMemory = useCallback(
    async (
      rawContent: string,
      category: MemoryCategory,
      tags: string[],
      importance: number,
      sourceChatId = ''
    ) => {
      const content = sanitizeMemoryContent(rawContent);
      if (!content) return;
      const now = Date.now();
      const item: MemoryItem = {
        id: createSafeId('mem'),
        ownerId: user?.uid || 'local',
        content,
        category: isMemoryCategory(category) ? category : 'conhecimento',
        tags: sanitizeTags(tags),
        importance: clampImportance(importance),
        sourceChatId,
        createdAt: now,
        updatedAt: now,
      };
      setMemories((prev) => [item, ...prev]);
      await saveLocalMemory(item);
      if (user && isOnline) {
        upsertCloudMemory(user.uid, item, true).catch(() => {});
      }
      showToast('Salvo na memória infinita.');
    },
    [user, isOnline, showToast]
  );

  const handleUpdateMemory = async (
    id: string,
    rawContent: string,
    category: MemoryCategory,
    tags: string[],
    importance: number
  ) => {
    const target = memories.find((m) => m.id === id);
    if (!target) return;
    const updated: MemoryItem = {
      ...target,
      content: sanitizeMemoryContent(rawContent),
      category,
      tags: sanitizeTags(tags),
      importance: clampImportance(importance),
      updatedAt: Date.now(),
    };
    setMemories((prev) => prev.map((m) => (m.id === id ? updated : m)));
    await saveLocalMemory(updated);
    if (user && isOnline) {
      upsertCloudMemory(user.uid, updated, false).catch(() => {});
    }
    showToast('Memória atualizada.');
  };

  const handleDeleteMemory = async (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
    await deleteLocalMemory(id);
    if (user && isOnline) {
      deleteCloudMemory(user.uid, id).catch(() => {});
    }
    showToast('Memória removida.');
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setStreamStage('');
  };

  const handleSendMessage = async (text: string, modeOverride?: ChatMode) => {
    setErrorMessage(null);
    const activeMode = modeOverride ?? chatMode;
    const now = Date.now();
    const ownerId = user?.uid || 'local';

    // Ensure thread exists (unless anonymous ephemeral mode)
    let threadId = activeChatId;
    let isNewThread = false;
    let currentThread: ChatThread | undefined;

    if (!isAnonymous) {
      if (!threadId) {
        isNewThread = true;
        threadId = createSafeId('chat');
        currentThread = {
          id: threadId,
          ownerId,
          title: sanitizeTitle(text),
          mode: activeMode,
          pinned: false,
          messageCount: 1,
          lastMessagePreview: sanitizePreview(text),
          createdAt: now,
          updatedAt: now,
        };
        setChats((prev) => [currentThread!, ...prev]);
        setActiveChatId(threadId);
        await saveLocalChat(currentThread);
        if (user && isOnline) {
          await upsertCloudChat(user.uid, currentThread, true).catch(() => {});
        }
      } else {
        currentThread = chats.find((c) => c.id === threadId);
      }
    }

    const userMsg: ChatMessage = {
      id: createSafeId('msg'),
      ownerId,
      chatId: threadId || 'anonymous',
      role: 'user',
      content: text,
      mode: activeMode,
      sources: [],
      memoryRefs: [],
      createdAt: now,
      offlinePending: !isOnline,
    };

    const priorMessages = isAnonymous
      ? anonMessages
      : threadId
      ? messagesByChat[threadId] || []
      : [];

    if (isAnonymous) {
      setAnonMessages((prev) => [...prev, userMsg]);
    } else if (threadId) {
      setMessagesByChat((prev) => ({
        ...prev,
        [threadId!]: [...(prev[threadId!] || []), userMsg],
      }));
      await saveLocalMessage(userMsg);
      if (user && isOnline) {
        createCloudMessage(user.uid, userMsg).catch(() => {});
      }
    }

    // Gather all locally saved messages when running Deep Local Research across history
    let searchIndexMessages: Record<string, ChatMessage[]> = messagesByChat;
    if (!isAnonymous && (activeMode === 'research' || /pesquis|procur|compar/i.test(text))) {
      const fullIndex: Record<string, ChatMessage[]> = { ...messagesByChat };
      await Promise.all(
        chats.map(async (c) => {
          if (!fullIndex[c.id]) {
            fullIndex[c.id] = await loadLocalMessages(c.id);
          }
        })
      );
      searchIndexMessages = fullIndex;
    }

    // Pure local zero-API, zero-model autonomous engine
    setIsStreaming(true);
    setStreamStage(
      activeMode === 'research'
        ? 'Cruzando memória, histórico e base local...'
        : 'Processando localmente...'
    );

    try {
      const result = runLocalNanoMech({
        query: text,
        mode: activeMode,
        isAnonymous,
        autoMemory,
        memories,
        chats,
        messagesByChat: searchIndexMessages,
        deviceInfo,
      });

      const assistantMsg: ChatMessage = {
        id: createSafeId('msg'),
        ownerId,
        chatId: threadId || 'anonymous',
        role: 'assistant',
        content: result.content,
        mode: activeMode,
        sources: result.sources,
        memoryRefs: result.memoryRefs,
        createdAt: Date.now(),
      };

      if (isAnonymous) {
        setAnonMessages((prev) => [...prev, assistantMsg]);
      } else if (threadId) {
        setMessagesByChat((prev) => ({
          ...prev,
          [threadId!]: [...(prev[threadId!] || []), assistantMsg],
        }));
        await saveLocalMessage(assistantMsg);
        if (user && isOnline) {
          createCloudMessage(user.uid, assistantMsg).catch(() => {});
        }
        const updatedThread: ChatThread = {
          id: threadId,
          ownerId,
          title: currentThread?.title || sanitizeTitle(text),
          mode: activeMode,
          pinned: currentThread?.pinned || false,
          messageCount: priorMessages.length + 2,
          lastMessagePreview: sanitizePreview(assistantMsg.content),
          createdAt: currentThread?.createdAt || now,
          updatedAt: Date.now(),
        };
        setChats((prev) =>
          [updatedThread, ...prev.filter((c) => c.id !== threadId)].sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return b.updatedAt - a.updatedAt;
          })
        );
        await saveLocalChat(updatedThread);
        if (user && isOnline) {
          upsertCloudChat(user.uid, updatedThread, isNewThread && !currentThread).catch(() => {});
        }

        // Local deterministic memory capture (zero API)
        if (result.extractedMemories.length > 0) {
          for (const mem of result.extractedMemories) {
            if (!isDuplicateMemory(mem.content, memories)) {
              await handleAddMemory(mem.content, mem.category, mem.tags, mem.importance, threadId);
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro interno ao processar localmente.';
      setErrorMessage(msg);
    } finally {
      setIsStreaming(false);
      setStreamStage('');
      abortRef.current = null;
    }
  };

  const handleExportVault = async () => {
    const json = await exportLocalVaultJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nano-mech-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado.');
  };

  const handleClearVault = async () => {
    await clearAllLocalVault();
    setChats([]);
    setMessagesByChat({});
    setMemories([]);
    setActiveChatId(null);
    setAnonMessages([]);
    showToast('Cofre local limpo.');
  };

  const activeMessages = isAnonymous
    ? anonMessages
    : activeChatId
    ? messagesByChat[activeChatId] || []
    : [];

  const activeChatTitle = isAnonymous
    ? 'Sessão anônima'
    : activeChatId
    ? chats.find((c) => c.id === activeChatId)?.title || 'Conversa'
    : view === 'chat'
    ? 'Nova conversa'
    : view === 'memory'
    ? 'Memória'
    : view === 'anonymous'
    ? 'Anônimo'
    : 'Configurações';

  if (!authReady) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-[var(--nm-bg)] text-[var(--nm-muted)] text-sm">
        Carregando Nano Mech...
      </div>
    );
  }

  return (
    <div
      data-device-profile={deviceProfile}
      className="h-[100dvh] flex justify-center overflow-hidden bg-[var(--nm-bg)] text-[var(--nm-text)]"
    >
      <div
        className={`h-full flex overflow-hidden w-full ${
          deviceProfile === 'mobile'
            ? 'max-w-[430px] border-x border-[var(--nm-border)]'
            : ''
        }`}
      >
      {/* Sidebar (desktop permanent + mobile drawer) */}
      <Sidebar
        view={view}
        onSelectView={(v) => setView(v)}
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onDeleteChats={handleDeleteChats}
        onTogglePin={handleTogglePin}
        onRenameChat={handleRenameChat}
        memoryCount={memories.length}
        user={user}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Compact Top Bar */}
        <header className="h-14 shrink-0 border-b border-[var(--nm-border)] bg-[var(--nm-surface)] px-3 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Abrir histórico e menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--nm-surface-alt)] shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-semibold text-sm md:text-base truncate">
              {activeChatTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-500 whitespace-nowrap shrink-0">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline</span>
              </span>
            )}
            <button
              type="button"
              aria-label="Nova conversa"
              onClick={() => handleNewChat('chat')}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--nm-surface-alt)] shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 min-h-0 overflow-hidden pb-16 lg:pb-0">
          {view === 'chat' && (
            <ChatView
              messages={activeMessages}
              mode={chatMode}
              onModeChange={setChatMode}
              isAnonymous={isAnonymous}
              onToggleAnonymous={() => {
                setIsAnonymous((prev) => {
                  const next = !prev;
                  if (next) setAnonMessages([]);
                  return next;
                });
                setErrorMessage(null);
              }}
              isStreaming={isStreaming}
              streamStage={streamStage}
              errorMessage={errorMessage}
              onSend={handleSendMessage}
              onStop={handleStopStreaming}
              isOnline={isOnline}
              effectiveEco={deviceInfo.effectiveEco}
              memories={memories}
              onOpenMemory={() => setView('memory')}
              onSaveMemoryFromMessage={(snippet) => handleAddMemory(snippet, 'conhecimento', ['chat'], 3, activeChatId || '')}
            />
          )}

          {view === 'memory' && (
            <MemoryView
              memories={memories}
              onAddMemory={(c, cat, tags, imp) => handleAddMemory(c, cat, tags, imp, '')}
              onUpdateMemory={handleUpdateMemory}
              onDeleteMemory={handleDeleteMemory}
              isCloudConnected={Boolean(user && isOnline)}
            />
          )}

          {view === 'anonymous' && (
            <AnonymousView
              deviceInfo={deviceInfo}
              onStartAnonymousChat={() => {
                setIsAnonymous(true);
                setAnonMessages([]);
                setView('chat');
              }}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              user={user}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSyncNow={() => user && syncWithCloud(user)}
              isSyncing={isSyncing}
              isOnline={isOnline}
              theme={theme}
              onThemeChange={(m) => {
                setTheme(m);
                persistSettings({ theme: m });
              }}
              batteryMode={batteryMode}
              onBatteryModeChange={(m) => {
                setBatteryMode(m);
                persistSettings({ batteryMode: m });
              }}
              deviceProfile={deviceProfile}
              onDeviceProfileChange={(p) => {
                setDeviceProfile(p);
                persistSettings({ deviceProfile: p });
              }}
              autoMemory={autoMemory}
              onAutoMemoryChange={(v) => {
                setAutoMemory(v);
                persistSettings({ autoMemory: v });
              }}
              deepResearchDefault={deepResearchDefault}
              onDeepResearchDefaultChange={(v) => {
                setDeepResearchDefault(v);
                persistSettings({ deepResearchDefault: v });
              }}
              deviceInfo={deviceInfo}
              memoryCount={memories.length}
              chatCount={chats.length}
              onExportVault={handleExportVault}
              onClearVault={handleClearVault}
              authError={authError}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar (Thumb zone, compact 56-64px to stay under 15% cap with top bar) */}
        <nav
          aria-label="Navegação inferior"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe border-t border-[var(--nm-border)] bg-[var(--nm-surface)] grid grid-cols-4 items-center"
        >
          {([
            { id: 'chat', label: 'Chat', icon: MessageSquare },
            { id: 'memory', label: 'Memória', icon: Brain },
            { id: 'anonymous', label: 'Anônimo', icon: Shield },
            { id: 'settings', label: 'Ajustes', icon: Settings },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active ? 'text-[var(--nm-accent)]' : 'text-[var(--nm-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Subtle transient toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 right-4 z-50 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface)] px-4 py-2.5 text-xs font-medium text-[var(--nm-text)]"
        >
          {toast}
        </div>
      )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
