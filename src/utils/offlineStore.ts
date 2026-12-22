import type {
  ChatThread,
  ChatMessage,
  MemoryItem,
  UserSettings,
  OfflineQueuedPrompt,
} from '../types/nanoMech';

const DB_NAME = 'nano_mech_vault_v1';
const DB_VERSION = 1;

const STORE_CHATS = 'chats';
const STORE_MESSAGES = 'messages';
const STORE_MEMORIES = 'memories';
const STORE_META = 'meta';

const LS_FALLBACK_KEYS = {
  chats: 'nm_chats_v1',
  messages: 'nm_messages_v1',
  memories: 'nm_memories_v1',
  settings: 'nm_settings_v1',
  queue: 'nm_offline_queue_v1',
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CHATS)) {
          db.createObjectStore(STORE_CHATS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_MESSAGES)) {
          const msgStore = db.createObjectStore(STORE_MESSAGES, { keyPath: 'id' });
          msgStore.createIndex('chatId', 'chatId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_MEMORIES)) {
          db.createObjectStore(STORE_MEMORIES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function readLs<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLs<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota full or unavailable
  }
}

export async function loadLocalChats(): Promise<ChatThread[]> {
  const db = await openDb();
  if (!db) return readLs<ChatThread[]>(LS_FALLBACK_KEYS.chats, []);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHATS, 'readonly');
      const req = tx.objectStore(STORE_CHATS).getAll();
      req.onsuccess = () => {
        const list = (req.result as ChatThread[]) || [];
        list.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt - a.updatedAt;
        });
        resolve(list);
      };
      req.onerror = () => resolve(readLs<ChatThread[]>(LS_FALLBACK_KEYS.chats, []));
    } catch {
      resolve([]);
    }
  });
}

export async function saveLocalChat(chat: ChatThread): Promise<void> {
  const { messages: _omit, ...header } = chat;
  const db = await openDb();
  if (!db) {
    const all = readLs<ChatThread[]>(LS_FALLBACK_KEYS.chats, []);
    const next = [header, ...all.filter((c) => c.id !== header.id)];
    writeLs(LS_FALLBACK_KEYS.chats, next);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHATS, 'readwrite');
      tx.objectStore(STORE_CHATS).put(header);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteLocalChat(chatId: string): Promise<void> {
  return deleteLocalChatsBatch([chatId]);
}

export async function deleteLocalChatsBatch(chatIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(chatIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;
  const idSet = new Set(uniqueIds);

  const db = await openDb();
  if (!db) {
    const all = readLs<ChatThread[]>(LS_FALLBACK_KEYS.chats, []);
    writeLs(LS_FALLBACK_KEYS.chats, all.filter((c) => !idSet.has(c.id)));
    const msgs = readLs<ChatMessage[]>(LS_FALLBACK_KEYS.messages, []);
    writeLs(LS_FALLBACK_KEYS.messages, msgs.filter((m) => !idSet.has(m.chatId)));
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_CHATS, STORE_MESSAGES], 'readwrite');
      const chatStore = tx.objectStore(STORE_CHATS);
      const msgStore = tx.objectStore(STORE_MESSAGES);
      const idx = msgStore.index('chatId');
      for (const chatId of uniqueIds) {
        chatStore.delete(chatId);
        const req = idx.getAllKeys(chatId);
        req.onsuccess = () => {
          for (const k of req.result || []) {
            msgStore.delete(k);
          }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadLocalMessages(chatId: string): Promise<ChatMessage[]> {
  const db = await openDb();
  if (!db) {
    return readLs<ChatMessage[]>(LS_FALLBACK_KEYS.messages, [])
      .filter((m) => m.chatId === chatId)
      .sort((a, b) => a.createdAt - b.createdAt);
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MESSAGES, 'readonly');
      const idx = tx.objectStore(STORE_MESSAGES).index('chatId');
      const req = idx.getAll(chatId);
      req.onsuccess = () => {
        const list = (req.result as ChatMessage[]) || [];
        list.sort((a, b) => a.createdAt - b.createdAt);
        resolve(list);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveLocalMessage(message: ChatMessage): Promise<void> {
  const db = await openDb();
  if (!db) {
    const all = readLs<ChatMessage[]>(LS_FALLBACK_KEYS.messages, []);
    const next = [...all.filter((m) => m.id !== message.id), message];
    writeLs(LS_FALLBACK_KEYS.messages, next);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MESSAGES, 'readwrite');
      tx.objectStore(STORE_MESSAGES).put(message);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadLocalMemories(): Promise<MemoryItem[]> {
  const db = await openDb();
  if (!db) return readLs<MemoryItem[]>(LS_FALLBACK_KEYS.memories, []);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MEMORIES, 'readonly');
      const req = tx.objectStore(STORE_MEMORIES).getAll();
      req.onsuccess = () => {
        const list = (req.result as MemoryItem[]) || [];
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(list);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveLocalMemory(item: MemoryItem): Promise<void> {
  const db = await openDb();
  if (!db) {
    const all = readLs<MemoryItem[]>(LS_FALLBACK_KEYS.memories, []);
    writeLs(LS_FALLBACK_KEYS.memories, [item, ...all.filter((m) => m.id !== item.id)]);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MEMORIES, 'readwrite');
      tx.objectStore(STORE_MEMORIES).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteLocalMemory(memoryId: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    const all = readLs<MemoryItem[]>(LS_FALLBACK_KEYS.memories, []);
    writeLs(LS_FALLBACK_KEYS.memories, all.filter((m) => m.id !== memoryId));
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MEMORIES, 'readwrite');
      tx.objectStore(STORE_MEMORIES).delete(memoryId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function loadLocalSettings(): Partial<UserSettings> {
  return readLs<Partial<UserSettings>>(LS_FALLBACK_KEYS.settings, {});
}

export function saveLocalSettings(settings: Partial<UserSettings>): void {
  writeLs(LS_FALLBACK_KEYS.settings, settings);
}

export function loadOfflineQueue(): OfflineQueuedPrompt[] {
  return readLs<OfflineQueuedPrompt[]>(LS_FALLBACK_KEYS.queue, []);
}

export function saveOfflineQueue(queue: OfflineQueuedPrompt[]): void {
  writeLs(LS_FALLBACK_KEYS.queue, queue.slice(-50));
}

export async function clearAllLocalVault(): Promise<void> {
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_CHATS, STORE_MESSAGES, STORE_MEMORIES, STORE_META], 'readwrite');
        tx.objectStore(STORE_CHATS).clear();
        tx.objectStore(STORE_MESSAGES).clear();
        tx.objectStore(STORE_MEMORIES).clear();
        tx.objectStore(STORE_META).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  Object.values(LS_FALLBACK_KEYS).forEach((k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export async function exportLocalVaultJson(): Promise<string> {
  const [chats, memories] = await Promise.all([loadLocalChats(), loadLocalMemories()]);
  const fullChats = await Promise.all(
    chats.map(async (chat) => ({
      ...chat,
      messages: await loadLocalMessages(chat.id),
    }))
  );
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Nano Mech',
      settings: loadLocalSettings(),
      chats: fullChats,
      memories,
    },
    null,
    2
  );
}
