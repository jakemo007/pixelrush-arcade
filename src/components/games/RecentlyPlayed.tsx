'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo } from 'react';
import { clearRecent, parseRecent, readRecentRaw } from '@/lib/storage/recent-games';
import { notifyLocalChange, useLocalValue } from '@/lib/storage/use-local-value';
import { PersonalBestBadge } from './PersonalBestBadge';
import type { ShelfGame } from './shelf-data';
import styles from './RecentlyPlayed.module.css';

interface Props {
  games: readonly ShelfGame[];
  headingLevel?: 'h2' | 'h3';
}

/** "Continue playing": the last few games this browser started. Renders nothing at all until there is something to show. */
export function RecentlyPlayed({ games, headingLevel = 'h2' }: Props) {
  const Heading = headingLevel;
  const headingId = useId();
  const raw = useLocalValue(readRecentRaw, '');
  const entries = useMemo(() => parseRecent(raw), [raw]);
  const byId = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);

  const tiles = entries.flatMap((entry) => {
    const game = byId.get(entry.id);
    if (!game) return [];
    const known = game.variants?.find((v) => v.id === entry.variant);
    const variant = known ? known.id : game.defaultVariant;
    const variantLabel = known?.label ?? game.variants?.find((v) => v.id === variant)?.label;
    return [{ game, variant, variantLabel }];
  });

  const empty = tiles.length === 0;
  useEffect(() => {
    // Nothing to show after all (damaged value, or the list was just cleared): give back the space the slot reserved.
    // Reads storage directly, because during hydration `raw` is still the empty server value.
    if (parseRecent(readRecentRaw()).some((entry) => byId.has(entry.id))) return;
    document.querySelectorAll('[data-recent-slot][data-reserve]').forEach((el) => el.removeAttribute('data-reserve'));
  }, [raw, byId]);

  if (empty) return null;

  const clear = () => {
    document.querySelector<HTMLElement>('[data-catalogue-search]')?.focus();
    clearRecent();
    notifyLocalChange();
  };

  return (
    <section className={styles.shelf} aria-labelledby={headingId} data-recent-shelf="">
      <div className={styles.header}>
        <div>
          <Heading id={headingId} className={styles.title}>
            Continue playing
          </Heading>
          <p className={styles.note}>Stored only in this browser.</p>
        </div>
        <button type="button" className={`btn btn-ghost btn-sm ${styles.clear}`} onClick={clear} aria-label="Clear recently played">
          Clear
        </button>
      </div>
      <ul className={styles.list}>
        {tiles.map(({ game, variant, variantLabel }) => (
          <li key={game.id} className={styles.item} data-recent-game={game.id}>
            <Link href={game.href} className={`${styles.tile} ${styles[game.accent]}`}>
              <span className={styles.category}>{game.categoryName}</span>
              <span className={styles.name}>{game.name}</span>
              <span className={styles.best}>
                {game.best && <PersonalBestBadge gameId={game.id} best={game.best} variant={variant} variantLabel={variantLabel} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
