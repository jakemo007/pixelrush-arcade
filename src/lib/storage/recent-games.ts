import { isGameId, type GameId } from '@/config/games';
import { isValidVariant } from './high-scores';
import { getBrowserStorage, isPlainObject, storageKey, writeJson, type KeyValueStore } from './safe-storage';

export const RECENT_KEY = storageKey('recent');
export const RECENT_LIMIT = 4;

export interface RecentEntry {
  id: GameId;
  variant?: string;
}

/** Lenient: keeps the good items, drops the rest, removes duplicates and caps the list. Never throws. */
export function sanitizeRecent(value: unknown): RecentEntry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const entries: RecentEntry[] = [];
  for (const item of value) {
    if (entries.length >= RECENT_LIMIT) break;
    if (!isPlainObject(item) || !isGameId(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    entries.push(isValidVariant(item.variant) ? { id: item.id, variant: item.variant } : { id: item.id });
  }
  return entries;
}

/** The raw stored string, or '' when there is nothing (or storage is blocked). Used as the stable snapshot for useLocalValue. */
export function readRecentRaw(store: KeyValueStore | null = getBrowserStorage()): string {
  if (!store) return '';
  try {
    return store.getItem(RECENT_KEY) ?? '';
  } catch {
    return '';
  }
}

export function parseRecent(raw: string): RecentEntry[] {
  if (!raw) return [];
  try {
    return sanitizeRecent(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function loadRecent(store: KeyValueStore | null = getBrowserStorage()): RecentEntry[] {
  return parseRecent(readRecentRaw(store));
}

/** Moves (or adds) the game to the front. Returns the new list, or [] when nothing could be stored. Never throws. */
export function recordPlayed(gameId: GameId, variant?: string, store: KeyValueStore | null = getBrowserStorage()): RecentEntry[] {
  if (!store || !isGameId(gameId)) return [];
  const entry: RecentEntry = isValidVariant(variant) ? { id: gameId, variant } : { id: gameId };
  const next = [entry, ...loadRecent(store).filter((item) => item.id !== gameId)].slice(0, RECENT_LIMIT);
  return writeJson(store, RECENT_KEY, next) ? next : [];
}

export function clearRecent(store: KeyValueStore | null = getBrowserStorage()): void {
  if (!store) return;
  try {
    store.removeItem(RECENT_KEY);
  } catch {
  }
}
