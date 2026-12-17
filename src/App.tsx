import { startTransition, useCallback, useEffect, useState, ViewTransition } from 'react';
import { ArrowLeft, ChartColumn, CircleQuestionMark, Settings as SettingsIcon } from 'lucide-react';
import { LogoMark } from './components/LogoMark';
import { AUTHOR } from './config';
import { GithubIcon } from './components/GithubIcon';
import { Home } from './components/Home';
import { HelpModal, SettingsModal, StatsModal } from './components/InfoModals';
import { ClassicGame } from './modes/classic/ClassicGame';
import { ExplosionGame } from './modes/explosion/ExplosionGame';
import { RarerGame } from './modes/rarer/RarerGame';
import { SilhouetteGame } from './modes/silhouette/SilhouetteGame';
import type { Variant } from './modes/shared/useDailyGuess';
import { loadSettings, readJSON, saveSettings, writeJSON, type Settings } from './lib/storage';

type Dialog = 'help' | 'stats' | 'settings' | null;
type GameProps = { variant: Variant; navigate: (path: string) => void };

/** Live modes by id. Each gets /<id> (daily) and /<id>/practice. */
const ROUTES: Record<string, (p: GameProps) => React.ReactElement> = {
  classic: (p) => <ClassicGame {...p} />,
  silhouette: (p) => <SilhouetteGame {...p} />,
  explosion: (p) => <ExplosionGame {...p} />,
  rarer: (p) => <RarerGame {...p} />,
};

function parseRoute(path: string): { modeId: string | null; variant: Variant } {
  const m = /^\/([a-z]+)(\/practice)?\/?$/.exec(path);
  if (!m || !ROUTES[m[1]!]) return { modeId: null, variant: 'daily' };
  return { modeId: m[1]!, variant: m[2] ? 'practice' : 'daily' };
}

const readHash = () => window.location.hash.replace(/^#/, '') || '/';

/**
 * Minimal hash router (static hosting friendly). Route changes go through startTransition
 * so React runs them as a View Transition (see the <ViewTransition> around the page).
 */
function useHashRoute(): [string, (path: string) => void] {
  const [path, setPath] = useState(readHash);
  useEffect(() => {
    const onHash = () =>
      startTransition(() => {
        setPath(readHash());
        window.scrollTo({ top: 0 });
      });
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const navigate = useCallback((p: string) => {
    window.location.hash = p;
  }, []);
  return [path, navigate];
}

export default function App() {
  const [path, navigate] = useHashRoute();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('colorblind', settings.colorblind);
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    saveSettings(settings);
  }, [settings]);

  const { modeId, variant } = parseRoute(path);

  // First visit to the site, and first visit to each mode → show its rules once.
  useEffect(() => {
    const key = modeId && modeId !== 'classic' ? `seenHelp:${modeId}` : 'seenHelp';
    if (!readJSON(key, { v: false }).v) {
      setDialog('help');
      writeJSON(key, { v: true });
    }
  }, [modeId]);

  const page = modeId ? ROUTES[modeId]!({ variant, navigate }) : <Home navigate={navigate} />;

  const close = () => setDialog(null);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__left">
          {path !== '/' && (
            <button className="icon-btn icon-btn--back" onClick={() => navigate('/')} aria-label="Back to game modes">
              <ArrowLeft size={20} />
            </button>
          )}
          <a href="#/" className="logo" aria-label="Rocketdle home">
            <LogoMark size={30} />
            <span className="logo__word">
              Rocket<b>dle</b>
            </span>
          </a>
        </div>
        <nav className="topbar__right" aria-label="Game menu">
          <button className="icon-btn icon-btn--help" onClick={() => setDialog('help')} aria-label="How to play">
            <CircleQuestionMark size={20} />
          </button>
          <button className="icon-btn icon-btn--stats" onClick={() => setDialog('stats')} aria-label="Statistics">
            <ChartColumn size={20} />
          </button>
          <button className="icon-btn icon-btn--settings" onClick={() => setDialog('settings')} aria-label="Settings">
            <SettingsIcon size={20} />
          </button>
          <a
            className="icon-btn icon-btn--github"
            href={AUTHOR.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Follow @${AUTHOR.github} on GitHub`}
            title={`@${AUTHOR.github} on GitHub`}
          >
            <GithubIcon size={20} />
          </a>
        </nav>
      </header>

      <ViewTransition key={path} enter="page-in" exit="page-out" default="none">
        <main className="main">{page}</main>
      </ViewTransition>

      <footer className="footer">
        <p>
          Made by{' '}
          <a href={AUTHOR.url} target="_blank" rel="noreferrer" className="footer__author">
            <GithubIcon size={14} /> @{AUTHOR.github}
          </a>
        </p>
        <p>
          Fan project, not affiliated with Psyonix or Epic Games. Item data from{' '}
          <a href="https://github.com/rocketleagueapi/items" target="_blank" rel="noreferrer">
            rocketleagueapi/items
          </a>{' '}
          and{' '}
          <a href="https://github.com/bitsfdb/OpenRLApi" target="_blank" rel="noreferrer">
            OpenRLApi
          </a>
          . Release dates and origins from{' '}
          <a href="https://rocket-league.com/items" target="_blank" rel="noreferrer">
            RL Garage
          </a>{' '}
          and the{' '}
          <a href="https://rocketleague.fandom.com/" target="_blank" rel="noreferrer">
            Rocket League Wiki
          </a>{' '}
          (
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
            CC BY-SA
          </a>
          ). Background: Rocket League screenshot © Psyonix / Epic Games.
        </p>
      </footer>

      <HelpModal open={dialog === 'help'} onClose={close} modeId={modeId ?? 'classic'} />
      <StatsModal open={dialog === 'stats'} onClose={close} modeId={modeId ?? 'classic'} />
      <SettingsModal open={dialog === 'settings'} onClose={close} settings={settings} onChange={setSettings} />
    </div>
  );
}
