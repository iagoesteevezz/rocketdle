import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RARER_POOL, rarerPoolForDay } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
import { motionEnabled } from '../../lib/motion';
import { puzzleNumber, utcDayNumber } from '../../lib/seed';
import { liveStreak, loadStats, readJSON, recordWin, saveStats, writeJSON } from '../../lib/storage';
import { GameFrame } from '../shared/GameFrame';
import { ResultModal, ResultPanel } from '../shared/ResultPanel';
import { useCelebration } from '../shared/useCelebration';
import type { Variant } from '../shared/useDailyGuess';
import { buildRarerShare, DAILY_ROUNDS, dailyPairs, drawPair, RARER_ID, rarerSide, type Pair } from './rounds';

interface DailySave {
  day: number;
  answers: boolean[];
}

const REVEAL_MS = 1150;

export function RarerGame({ variant, navigate }: { variant: Variant; navigate: (p: string) => void }) {
  const day = utcDayNumber();
  const daily = useMemo(() => dailyPairs(rarerPoolForDay(day), day), [day]);

  // Daily answers are saved; practice is an endless run until the first miss.
  const [answers, setAnswers] = useState<boolean[]>(() => loadDaily(variant, day));
  const [stats, setStats] = useState(() => loadStats(RARER_ID));
  const [best, setBest] = useState(() => readJSON('rarer:best', { v: 0 }).v);
  const used = useRef(new Set<number>());
  const [practicePair, setPracticePair] = useState<Pair>(() => drawPair(RARER_POOL, Math.random, used.current));
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const [runId, setRunId] = useState(0);
  /** The game ended during this visit (vs. loading an already-finished daily). */
  const [justFinished, setJustFinished] = useState(false);
  const [seenResult, setSeenResult] = useState(false);

  useEffect(() => {
    setAnswers(loadDaily(variant, day));
    setPicked(null);
    setJustFinished(false);
    setSeenResult(false);
  }, [variant, day]);

  const finished = variant === 'daily' ? answers.length >= DAILY_ROUNDS : answers.includes(false);
  const pair: Pair = variant === 'daily' ? daily[Math.min(answers.length, DAILY_ROUNDS - 1)]! : practicePair;
  const score = answers.filter(Boolean).length;
  // A goal burst only for a great daily; a lost practice run just shows the result.
  const celebrate = justFinished && variant === 'daily' && score >= 7;
  const { winOpen, setWinOpen, burst } = useCelebration(celebrate, 200, `${variant}-${runId}`);

  useEffect(() => {
    if (!justFinished || celebrate) return;
    const t = window.setTimeout(() => setWinOpen(true), 300);
    return () => window.clearTimeout(t);
  }, [justFinished, celebrate, setWinOpen]);

  useEffect(() => {
    if (winOpen) {
      setSeenResult(true);
      setPicked(null);
    }
  }, [winOpen]);

  const choose = useCallback(
    (side: 0 | 1) => {
      if (picked !== null || finished) return;
      setPicked(side);
      const ok = side === rarerSide(pair);
      const next = [...answers, ok];
      const lastDaily = variant === 'daily' && next.length === DAILY_ROUNDS;
      // Save the pick right away, so reloading during the reveal can't replay the round.
      if (variant === 'daily') {
        writeJSON('rarer:daily', { day, answers: next } satisfies DailySave);
        if (lastDaily) {
          const s = recordWin({ ...stats, played: stats.played + 1 }, day, next.filter(Boolean).length);
          setStats(s);
          saveStats(RARER_ID, s);
        }
      }
      const wait = motionEnabled() ? REVEAL_MS : 350;
      window.setTimeout(() => {
        setAnswers(next);
        if (variant === 'daily') {
          // The last pair stays revealed until the result opens (see `showPair`).
          if (lastDaily) setJustFinished(true);
          else setPicked(null);
        } else if (ok) {
          setPracticePair(drawPair(RARER_POOL, Math.random, used.current));
          setPicked(null);
        } else {
          const run = next.length - 1;
          if (run > best) {
            setBest(run);
            writeJSON('rarer:best', { v: run });
          }
          setJustFinished(true);
        }
      }, wait);
    },
    [picked, finished, pair, answers, variant, day, stats, best],
  );

  // ← / → to pick from the keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowLeft') choose(0);
      if (e.key === 'ArrowRight') choose(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose]);

  const restartPractice = () => {
    used.current = new Set();
    setAnswers([]);
    setPicked(null);
    setPracticePair(drawPair(RARER_POOL, Math.random, used.current));
    setRunId((n) => n + 1);
    setJustFinished(false);
    setSeenResult(false);
    setWinOpen(false);
  };

  const practiceScore = answers.includes(false) ? answers.length - 1 : answers.length;
  const result = {
    variant,
    visual: <span className="score-badge">{variant === 'daily' ? `${score}/${DAILY_ROUNDS}` : practiceScore}</span>,
    eyebrow: variant === 'daily' ? 'Today’s score' : 'Your run',
    name: variant === 'daily' ? scoreLine(score) : `${practiceScore} in a row`,
    stats:
      variant === 'daily'
        ? [
            { label: 'Score', value: score, tone: 'blue' as const },
            { label: 'Day streak', value: liveStreak(stats, day), tone: 'orange' as const },
            { label: 'Best streak', value: stats.maxStreak },
          ]
        : [
            { label: 'This run', value: practiceScore, tone: 'blue' as const },
            { label: 'Best run', value: Math.max(best, practiceScore), tone: 'orange' as const },
          ],
    shareText: () =>
      buildRarerShare({ puzzle: variant === 'daily' ? puzzleNumber(day) : null, answers, url: location.href.split('#')[0]! }),
    onPlayAgain: restartPractice,
    onGoPractice: () => {
      setWinOpen(false);
      navigate(`/${RARER_ID}/practice`);
    },
  };

  // On a practice miss the pair on screen is the one just lost, not a new draw.
  const correct = rarerSide(pair);
  const showSummary = finished && !winOpen && (!justFinished || seenResult);
  /** Keep the last pair revealed between the final pick and the result opening. */
  const showPair = !finished || (justFinished && !seenResult);

  return (
    <GameFrame
      modeId={RARER_ID}
      variant={variant}
      navigate={navigate}
      title="Which one is rarer?"
      subtitle={
        variant === 'daily'
          ? `${DAILY_ROUNDS} matchups, the same for everyone. Pick the item with the higher rarity.`
          : 'Endless run. One wrong pick and it’s over.'
      }
      puzzle={puzzleNumber(day)}
      score={variant === 'daily' ? score : practiceScore}
      scoreLabel="score"
      streak={variant === 'daily' ? liveStreak(stats, day) : best}
      streakLabel={variant === 'daily' ? 'day streak' : 'best run'}
      burst={burst}
    >
      {variant === 'daily' && (
        <ol className="rarer__progress" aria-label={`Round ${Math.min(answers.length + 1, DAILY_ROUNDS)} of ${DAILY_ROUNDS}`}>
          {Array.from({ length: DAILY_ROUNDS }, (_, i) => (
            <li
              key={i}
              className={i < answers.length ? (answers[i] ? 'is-ok' : 'is-bad') : i === answers.length ? 'is-now' : ''}
            />
          ))}
        </ol>
      )}

      {!showPair ? (
        showSummary && (
          <div className="card card--win">
            <ResultPanel {...result} />
          </div>
        )
      ) : (
        <div className="rarer__pair" key={`${pair[0].id}-${pair[1].id}`}>
          {pair.map((item, i) => {
            const side = i as 0 | 1;
            const revealed = picked !== null || finished;
            const state = !revealed ? '' : side === correct ? 'is-correct' : 'is-wrong';
            return (
              <button
                key={item.id}
                className={`rarer-card ${state} ${picked === side ? 'is-picked' : ''}`}
                onClick={() => choose(side)}
                disabled={revealed}
                aria-label={`${item.name}, ${item.kind}${revealed ? `, ${item.rarity}` : ''}`}
              >
                <span className="rarer-card__kind">{item.kind}</span>
                <img className="rarer-card__img" src={item.image} alt="" draggable={false} />
                <span className="rarer-card__name">{item.name}</span>
                <span className={`rarer-card__rarity ${rarityClass(item.rarity)} ${revealed ? 'is-shown' : ''}`}>
                  {revealed ? item.rarity : '?'}
                </span>
              </button>
            );
          })}
          <span className="rarer__vs" aria-hidden="true">
            VS
          </span>
        </div>
      )}

      {!finished && (
        <p className="game__yesterday">
          Rarity order: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market. Use ← → on a keyboard.
        </p>
      )}

      <ResultModal open={winOpen} onClose={() => setWinOpen(false)} title={variant === 'daily' ? 'Full time!' : 'Run over'} {...result} />
    </GameFrame>
  );
}

function loadDaily(variant: Variant, day: number): boolean[] {
  if (variant === 'practice') return [];
  const save = readJSON<DailySave>('rarer:daily', { day, answers: [] });
  return save.day === day ? save.answers : [];
}

function scoreLine(score: number) {
  if (score === DAILY_ROUNDS) return 'Perfect game';
  if (score >= 8) return 'Champion-level eye';
  if (score >= 5) return 'Solid match';
  return 'Tough day in the garage';
}
