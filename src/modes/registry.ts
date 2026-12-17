import { Bomb, Car, Film, Search, Volume2, type LucideIcon } from 'lucide-react';

/**
 * Every minigame is declared here. To ship a new mode:
 *  1. build it under src/modes/<id>/ (own hook + components, own storage keys),
 *  2. flip `status` to 'live' and add its route in App.tsx.
 */
export interface ModeDef {
  id: string;
  title: string;
  tagline: string;
  icon: LucideIcon;
  status: 'live' | 'soon';
  accent: 'blue' | 'orange';
}

export const MODES: ModeDef[] = [
  {
    id: 'classic',
    title: 'Classic',
    tagline: 'Guess the item from its attributes',
    icon: Search,
    status: 'live',
    accent: 'blue',
  },
  {
    id: 'silhouette',
    title: 'Silhouette',
    tagline: 'Guess the car body from its shadow',
    icon: Car,
    status: 'soon',
    accent: 'orange',
  },
  {
    id: 'explosion',
    title: 'Goal Explosion',
    tagline: 'Guess the explosion from a frozen frame',
    icon: Bomb,
    status: 'soon',
    accent: 'blue',
  },
  {
    id: 'rank',
    title: 'Rank by Clip',
    tagline: 'Watch a clip, guess the player rank',
    icon: Film,
    status: 'soon',
    accent: 'orange',
  },
  {
    id: 'sound',
    title: 'Boost Sound',
    tagline: 'Name the boost from its sound',
    icon: Volume2,
    status: 'soon',
    accent: 'blue',
  },
];
