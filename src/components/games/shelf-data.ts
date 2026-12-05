import { defaultVariant, gamePath, GAMES, getCategory, type BestConfig, type GameInfo } from '@/config/games';

/** The small slice of a game the "Continue playing" row needs. Plain data, so it can cross from a server page to a client component. */
export interface ShelfGame {
  id: GameInfo['id'];
  name: string;
  href: string;
  categoryName: string;
  accent: GameInfo['accent'];
  best: BestConfig | null;
  defaultVariant?: string;
  variants?: readonly { id: string; label: string }[];
}

export function toShelfGames(games: readonly GameInfo[] = GAMES): ShelfGame[] {
  return games.map((game) => {
    const variants = game.engine === 'dom' ? game.variants : undefined;
    const shelf: ShelfGame = {
      id: game.id,
      name: game.name,
      href: gamePath(game.id),
      categoryName: getCategory(game.categories[0]!).name,
      accent: game.accent,
      best: game.best,
    };
    const fallback = defaultVariant(game);
    if (fallback !== undefined) shelf.defaultVariant = fallback;
    if (variants && variants.length > 0) shelf.variants = variants.map((v) => ({ id: v.id, label: v.label }));
    return shelf;
  });
}
