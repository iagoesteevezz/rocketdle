import { useState } from 'react';
import { Modal } from './Modal';
import { liveStreak, loadStats, saveStats, EMPTY_STATS, type Settings } from '../lib/storage';
import { utcDayNumber } from '../lib/seed';
import { modeById, MODES } from '../modes/registry';

export function HelpModal({ open, onClose, modeId = 'classic' }: { open: boolean; onClose: () => void; modeId?: string }) {
  const mode = modeById(modeId);
  if (mode && mode.id !== 'classic' && mode.rules.length) {
    return (
      <Modal open={open} onClose={onClose} title={`How to play · ${mode.title}`}>
        <div className="prose">
          <ul>
            {mode.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p>Every mode has a Daily puzzle, the same for everyone, and an unlimited Practice mode that never touches your streak.</p>
          <p className="muted">
            Other modes: {MODES.filter((m) => m.status === 'live' && m.id !== mode.id).map((m) => m.title).join(', ')}. A new
            puzzle starts every day at 00:00 UTC. Rocketdle is a fan project and is not affiliated with Psyonix or Epic Games.
          </p>
        </div>
      </Modal>
    );
  }
  return (
    <Modal open={open} onClose={onClose} title="How to play · Classic">
      <div className="prose">
        <p>
          Guess the secret <strong>Rocket League item</strong>. Every guess reveals how its attributes compare with the
          answer. Unlimited guesses — try to solve it in as few as possible.
        </p>
        <ul className="help-legend">
          <li>
            <i className="swatch swatch--correct" /> <strong>Exact</strong> — same value as the secret item.
          </li>
          <li>
            <i className="swatch swatch--partial" /> <strong>Close</strong> — same family (e.g. Body vs Wheels, Crate vs
            Rocket Pass… see the column tooltips), one rarity tier away, or released one year apart.
          </li>
          <li>
            <i className="swatch swatch--wrong" /> <strong>No match.</strong>
          </li>
          <li>
            <i className="swatch swatch--unknown" /> <strong>?</strong> — no release date or origin on record for one of the
            two items, so that column gives no hint. The daily secret always has both.
          </li>
          <li>
            <strong>↑ / ↓</strong> on Rarity and Year point towards the secret: ↑ = rarer / newer.
          </li>
        </ul>
        <p>Hover or focus a column header for details. Clues unlock after 5 and 9 guesses.</p>
        <h3>Shortcuts</h3>
        <ul>
          <li>
            <kbd>/</kbd> focus the search
          </li>
          <li>
            <kbd>↑</kbd> <kbd>↓</kbd> move through suggestions, <kbd>Enter</kbd> to guess
          </li>
          <li>
            <kbd>Esc</kbd> close suggestions or dialogs
          </li>
        </ul>
        <p className="muted">
          A new puzzle starts every day at 00:00 UTC. Rocketdle is a fan project and is not affiliated with Psyonix or Epic
          Games.
        </p>
      </div>
    </Modal>
  );
}

export function StatsModal({ open, onClose, modeId = 'classic' }: { open: boolean; onClose: () => void; modeId?: string }) {
  const mode = modeById(modeId) ?? MODES[0]!;
  const byScore = mode.resultLabel === 'score';
  const stats = loadStats(mode.id);
  const today = utcDayNumber();
  const buckets = Object.entries(stats.distribution)
    .map(([k, v]) => [Number(k), v] as const)
    .sort((a, b) => a[0] - b[0]);
  const max = Math.max(1, ...buckets.map(([, v]) => v));
  const avg = stats.wins ? (stats.totalGuesses / stats.wins).toFixed(1) : '–';

  return (
    <Modal open={open} onClose={onClose} title={`Statistics · ${mode.title}`}>
      <dl className="stat-grid">
        <div>
          <dd>{stats.played}</dd>
          <dt>Played</dt>
        </div>
        <div>
          <dd>{stats.wins}</dd>
          <dt>{byScore ? 'Finished' : 'Solved'}</dt>
        </div>
        <div>
          <dd>{avg}</dd>
          <dt>{byScore ? 'Avg. score' : 'Avg. guesses'}</dt>
        </div>
        <div>
          <dd>{liveStreak(stats, today)}</dd>
          <dt>Streak</dt>
        </div>
        <div>
          <dd>{stats.maxStreak}</dd>
          <dt>Best streak</dt>
        </div>
      </dl>
      <h3 className="dist-title">{byScore ? 'Score distribution' : 'Guess distribution'}</h3>
      {buckets.length === 0 ? (
        <p className="muted">Finish your first daily {mode.title} puzzle to see your distribution.</p>
      ) : (
        <ol className="dist">
          {buckets.map(([guesses, count]) => (
            <li key={guesses}>
              <span className="dist__label">{guesses}</span>
              <span className="dist__bar" style={{ width: `${Math.max(8, (count / max) * 100)}%` }}>
                {count}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (s: Settings) => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Settings">
      <div className="settings">
        <label className="toggle">
          <span>
            <strong>Colorblind mode</strong>
            <small>Orange / blue instead of green / yellow</small>
          </span>
          <input
            type="checkbox"
            checked={settings.colorblind}
            onChange={(e) => onChange({ ...settings, colorblind: e.target.checked })}
          />
        </label>
        <label className="toggle">
          <span>
            <strong>Reduce motion</strong>
            <small>Skip the tile flip animations</small>
          </span>
          <input
            type="checkbox"
            checked={settings.reduceMotion}
            onChange={(e) => onChange({ ...settings, reduceMotion: e.target.checked })}
          />
        </label>
        <div className="settings__danger">
          {confirmReset ? (
            <>
              <span>Erase the stats of every mode?</span>
              <button
                className="btn btn--danger"
                onClick={() => {
                  for (const m of MODES) {
                    saveStats(m.id, EMPTY_STATS);
                    saveStats(`${m.id}-practice`, EMPTY_STATS);
                  }
                  setConfirmReset(false);
                }}
              >
                Yes, reset
              </button>
              <button className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button className="btn btn--ghost" onClick={() => setConfirmReset(true)}>
              Reset statistics
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
