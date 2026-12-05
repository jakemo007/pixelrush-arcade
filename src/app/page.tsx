import Image from 'next/image';
import Link from 'next/link';
import { CatalogueProvider, CatalogueResults, CatalogueSearch, CategoryChips, HideWhileSearching } from '@/components/catalogue/CatalogueFilter';
import { categorySummaries, searchIndexFor } from '@/components/catalogue/catalogue-data';
import { sortByRecentlyAdded } from '@/components/catalogue/search';
import { DailyChallengeCard } from '@/components/daily/DailyChallengeCard';
import { GameCard } from '@/components/games/GameCard';
import { RecentlyPlayedSlot } from '@/components/games/RecentlyPlayedSlot';
import { toShelfGames } from '@/components/games/shelf-data';
import { JsonLd } from '@/components/ui/JsonLd';
import { GAMES, gamePath, getGame } from '@/config/games';
import { siteConfig } from '@/config/site';
import { GUIDES } from '@/content/guides';
import { pageMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/site-url';
import styles from './page.module.css';

export const metadata = pageMetadata({
  title: `${siteConfig.name}: Free Original Browser Arcade Games`,
  description: siteConfig.description,
  path: '/',
  absoluteTitle: true,
});

const SHELF_GAMES = toShelfGames();
const NEON_DASH = getGame('neon-dash');
const HOME_GAMES = [...GAMES.filter((game) => game.featured), ...sortByRecentlyAdded(GAMES.filter((game) => !game.featured))];

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: siteConfig.name,
          url: absoluteUrl('/'),
          description: siteConfig.description,
        }}
      />

      <div className={styles.home}>
        <div className={`container ${styles.spotlights}`}>
          <section className={styles.hero} aria-labelledby="hero-title">
            <Image
              src="/images/neon-dash-hero.webp"
              alt=""
              fill
              loading="eager"
              fetchPriority="high"
              className={styles.heroArt}
            />
            <div className={styles.heroCopy}>
              <p className={styles.kicker}><span aria-hidden="true" />Featured game</p>
              <h1 id="hero-title" className={styles.heroTitle}>Neon <span>Dash</span></h1>
              <p className={styles.heroDescription}>Jump spikes and clear gaps as the city speeds up around you.</p>
              <div className={styles.heroActions}>
                <Link href={gamePath(NEON_DASH.id)} className={`btn ${styles.heroPlay}`}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d="M4 2.5v11L13 8z" />
                  </svg>
                  Play Neon Dash
                </Link>
                <a href="#games-title" className={`btn ${styles.heroBrowse}`}>Browse games <span aria-hidden="true">↓</span></a>
              </div>
            </div>
          </section>
          <DailyChallengeCard variant="spotlight" />
        </div>

        <CatalogueProvider entries={searchIndexFor(GAMES)} categories={categorySummaries()} syncUrl>
          <HideWhileSearching>
            <div className="container">
              <RecentlyPlayedSlot games={SHELF_GAMES} headingLevel="h2" />
            </div>
          </HideWhileSearching>

          <section className={`container ${styles.catalogue}`} aria-labelledby="games-title">
            <header className={styles.catalogueHeader}>
              <div>
                <h2 id="games-title">Game library</h2>
                <p>{GAMES.length} free browser games. Play instantly on desktop or mobile.</p>
              </div>
              <div className={styles.catalogueSearch}>
                <CatalogueSearch label="Find a game" placeholder="Search games" />
              </div>
            </header>
            <div className={styles.filters}>
              <CategoryChips />
            </div>
            <CatalogueResults items={HOME_GAMES.map((game) => ({ id: game.id, card: <GameCard game={game} compact artId="home" /> }))} />
          </section>
        </CatalogueProvider>

        <section className={`container section ${styles.guideSection}`} aria-labelledby="guides-title">
          <div className="section-header">
            <h2 id="guides-title">Game guides</h2>
            <Link href="/guides/" className="btn btn-ghost">All guides <span aria-hidden="true">→</span></Link>
          </div>
          <ul className={styles.guides}>
            {GUIDES.map((guide) => (
              <li key={guide.slug} className={styles.guide}>
                <p className={styles.guideGame}>{getGame(guide.gameId).name}</p>
                <h3 className={styles.guideTitle}>
                  <Link href={`/guides/${guide.slug}/`}>{guide.title}</Link>
                </h3>
                <p className="muted small">{guide.description}</p>
                <p className="small muted">{guide.readingMinutes} min read</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
