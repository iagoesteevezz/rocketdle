/** Rules shared by the guess-the-item modes (Classic, Silhouette, Goal Explosion). */

/** Turns per puzzle, skips included. Run out and the puzzle is lost and the answer revealed. */
export const MAX_GUESSES = 8;

/** Turns after which the first and second hints unlock. */
export const HINT_AT = [3, 6] as const;

/** Skipped turns are stored as negative ids (-1, -2, …) next to real guesses. */
export const isSkip = (id: number) => id < 0;
export const nextSkipId = (ids: readonly number[]) => -(ids.filter(isSkip).length + 1);
