import { useState } from 'react';
import { Check, Flame, Lock, Play, Shuffle } from 'lucide-react';
import { ITEMS } from '../data/items';
import { MODES } from '../modes/registry';
import { MODE_ID } from '../modes/classic/useClassicGame';
import { readJSON, loadStats, liveStreak } from '../lib/storage';
import { puzzleNumber, utcDayNumber } from '../lib/seed';
import { AuthorCard } from './AuthorCard';
import { Countdown } from './Countdown';
import { DemoCard } from './DemoCard';

/** The load sequence plays once per visit, not every time you come back to the home screen. */
let heroPlayed = false;

function dailyState() {
  const today = utcDayNumber();
  const save = readJSON<{ day: number; guesses: number[] }>(`${MODE_ID}:daily`, { day: -1, guesses: [] });
  const stats = loadStats(MODE_ID);
  const solved = stats.lastWonDay === today;
  const guesses = save.day === today ? save.guesses.length : 0;
  let status: 'solved' | 'playing' | 'new' = 'new';
  if (solved) status = 'solved';
  else if (guesses > 0) status = 'playing';
  return { today, status, guesses, streak: liveStreak(stats, today) };
}

const PLAY_LABEL = { solved: 'See today’s result', playing: 'Continue today’s puzzle', new: 'Play today’s puzzle' };

export function Home({ navigate }: { navigate: (path: string) => void }) {
  const [animate] = useState(() => {
    const first = !heroPlayed;
    heroPlayed = true;
    return first;
  });
  const { today, status, guesses, streak } = dailyState();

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
            Pick any item and see how its type, rarity, year and source stack up against the secret one. Same item for
            everyone, new one at midnight UTC.
          </p>
          <div className="hero__actions">
            <button className="btn btn--primary btn--lg" onClick={() => navigate('/classic')}>
              <Play size={18} fill="currentColor" /> {PLAY_LABEL[status]}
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
              <dt>Items</dt>
              <dd>{ITEMS.length}</dd>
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
      <ul className="modes">
        {MODES.map((m) => {
          const Icon = m.icon;
          if (m.status === 'live') {
            return (
              <li key={m.id} className="mode-card mode-card--live">
                <span className="mode-card__icon" aria-hidden="true">
                  <Icon size={28} />
                </span>
                <div className="mode-card__body">
                  <h3>{m.title}</h3>
                  <p>{m.tagline}</p>
                  <p className="mode-card__status">
                    {status === 'solved' && (
                      <>
                        <Check size={15} /> Solved today
                      </>
                    )}
                    {status === 'playing' && <>{guesses} guesses so far today</>}
                    {status === 'new' && <>Today’s puzzle is waiting</>}
                    {streak > 0 && (
                      <span className="streak-pill" title="Current streak">
                        <Flame size={13} /> {streak}
                      </span>
                    )}
                  </p>
                </div>
                <div className="mode-card__actions">
                  <button className="btn btn--primary" onClick={() => navigate(`/${m.id}`)}>
                    {status === 'solved' ? 'See result' : 'Play daily'}
                  </button>
                  <button className="btn btn--ghost" onClick={() => navigate(`/${m.id}/practice`)}>
                    <Shuffle size={16} /> Practice
                  </button>
                </div>
              </li>
            );
          }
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
              </div>
            </li>
          );
        })}
      </ul>

      <AuthorCard />
    </section>
  );
}
