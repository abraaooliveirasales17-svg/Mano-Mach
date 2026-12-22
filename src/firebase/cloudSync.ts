import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './config';
import type { ChatMessage, ChatThread, MemoryItem, UserSettings } from '../types/nanoMech';
import {
  clampImportance,
  LIMITS,
  sanitizeMemoryContent,
  sanitizePreview,
  sanitizeTags,
  sanitizeTitle,
} from '../utils/validators';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function fetchCloudSettings(uid: string): Promise<UserSettings | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      displayName: String(d.displayName ?? ''),
      email: String(d.email ?? ''),
      batteryMode: d.batteryMode,
      theme: d.theme,
      deviceProfile: d.deviceProfile,
      autoMemory: Boolean(d.autoMemory),
      deepResearchDefault: Boolean(d.deepResearchDefault),
      createdAt: toMillis(d.createdAt),
      updatedAt: toMillis(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudSettings(uid: string, settings: UserSettings, exists: boolean): Promise<void> {
  const path = `users/${uid}`;
  try {
    if (!exists) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName: settings.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        email: settings.email.slice(0, LIMITS.EMAIL_MAX),
        batteryMode: settings.batteryMode,
        theme: settings.theme,
        deviceProfile: settings.deviceProfile,
        autoMemory: settings.autoMemory,
        deepResearchDefault: settings.deepResearchDefault,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        displayName: settings.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        email: settings.email.slice(0, LIMITS.EMAIL_MAX),
        batteryMode: settings.batteryMode,
        theme: settings.theme,
        deviceProfile: settings.deviceProfile,
        autoMemory: settings.autoMemory,
        deepResearchDefault: settings.deepResearchDefault,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCloudChats(uid: string): Promise<ChatThread[]> {
  const path = `users/${uid}/chats`;
  try {
    const q = query(
      collection(db, 'users', uid, 'chats'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId),
        title: String(d.title),
        mode: d.mode === 'research' ? 'research' : 'chat',
        pinned: Boolean(d.pinned),
        messageCount: Number(d.messageCount ?? 0),
        lastMessagePreview: String(d.lastMessagePreview ?? ''),
        createdAt: toMillis(d.createdAt),
        updatedAt: toMillis(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCloudChat(uid: string, chat: ChatThread, isNew: boolean): Promise<void> {
  const path = `users/${uid}/chats/${chat.id}`;
  try {
    const ref = doc(db, 'users', uid, 'chats', chat.id);
    if (isNew) {
      await setDoc(ref, {
        id: chat.id,
        ownerId: uid,
        title: sanitizeTitle(chat.title),
        mode: chat.mode,
        pinned: Boolean(chat.pinned),
        messageCount: Math.max(0, Math.min(10000, Math.floor(chat.messageCount))),
        lastMessagePreview: sanitizePreview(chat.lastMessagePreview),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: sanitizeTitle(chat.title),
        mode: chat.mode,
        messageCount: Math.max(0, Math.min(10000, Math.floor(chat.messageCount))),
        lastMessagePreview: sanitizePreview(chat.lastMessagePreview),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updateCloudChatMeta(uid: string, chatId: string, title: string, pinned: boolean): Promise<void> {
  const path = `users/${uid}/chats/${chatId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'chats', chatId), {
      title: sanitizeTitle(title),
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudChat(uid: string, chatId: string): Promise<void> {
  const path = `users/${uid}/chats/${chatId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'chats', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCloudMessages(uid: string, chatId: string): Promise<ChatMessage[]> {
  const path = `users/${uid}/chats/${chatId}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'chats', chatId, 'messages'),
      where('ownerId', '==', uid),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'asc'),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId),
        chatId: String(d.chatId),
        role: d.role === 'assistant' ? 'assistant' : 'user',
        content: String(d.content),
        mode: d.mode === 'research' ? 'research' : 'chat',
        sources: Array.isArray(d.sources) ? d.sources : [],
        memoryRefs: Array.isArray(d.memoryRefs) ? d.memoryRefs : [],
        createdAt: toMillis(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudMessage(uid: string, msg: ChatMessage): Promise<void> {
  const path = `users/${uid}/chats/${msg.chatId}/messages/${msg.id}`;
  try {
    const ref = doc(db, 'users', uid, 'chats', msg.chatId, 'messages', msg.id);
    await setDoc(ref, {
      id: msg.id,
      ownerId: uid,
      chatId: msg.chatId,
      role: msg.role,
      content: msg.content.slice(0, LIMITS.MESSAGE_MAX),
      mode: msg.mode,
      sources: msg.sources.slice(0, LIMITS.SOURCES_MAX).map((s) => ({
        url: s.url.slice(0, 500),
        title: (s.title ?? '').slice(0, 200),
      })),
      memoryRefs: msg.memoryRefs.slice(0, LIMITS.MEMORY_REFS_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCloudMemories(uid: string): Promise<MemoryItem[]> {
  const path = `users/${uid}/memories`;
  try {
    const q = query(
      collection(db, 'users', uid, 'memories'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: String(d.ownerId),
        content: String(d.content),
        category: d.category,
        tags: Array.isArray(d.tags) ? d.tags : [],
        importance: Number(d.importance ?? 3),
        sourceChatId: String(d.sourceChatId ?? ''),
        createdAt: toMillis(d.createdAt),
        updatedAt: toMillis(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCloudMemory(uid: string, item: MemoryItem, isNew: boolean): Promise<void> {
  const path = `users/${uid}/memories/${item.id}`;
  try {
    const ref = doc(db, 'users', uid, 'memories', item.id);
    if (isNew) {
      await setDoc(ref, {
        id: item.id,
        ownerId: uid,
        content: sanitizeMemoryContent(item.content),
        category: item.category,
        tags: sanitizeTags(item.tags),
        importance: clampImportance(item.importance),
        sourceChatId: item.sourceChatId.slice(0, LIMITS.ID_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        content: sanitizeMemoryContent(item.content),
        category: item.category,
        tags: sanitizeTags(item.tags),
        importance: clampImportance(item.importance),
        sourceChatId: item.sourceChatId.slice(0, LIMITS.ID_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudMemory(uid: string, memoryId: string): Promise<void> {
  const path = `users/${uid}/memories/${memoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'memories', memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
