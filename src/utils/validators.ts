import type { ChatMode, MemoryCategory, BatteryMode, DeviceProfile, ThemeMode } from '../types/nanoMech';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export const LIMITS = {
  ID_MAX: 128,
  TITLE_MAX: 160,
  PREVIEW_MAX: 240,
  MESSAGE_MAX: 60000,
  MEMORY_CONTENT_MAX: 4000,
  MEMORY_TAGS_MAX: 10,
  TAG_MAX: 32,
  SOURCES_MAX: 20,
  MEMORY_REFS_MAX: 20,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 200,
} as const;

export function isValidEntityId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= LIMITS.ID_MAX && ID_PATTERN.test(id);
}

export function sanitizeTitle(input: string): string {
  const clean = input.trim().replace(/\s+/g, ' ');
  if (!clean) return 'Nova conversa';
  return clean.slice(0, LIMITS.TITLE_MAX);
}

export function sanitizePreview(input: string): string {
  return input.trim().replace(/\s+/g, ' ').slice(0, LIMITS.PREVIEW_MAX);
}

export function sanitizeMemoryContent(input: string): string {
  return input.trim().slice(0, LIMITS.MEMORY_CONTENT_MAX);
}

export function sanitizeTags(tags: string[]): string[] {
  const unique = new Set<string>();
  for (const tag of tags) {
    const clean = tag.trim().toLowerCase().slice(0, LIMITS.TAG_MAX);
    if (clean) unique.add(clean);
    if (unique.size >= LIMITS.MEMORY_TAGS_MAX) break;
  }
  return Array.from(unique);
}

export function clampImportance(value: number): number {
  if (!Number.isFinite(value)) return 3;
  return Math.max(1, Math.min(5, Math.round(value)));
}

export function isChatMode(value: unknown): value is ChatMode {
  return value === 'chat' || value === 'research';
}

export function isMemoryCategory(value: unknown): value is MemoryCategory {
  return (
    value === 'preferencia' ||
    value === 'fato' ||
    value === 'projeto' ||
    value === 'contato' ||
    value === 'conhecimento'
  );
}

export function isBatteryMode(value: unknown): value is BatteryMode {
  return value === 'auto' || value === 'eco' || value === 'performance';
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'dark' || value === 'light';
}

export function isDeviceProfile(value: unknown): value is DeviceProfile {
  return value === 'auto' || value === 'mobile' || value === 'desktop';
}
