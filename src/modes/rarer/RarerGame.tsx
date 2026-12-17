import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RARER_POOL, rarerPoolForDay } from '../../data/pools';
import { rarityClass } from '../../components/ItemIcon';
import { useLang, useT, type Text } from '../../lib/i18n';
import { motionEnabled } from '../../lib/motion';
import { puzzleNumber, utcDayNumber } from '../../lib/seed';
import { liveStreak, loadStats, readJSON, recordWin, saveStats, writeJSON } from '../../lib/storage';
import { GameFrame } from '../shared/GameFrame';
import { ResultModal, ResultPanel } from '../shared/ResultPanel';
import { useCelebration } from '../shared/useCelebration';
import type { Variant } from '../shared/useDailyGuess';
import { buildRarerShare, DAILY_ROUNDS, dailyPairs, drawPair, matchPairs, RARER_ID, rarerSide, type Pair } from './rounds';
import { finishMatch, touchMatch } from '../../lib/match';
import { saveResult } from '../../lib/results';
import { sourceKey, sourceShareTitle, sourceShareUrl, type PlaySource } from '../shared/source';

interface DailySave {
  day: number;
  answers: boolean[];
}

const REVEAL_MS = 1150;

/** Spanish for the item kinds shown on the cards (pools.ts labels them in English). */
const KIND_ES: Record<string, string> = {
  'Car body': 'Coche',
  'Goal explosion': 'Explosión de gol',
  Boost: 'Boost',
  Decal: 'Decal',
  Wheels: 'Ruedas',
  Trail: 'Estela',
  Topper: 'Topper',
  Antenna: 'Antena',
};

/**
 * With a `source` it plays an archive day (that day's exact 10 matchups) or a private match (10
 * matchups fixed by the code), saved apart and never touching stats or streaks.
 */
