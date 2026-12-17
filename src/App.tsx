import { startTransition, useCallback, useEffect, useState, ViewTransition } from 'react';
import { ArrowLeft, ChartColumn, CircleQuestionMark, Rocket, Settings as SettingsIcon } from 'lucide-react';
import { AUTHOR } from './config';
import { GithubIcon } from './components/GithubIcon';
import { Home } from './components/Home';
import { HelpModal, SettingsModal, StatsModal } from './components/InfoModals';
import { ClassicGame } from './modes/classic/ClassicGame';
import { loadSettings, readJSON, saveSettings, writeJSON, type Settings } from './lib/storage';

type Dialog = 'help' | 'stats' | 'settings' | null;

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

  // First visit → show the rules once.
  useEffect(() => {
    if (!readJSON('seenHelp', { v: false }).v) {
      setDialog('help');
      writeJSON('seenHelp', { v: true });
    }
  }, []);

  let page;
  if (path === '/classic') page = <ClassicGame variant="daily" navigate={navigate} />;
  else if (path === '/classic/practice') page = <ClassicGame variant="practice" navigate={navigate} />;
  else page = <Home navigate={navigate} />;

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
            <span className="logo__rocket" aria-hidden="true">
              <Rocket size={22} />
            </span>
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
          .
        </p>
      </footer>

      <HelpModal open={dialog === 'help'} onClose={close} />
      <StatsModal open={dialog === 'stats'} onClose={close} />
      <SettingsModal open={dialog === 'settings'} onClose={close} settings={settings} onChange={setSettings} />
    </div>
  );
}
