import { describe, expect, it } from 'vitest';
import { GAMES, GAME_IDS } from '@/config/games';
import { toShelfGames } from '@/components/games/shelf-data';
import {
  clearRecent,
  loadRecent,
  parseRecent,
  readRecentRaw,
  recordPlayed,
  RECENT_KEY,
  RECENT_LIMIT,
  sanitizeRecent,
} from '@/lib/storage/recent-games';
import { STORAGE_PREFIX } from '@/lib/storage/safe-storage';
import { MemoryStore, ThrowingStore } from './helpers';

describe('recently played storage', () => {
  it('uses the shared pixelrush:v1: key prefix', () => {
    expect(RECENT_KEY).toBe(`${STORAGE_PREFIX}recent`);
    expect(RECENT_KEY).toBe('pixelrush:v1:recent');
  });

  it('starts empty', () => {
    const store = new MemoryStore();
    expect(loadRecent(store)).toEqual([]);
    expect(readRecentRaw(store)).toBe('');
  });

  it('adds a game to the front', () => {
    const store = new MemoryStore();
    recordPlayed('sudoku', undefined, store);
    recordPlayed('snake', undefined, store);
    expect(loadRecent(store).map((e) => e.id)).toEqual(['snake', 'sudoku']);
  });

  it('moves a repeated game to the front without a duplicate', () => {
    const store = new MemoryStore();
    recordPlayed('sudoku', undefined, store);
    recordPlayed('snake', undefined, store);
    recordPlayed('sudoku', undefined, store);
    expect(loadRecent(store).map((e) => e.id)).toEqual(['sudoku', 'snake']);
  });

  it('keeps only the last four distinct games', () => {
    const store = new MemoryStore();
    const ids = GAME_IDS.slice(0, 6);
    for (const id of ids) recordPlayed(id, undefined, store);
    const list = loadRecent(store);
    expect(list).toHaveLength(RECENT_LIMIT);
    expect(list.map((e) => e.id)).toEqual([ids[5], ids[4], ids[3], ids[2]]);
  });

  it('returns the new list from recordPlayed', () => {
    const store = new MemoryStore();
    expect(recordPlayed('snake', undefined, store)).toEqual([{ id: 'snake' }]);
  });

  it('keeps the variant and replaces it when the same game is played in another mode', () => {
    const store = new MemoryStore();
    recordPlayed('sudoku', 'hard', store);
    expect(loadRecent(store)).toEqual([{ id: 'sudoku', variant: 'hard' }]);
    recordPlayed('sudoku', 'easy', store);
    expect(loadRecent(store)).toEqual([{ id: 'sudoku', variant: 'easy' }]);
  });

  it('drops an invalid variant but keeps the game', () => {
    const store = new MemoryStore();
    recordPlayed('sudoku', 'NOT A VARIANT!', store);
    recordPlayed('snake', '', store);
    expect(loadRecent(store)).toEqual([{ id: 'snake' }, { id: 'sudoku' }]);
  });

  it('never throws on corrupt stored values and always gives a clean list', () => {
    for (const raw of ['not json', '{}', '[1,2]', '[{"id":"nope"}]', 'null', '"x"', '[null,[],true]', '{"id":"snake"}']) {
      expect(() => parseRecent(raw)).not.toThrow();
      expect(parseRecent(raw)).toEqual([]);
    }
  });

  it('caps an oversized stored array at the limit', () => {
    const many = Array.from({ length: 50 }, (_, i) => ({ id: GAME_IDS[i % GAME_IDS.length] }));
    const list = parseRecent(JSON.stringify(many));
    expect(list.length).toBeLessThanOrEqual(RECENT_LIMIT);
    expect(new Set(list.map((e) => e.id)).size).toBe(list.length);
  });

  it('ignores extra fields on items', () => {
    const list = sanitizeRecent([{ id: 'snake', variant: 'hard', playedAt: 1, evil: '<script>' }]);
    expect(list).toEqual([{ id: 'snake', variant: 'hard' }]);
  });

  it('keeps the good items when some are bad', () => {
    const list = sanitizeRecent([{ id: 'nope' }, { id: 'snake', variant: 7 }, 5, { id: 'sudoku' }]);
    expect(list).toEqual([{ id: 'snake' }, { id: 'sudoku' }]);
  });

  it('removes duplicates found in stored data', () => {
    const list = sanitizeRecent([{ id: 'snake' }, { id: 'sudoku' }, { id: 'snake', variant: 'hard' }]);
    expect(list.map((e) => e.id)).toEqual(['snake', 'sudoku']);
  });

  it('recovers from a corrupt value when a game is played', () => {
    const store = new MemoryStore();
    store.setItem(RECENT_KEY, '{"x":1}');
    expect(recordPlayed('snake', undefined, store)).toEqual([{ id: 'snake' }]);
  });

  it('does not throw and returns nothing when storage is blocked or missing', () => {
    expect(() => recordPlayed('snake', undefined, new ThrowingStore())).not.toThrow();
    expect(recordPlayed('snake', undefined, new ThrowingStore())).toEqual([]);
    expect(recordPlayed('snake', undefined, null)).toEqual([]);
    expect(loadRecent(new ThrowingStore())).toEqual([]);
    expect(readRecentRaw(new ThrowingStore())).toBe('');
    expect(() => clearRecent(new ThrowingStore())).not.toThrow();
    expect(() => clearRecent(null)).not.toThrow();
  });

  it('clears the list', () => {
    const store = new MemoryStore();
    recordPlayed('snake', undefined, store);
    clearRecent(store);
    expect(store.getItem(RECENT_KEY)).toBeNull();
    expect(loadRecent(store)).toEqual([]);
  });

  it('only writes its own key', () => {
    const store = new MemoryStore();
    recordPlayed('snake', 'hard', store);
    expect([...store.data.keys()]).toEqual([RECENT_KEY]);
  });
});

describe('shelf data', () => {
  const shelf = toShelfGames();

  it('has one entry per game with a valid link and category', () => {
    expect(shelf).toHaveLength(GAMES.length);
    for (const game of shelf) {
      expect(game.href).toBe(`/games/${game.id}/`);
      expect(game.categoryName.length).toBeGreaterThan(0);
      expect(game.name.length).toBeGreaterThan(0);
    }
  });

  it('has a best config exactly for games that keep a best', () => {
    for (const info of GAMES) {
      const entry = shelf.find((s) => s.id === info.id)!;
      expect(entry.best === null).toBe(info.best === null);
    }
  });

  it('is plain data that survives JSON (so it can cross to a client component)', () => {
    expect(JSON.parse(JSON.stringify(shelf))).toEqual(shelf);
  });

  it('carries variants only for games that have them, with the default first', () => {
    for (const info of GAMES) {
      const entry = shelf.find((s) => s.id === info.id)!;
      if (entry.variants) expect(entry.defaultVariant).toBe(entry.variants[0]!.id);
      else expect(entry.defaultVariant).toBeUndefined();
    }
  });
});
