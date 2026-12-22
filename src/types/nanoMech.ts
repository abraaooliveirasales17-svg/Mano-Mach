export type AppView = 'chat' | 'memory' | 'anonymous' | 'settings';
export type ChatMode = 'chat' | 'research';
export type BatteryMode = 'auto' | 'eco' | 'performance';
export type ThemeMode = 'dark' | 'light';
export type DeviceProfile = 'auto' | 'mobile' | 'desktop';
export type MemoryCategory = 'preferencia' | 'fato' | 'projeto' | 'contato' | 'conhecimento';

export interface SourceCitation {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  chatId: string;
  role: 'user' | 'assistant';
  content: string;
  mode: ChatMode;
  sources: SourceCitation[];
  memoryRefs: string[];
  createdAt: number;
  offlinePending?: boolean;
}

export interface ChatThread {
  id: string;
  ownerId: string;
  title: string;
  mode: ChatMode;
  pinned: boolean;
  messageCount: number;
  lastMessagePreview: string;
  createdAt: number;
  updatedAt: number;
  messages?: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  ownerId: string;
  content: string;
  category: MemoryCategory;
  tags: string[];
  importance: number; // 1..5
  sourceChatId: string;
  createdAt: number;
  updatedAt: number;
  embedding?: number[];
}

export interface UserSettings {
  uid: string;
  displayName: string;
  email: string;
  batteryMode: BatteryMode;
  theme: ThemeMode;
  deviceProfile: DeviceProfile;
  autoMemory: boolean;
  deepResearchDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface DeviceInfo {
  isMobile: boolean;
  osLabel: string;
  browserLabel: string;
  batteryLevel: number | null;
  isCharging: boolean | null;
  effectiveEco: boolean;
  memoryGb: number | null;
  cores: number | null;
}

export interface OfflineQueuedPrompt {
  id: string;
  chatId: string;
  content: string;
  mode: ChatMode;
  createdAt: number;
}