export function RarerGame({ variant, navigate, source }: { variant: Variant; navigate: (p: string) => void; source?: PlaySource }) {
  const t = useT();
  const lang = useLang();
  const kindName = (kind: string) => (lang === 'es' ? (KIND_ES[kind] ?? kind) : kind);
  const day = source?.kind === 'archive' ? source.day : utcDayNumber();
  const matchCode = source?.kind === 'match' ? source.code : null;
  const progressKey = source ? sourceKey(RARER_ID, source) : null;
  const daily = useMemo(
    () => (matchCode ? matchPairs(RARER_POOL, matchCode) : dailyPairs(rarerPoolForDay(day), day)),
    [day, matchCode],
  );
  /** Daily, archive and match games are 10 fixed rounds; practice is an endless run. */
  const fixed = variant === 'daily' || !!source;
  const isDaily = variant === 'daily' && !source;

  // Fixed games are saved; practice is an endless run until the first miss.
  const [answers, setAnswers] = useState<boolean[]>(() => loadDaily(variant, day, progressKey));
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
    setAnswers(loadDaily(variant, day, progressKey));
    setPicked(null);
    setJustFinished(false);
    setSeenResult(false);
  }, [variant, day, progressKey]);

  useEffect(() => {
    if (matchCode) touchMatch(RARER_ID, matchCode);
  }, [matchCode]);

  const finished = fixed ? answers.length >= DAILY_ROUNDS : answers.includes(false);
  const pair: Pair = fixed ? daily[Math.min(answers.length, DAILY_ROUNDS - 1)]! : practicePair;
  const score = answers.filter(Boolean).length;
  // A goal burst only for a great fixed game; a lost practice run just shows the result.
  const celebrate = justFinished && fixed && score >= 7;
  const { winOpen, setWinOpen, burst } = useCelebration(celebrate, 200, `${progressKey ?? variant}-${runId}`);

  useEffect(() => {
    if (!justFinished || celebrate) return;
    const timer = window.setTimeout(() => setWinOpen(true), 300);
    return () => window.clearTimeout(timer);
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
      const lastDaily = fixed && next.length === DAILY_ROUNDS;
      const finalScore = next.filter(Boolean).length;
      // Save the pick right away, so reloading during the reveal can't replay the round.
      if (progressKey) {
        writeJSON(progressKey, { answers: next });
        if (lastDaily && source?.kind === 'archive') saveResult(RARER_ID, day, { won: true, value: finalScore, via: 'archive' });
        if (lastDaily && source?.kind === 'match') finishMatch(RARER_ID, source.code, { won: true, value: finalScore });
      } else if (variant === 'daily') {
        writeJSON('rarer:daily', { day, answers: next } satisfies DailySave);
        if (lastDaily) {
          const s = recordWin({ ...stats, played: stats.played + 1 }, day, finalScore);
          setStats(s);
          saveStats(RARER_ID, s);
          saveResult(RARER_ID, day, { won: true, value: finalScore, via: 'daily' });
        }
      }
      const wait = motionEnabled() ? REVEAL_MS : 350;
      window.setTimeout(() => {
        setAnswers(next);
        if (fixed) {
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
    [picked, finished, pair, answers, variant, day, stats, best, fixed, progressKey, source],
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
    source,
    modeId: RARER_ID,
    visual: <span className="score-badge">{fixed ? `${score}/${DAILY_ROUNDS}` : practiceScore}</span>,
    eyebrow: isDaily
      ? t({ en: 'Today’s score', es: 'Tu nota de hoy' })
      : fixed
        ? t({ en: 'Your score', es: 'Tu nota' })
        : t({ en: 'Your run', es: 'Tu racha' }),
    name: fixed ? t(scoreLine(score)) : t({ en: `${practiceScore} in a row`, es: `${practiceScore} seguidos` }),
    stats: source
      ? [
          { label: t({ en: 'Score', es: 'Puntos' }), value: score, tone: 'blue' as const },
          { label: t({ en: 'Misses', es: 'Fallos' }), value: answers.length - score, tone: 'orange' as const },
        ]
      : variant === 'daily'
        ? [
            { label: t({ en: 'Score', es: 'Puntos' }), value: score, tone: 'blue' as const },
            { label: t({ en: 'Day streak', es: 'Racha de días' }), value: liveStreak(stats, day), tone: 'orange' as const },
            { label: t({ en: 'Best streak', es: 'Mejor racha' }), value: stats.maxStreak },
          ]
        : [
            { label: t({ en: 'This run', es: 'Esta racha' }), value: practiceScore, tone: 'blue' as const },
            { label: t({ en: 'Best run', es: 'Mejor racha' }), value: Math.max(best, practiceScore), tone: 'orange' as const },
          ],
    shareText: () =>
      buildRarerShare({
        puzzle: variant === 'daily' ? puzzleNumber(day) : null,
        answers,
        url: source ? sourceShareUrl(source, RARER_ID) : location.href.split('#')[0]!,
        title: source ? sourceShareTitle(source, t({ en: 'Higher or Lower', es: 'Más o menos' }), '⚖️', lang) : undefined,
        lang,
      }),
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
      source={source}
      navigate={navigate}
      title={t({ en: 'Which one is rarer?', es: '¿Cuál es más raro?' })}
      subtitle={
        fixed
          ? t({
              en: `${DAILY_ROUNDS} matchups, the same for everyone. Pick the item with the higher rarity.`,
              es: `${DAILY_ROUNDS} duelos, los mismos para todos. Elige el objeto de mayor rareza.`,
            })
          : t({ en: 'Endless run. One wrong pick and it’s over.', es: 'Racha sin fin. Un fallo y se acabó.' })
      }
      puzzle={puzzleNumber(day)}
      score={fixed ? score : practiceScore}
      scoreLabel={t({ en: 'score', es: 'puntos' })}
      streak={variant === 'daily' ? liveStreak(stats, day) : best}
      streakLabel={variant === 'daily' ? t({ en: 'day streak', es: 'racha' }) : t({ en: 'best run', es: 'mejor racha' })}
      left={{ value: DAILY_ROUNDS - answers.length }}
      burst={burst}
    >
      {fixed && (
        <ol className="rarer__progress" aria-label={t({
            en: `Round ${Math.min(answers.length + 1, DAILY_ROUNDS)} of ${DAILY_ROUNDS}`,
            es: `Ronda ${Math.min(answers.length + 1, DAILY_ROUNDS)} de ${DAILY_ROUNDS}`,
          })}>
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
                aria-label={`${item.name}, ${kindName(item.kind)}${revealed ? `, ${item.rarity}` : ''}`}
              >
                <span className="rarer-card__kind">{kindName(item.kind)}</span>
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
          {t({
            en: 'Rarity order: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market. Use ← → on a keyboard.',
            es: 'Orden de rareza: Common, Uncommon, Rare, Very Rare, Import, Exotic, Black Market. Con teclado, usa ← →.',
          })}
        </p>
      )}

      <ResultModal open={winOpen} onClose={() => setWinOpen(false)} title={fixed ? t({ en: 'Full time!', es: '¡Final!' }) : t({ en: 'Run over', es: 'Fin de la racha' })} {...result} />
    </GameFrame>
  );
}

function loadDaily(variant: Variant, day: number, progressKey: string | null): boolean[] {
  if (progressKey) return readJSON<{ answers: boolean[] }>(progressKey, { answers: [] }).answers;
  if (variant === 'practice') return [];
  const save = readJSON<DailySave>('rarer:daily', { day, answers: [] });
  return save.day === day ? save.answers : [];
}

function scoreLine(score: number): Text {
  if (score === DAILY_ROUNDS) return { en: 'Perfect game', es: 'Partido perfecto' };
  if (score >= 8) return { en: 'Champion-level eye', es: 'Ojo de Champion' };
  if (score >= 5) return { en: 'Solid match', es: 'Buen partido' };
  return { en: 'Tough day in the garage', es: 'Día duro en el garaje' };
}
