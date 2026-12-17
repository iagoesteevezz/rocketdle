import { Bomb, Car, Film, Scale, Search, Volume2, type LucideIcon } from 'lucide-react';

/**
 * Every minigame is declared here. To ship a new mode:
 *  1. build it under src/modes/<id>/ (own components, storage keys `<id>:daily` / `stats:<id>`),
 *  2. set `status: 'live'` and add it to ROUTES in App.tsx.
 */
export interface ModeDef {
  id: string;
  title: string;
  tagline: string;
  icon: LucideIcon;
  status: 'live' | 'soon';
  accent: 'blue' | 'orange';
  /** How to play, shown in the help dialog while you're in this mode. */
  rules: string[];
  /** What the stats call a result: guesses to solve, or a score out of 10. */
  resultLabel: 'guesses' | 'score';
  /** Why a planned mode isn't playable yet. */
  blockedBy?: string;
}

export const MODES: ModeDef[] = [
  {
    id: 'classic',
    title: 'Classic',
    tagline: 'Guess the item from its attributes',
    icon: Search,
    status: 'live',
    accent: 'blue',
    resultLabel: 'guesses',
    rules: [], // Classic has its own detailed help.
  },
  {
    id: 'silhouette',
    title: 'Silhouette',
    tagline: 'Name the car body from its shadow',
    icon: Car,
    status: 'live',
    accent: 'orange',
    resultLabel: 'guesses',
    rules: [
      'A car body is shown as a solid silhouette. Type its name to guess. You have 8 guesses; run out and the answer is revealed.',
      'A yellow guess shares the secret car’s hitbox (Octane, Dominus, Plank, Breakout, Hybrid or Merc).',
      'The hitbox unlocks after 3 guesses and after 6 the colours start showing through. No idea? Skip a guess to use up a turn.',
    ],
  },
  {
    id: 'explosion',
    title: 'Goal Explosion',
    tagline: 'Name the explosion from a zoomed-in frame',
    icon: Bomb,
    status: 'live',
    accent: 'blue',
    resultLabel: 'guesses',
    rules: [
      'You see a tight, blurry crop of a goal explosion. Type its name to guess. You have 8 guesses; run out and the answer is revealed.',
      'Every miss zooms the camera out and sharpens the picture.',
      'A yellow guess has the same rarity. The rarity unlocks after 3 guesses, the first letter after 6. No idea? Skip a guess to use up a turn.',
    ],
  },
  {
    id: 'rarer',
    title: 'Higher or Lower',
    tagline: 'Two items, pick the rarer one',
    icon: Scale,
    status: 'live',
    accent: 'orange',
    resultLabel: 'score',
    rules: [
      'Two real items face off. Tap the one with the higher rarity (or use ← →).',
      'Rarity order: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market.',
      'Daily: 10 matchups, the same for everyone, scored out of 10. Practice: an endless run until your first miss.',
    ],
  },
  {
    id: 'rank',
    title: 'Rank by Clip',
    tagline: 'Watch a clip, guess the player rank',
    icon: Film,
    status: 'soon',
    accent: 'orange',
    resultLabel: 'guesses',
    rules: [],
    blockedBy: 'Needs gameplay clips with a known rank, submitted by players.',
  },
  {
    id: 'sound',
    title: 'Boost Sound',
    tagline: 'Name the boost from its sound',
    icon: Volume2,
    status: 'soon',
    accent: 'blue',
    resultLabel: 'guesses',
    rules: [],
    blockedBy: 'Needs licensed boost audio, which no public item data includes.',
  },
];

export const modeById = (id: string) => MODES.find((m) => m.id === id);
