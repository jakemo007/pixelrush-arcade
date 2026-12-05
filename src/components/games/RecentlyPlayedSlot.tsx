import { RecentlyPlayed } from './RecentlyPlayed';
import type { ShelfGame } from './shelf-data';
import styles from './RecentlyPlayed.module.css';

// Runs while the page is parsed, before the first paint of this spot. If this browser already has a stored list, the
// slot reserves the row's height right away, so the row filling in after hydration does not push the page down.
// First-time visitors, blocked storage and damaged values reserve nothing.
const RESERVE_SCRIPT = `try{var r=localStorage.getItem('pixelrush:v1:recent'),a=r&&JSON.parse(r);if(Array.isArray(a)&&a.length>0)document.currentScript.parentElement.setAttribute('data-reserve','')}catch(e){}`;

interface Props {
  games: readonly ShelfGame[];
  headingLevel?: 'h2' | 'h3';
}

export function RecentlyPlayedSlot({ games, headingLevel }: Props) {
  return (
    <div className={styles.slot} data-recent-slot="">
      <script dangerouslySetInnerHTML={{ __html: RESERVE_SCRIPT }} />
      <RecentlyPlayed games={games} headingLevel={headingLevel} />
    </div>
  );
}
