import type { ComponentType } from 'react';
import { ClassicGame } from './classic/ClassicGame';
import { ExplosionGame } from './explosion/ExplosionGame';
import { RarerGame } from './rarer/RarerGame';
import { SilhouetteGame } from './silhouette/SilhouetteGame';
import type { PlaySource } from './shared/source';
import type { Variant } from './shared/useDailyGuess';

export interface GameProps {
  variant: Variant;
  navigate: (path: string) => void;
  source?: PlaySource;
}

/** Playable game components by mode id, for pages that embed a game (archive, private matches). */
export const GAMES: Record<string, ComponentType<GameProps>> = {
  classic: ClassicGame,
  silhouette: SilhouetteGame,
  explosion: ExplosionGame,
  rarer: RarerGame,
};
