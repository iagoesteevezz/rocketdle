import { useState } from 'react';
import { Check, Flame, Lock, Play, Shuffle } from 'lucide-react';
import { MODES, type ModeDef } from '../modes/registry';
import { MAX_GUESSES } from '../modes/shared/rules';
import { readJSON, loadStats, liveStreak } from '../lib/storage';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { AuthorCard } from './AuthorCard';
import { Countdown } from './Countdown';
import { DemoCard } from './DemoCard';

/** The load sequence plays once per visit, not every time you come back to the home screen. */
let heroPlayed = false;

type DailyStatus = 'solved' | 'lost' | 'playing' | 'new';

/** Reads any mode's daily save: guess modes store `guesses`, Higher or Lower stores `answers`. */
function dailyState(mode: ModeDef, today: number) {
  const save = readJSON<{ day: number; guesses?: number[]; answers?: boolean[] }>(`${mode.id}:daily`, { day: -1 });
  const stats = loadStats(mode.id);
  const progress = save.day === today ? (save.guesses ?? save.answers ?? []).length : 0;
  let status: DailyStatus = 'new';
  if (stats.lastWonDay === today) status = 'solved';
  else if (mode.resultLabel === 'guesses' && progress >= MAX_GUESSES) status = 'lost';
  else if (progress > 0) status = 'playing';
  return { status, progress, streak: liveStreak(stats, today) };
}

function statusText(mode: ModeDef, status: DailyStatus, progress: number) {
  if (status === 'solved') return mode.resultLabel === 'score' ? 'Played today' : 'Solved today';
  if (status === 'lost') return 'Out of guesses today';
  if (status === 'playing') return mode.resultLabel === 'score' ? `Round ${progress + 1} of 10` : `${progress} guesses so far`;
  return 'Today’s puzzle is waiting';
}

const PLAY_LABEL: Record<DailyStatus, string> = { solved: 'See result', lost: 'See answer', playing: 'Continue', new: 'Play daily' };

export function Home({ navigate }: { navigate: (path: string) => void }) {
  const [animate] = useState(() => {
    const first = !heroPlayed;
    heroPlayed = true;
    return first;
  });
  const today = utcDayNumber();
  const live = MODES.filter((m) => m.status === 'live');
  const soon = MODES.filter((m) => m.status === 'soon');
  const classic = dailyState(MODES[0]!, today);
  const solvedCount = live.filter((m) => dailyState(m, today).status === 'solved').length;

  return (
    <section className="home">
      <div className={`hero ${animate ? 'is-intro' : ''}`}>
        <div className="hero__copy">
          <h1 className="hero__title">
            <span className="line">
              <span>Guess the</span>
            </span>
            <span className="line">
              <span>Rocket League</span>
            </span>
            <span className="line">
              <span>item of the day</span>
            </span>
          </h1>
          <p className="hero__lead">
            {live.length} daily games built from real Rocket League items: attributes, car silhouettes, goal explosions and
            rarity face-offs. Same puzzles for everyone, new ones at midnight UTC.
          </p>
          <div className="hero__actions">
            <button className="btn btn--primary btn--lg" onClick={() => navigate('/classic')}>
              <Play size={18} fill="currentColor" />{' '}
              {classic.status === 'solved' || classic.status === 'lost' ? 'See today’s Classic' : classic.status === 'playing' ? 'Continue Classic' : 'Play today’s Classic'}
            </button>
            <button className="btn btn--ghost btn--lg" onClick={() => navigate('/classic/practice')}>
              <Shuffle size={18} /> Practice
            </button>
          </div>
          <dl className="hero__facts">
            <div>
              <dt>Puzzle</dt>
              <dd>#{puzzleNumber(today)}</dd>
            </div>
            <div>
              <dt>Done today</dt>
              <dd>
                {solvedCount}/{live.length}
              </dd>
            </div>
            <div>
              <dt>Next in</dt>
              <dd>
                <Countdown />
              </dd>
            </div>
          </dl>
        </div>
        <DemoCard />
      </div>

      <h2 className="section-title">Game modes</h2>
      <ul className="modes modes--live">
        {live.map((m) => {
          const Icon = m.icon;
          const { status, progress, streak } = dailyState(m, today);
          return (
            <li key={m.id} className={`mode-card mode-card--live mode-card--${m.accent} ${status === 'solved' ? 'is-solved' : ''}`}>
              <div className="mode-card__head">
                <span className="mode-card__icon" aria-hidden="true">
                  <Icon size={26} />
                </span>
                {streak > 0 && (
                  <span className="streak-pill" title="Current streak">
                    <Flame size={13} /> {streak}
                  </span>
                )}
              </div>
              <div className="mode-card__body">
                <h3>{m.title}</h3>
                <p>{m.tagline}</p>
                <p className="mode-card__status">
                  {status === 'solved' && <Check size={15} />}
                  {statusText(m, status, progress)}
                </p>
              </div>
              <div className="mode-card__actions">
                <button className="btn btn--primary" onClick={() => navigate(`/${m.id}`)}>
                  {PLAY_LABEL[status]}
                </button>
                <button className="btn btn--ghost" onClick={() => navigate(`/${m.id}/practice`)} aria-label={`${m.title} practice`}>
                  <Shuffle size={16} /> Practice
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <ul className="modes">
        {soon.map((m) => {
          const Icon = m.icon;
          return (
            <li key={m.id} className={`mode-card is-locked mode-card--${m.accent}`}>
              <div className="mode-card__head">
                <span className="mode-card__icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="badge">
                  <Lock size={12} /> Coming soon
                </span>
              </div>
              <div className="mode-card__body">
                <h3>{m.title}</h3>
                <p>{m.tagline}</p>
                {m.blockedBy && <p className="mode-card__note">{m.blockedBy}</p>}
              </div>
            </li>
          );
        })}
      </ul>

      <AuthorCard />
    </section>
  );
}
