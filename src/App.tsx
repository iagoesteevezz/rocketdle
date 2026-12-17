import { startTransition, Suspense, useCallback, useEffect, useMemo, useState, ViewTransition } from 'react';
import { ArrowLeft, ChartColumn, CircleQuestionMark, Settings as SettingsIcon } from 'lucide-react';
import { LogoMark } from './components/LogoMark';
import { AUTHOR } from './config';
import { GithubIcon } from './components/GithubIcon';
import { Home } from './components/Home';
import { HelpModal, SettingsModal, StatsModal } from './components/InfoModals';
import { SiteFooter } from './components/SiteFooter';
import { ClassicGame } from './modes/classic/ClassicGame';
import { ExplosionGame } from './modes/explosion/ExplosionGame';
import { RarerGame } from './modes/rarer/RarerGame';
import { SilhouetteGame } from './modes/silhouette/SilhouetteGame';
import type { Variant } from './modes/shared/useDailyGuess';
import { SettingsContext } from './lib/settings';
import { translate, type Text } from './lib/i18n';
import { loadSettings, readJSON, saveSettings, writeJSON, type Settings } from './lib/storage';
import { pageBySlug } from './pages/registry';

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

/** Content pages: #/<slug>/<params...> (see src/pages/registry.ts). */
function parsePage(path: string) {
  const [slug = '', ...params] = path.split('/').filter(Boolean);
  const def = pageBySlug(slug);
  return def ? { def, params } : null;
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
    root.classList.toggle('streamer', settings.streamer);
    root.dataset.theme = settings.theme;
    root.lang = settings.lang;
    saveSettings(settings);
  }, [settings]);

  const { modeId, variant } = parseRoute(path);
  const content = modeId ? null : parsePage(path);

  // First visit to the site, and first visit to each mode → show its rules once.
  // Content pages (FAQ, legal…) never trigger it.
  const isPage = !!content;
  useEffect(() => {
    if (isPage) return;
    const key = modeId && modeId !== 'classic' ? `seenHelp:${modeId}` : 'seenHelp';
    if (!readJSON(key, { v: false }).v) {
      setDialog('help');
      writeJSON(key, { v: true });
    }
  }, [modeId, isPage]);

  const Page = content?.def.component;
  const page = modeId ? (
    ROUTES[modeId]!({ variant, navigate })
  ) : Page ? (
    <Suspense fallback={<div className="page-loading" />}>
      <Page params={content.params} />
    </Suspense>
  ) : (
    <Home navigate={navigate} />
  );

  const close = () => setDialog(null);
  /** The header sits above the settings provider, so it translates directly. */
  const tr = (text: Text) => translate(text, settings.lang);
  const ctx = useMemo(
    () => ({ settings, setSettings, navigate, openDialog: (d: Exclude<Dialog, null>) => setDialog(d) }),
    [settings, navigate],
  );

  return (
    <SettingsContext value={ctx}>
      <div className="app">
        <header className="topbar">
          <div className="topbar__left">
            {path !== '/' && (
              <button className="icon-btn icon-btn--back" onClick={() => navigate('/')} aria-label={tr({ en: 'Back to game modes', es: 'Volver a los modos de juego' })}>
                <ArrowLeft size={20} />
              </button>
            )}
            <a href="#/" className="logo" aria-label={tr({ en: 'Rocketdle home', es: 'Inicio de Rocketdle' })}>
              <LogoMark size={30} />
              <span className="logo__word">
                Rocket<b>dle</b>
              </span>
            </a>
          </div>
          <nav className="topbar__right" aria-label={tr({ en: 'Game menu', es: 'Menú del juego' })}>
            <button className="icon-btn icon-btn--help" onClick={() => setDialog('help')} aria-label={tr({ en: 'How to play', es: 'Cómo se juega' })}>
              <CircleQuestionMark size={20} />
            </button>
            <button className="icon-btn icon-btn--stats" onClick={() => setDialog('stats')} aria-label={tr({ en: 'Statistics', es: 'Estadísticas' })}>
              <ChartColumn size={20} />
            </button>
            <button className="icon-btn icon-btn--settings" onClick={() => setDialog('settings')} aria-label={tr({ en: 'Settings', es: 'Ajustes' })}>
              <SettingsIcon size={20} />
            </button>
            <a
              className="icon-btn icon-btn--github"
              href={AUTHOR.url}
              target="_blank"
              rel="noreferrer"
              aria-label={tr({ en: `Follow @${AUTHOR.github} on GitHub`, es: `Seguir a @${AUTHOR.github} en GitHub` })}
              title={tr({ en: `@${AUTHOR.github} on GitHub`, es: `@${AUTHOR.github} en GitHub` })}
            >
              <GithubIcon size={20} />
            </a>
          </nav>
        </header>

        <ViewTransition key={path} enter="page-in" exit="page-out" default="none">
          <main className="main">{page}</main>
        </ViewTransition>

        <SiteFooter />

        <HelpModal open={dialog === 'help'} onClose={close} modeId={modeId ?? 'classic'} />
        <StatsModal open={dialog === 'stats'} onClose={close} modeId={modeId ?? 'classic'} />
        <SettingsModal open={dialog === 'settings'} onClose={close} settings={settings} onChange={setSettings} />
      </div>
    </SettingsContext>
  );
}
