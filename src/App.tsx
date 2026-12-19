import { startTransition, Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Settings as SettingsIcon } from 'lucide-react';
import { LogoMark } from './components/LogoMark';
import { Home } from './components/Home';
import { HelpModal, SettingsModal } from './components/InfoModals';
import { SiteFooter } from './components/SiteFooter';
import { TopNav } from './components/TopNav';
import { RankChip } from './components/RankChip';
import { ClassicGame } from './modes/classic/ClassicGame';
import { ExplosionGame } from './modes/explosion/ExplosionGame';
import { RarerGame } from './modes/rarer/RarerGame';
import { SilhouetteGame } from './modes/silhouette/SilhouetteGame';
import type { Variant } from './modes/shared/useDailyGuess';
import { SettingsContext } from './lib/settings';
import { translate, type Text } from './lib/i18n';
import { loadSettings, readJSON, saveSettings, writeJSON, type Settings } from './lib/storage';
import { pageTitle } from './lib/meta';
import NotFoundPage from './pages/NotFoundPage';
import { pageBySlug } from './pages/registry';
import { go, toPath, upgradeHashUrl, url } from './lib/urls';

type Dialog = 'help' | 'settings' | null;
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

/** Content pages: /<slug>/<params...> (see src/pages/registry.ts). */
function parsePage(path: string) {
  const [slug = '', ...params] = path.split('/').filter(Boolean);
  const def = pageBySlug(slug);
  return def ? { def, params } : null;
}

const readPath = () => toPath(window.location.pathname);

/**
 * Minimal router over clean paths. Plain clicks on internal links are handled here without reloading;
 * route changes go through startTransition. Old '#/…' links are rewritten to their clean address.
 */
function useRoute(): [string, (path: string) => void] {
  const [path, setPath] = useState(() => {
    upgradeHashUrl();
    return readPath();
  });
  useEffect(() => {
    let last = readPath();
    const onRoute = () => {
      upgradeHashUrl();
      // in-page #anchors also fire popstate: leave their scroll alone
      if (readPath() === last && window.location.hash) return;
      last = readPath();
      startTransition(() => {
        setPath(readPath());
        window.scrollTo({ top: 0 });
      });
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a[href]');
      if (!(a instanceof HTMLAnchorElement) || a.target || a.hasAttribute('download')) return;
      if (a.origin !== window.location.origin || !a.pathname.startsWith(url('/')) || a.hash) return;
      e.preventDefault();
      go(toPath(a.pathname));
    };
    window.addEventListener('popstate', onRoute);
    window.addEventListener('hashchange', onRoute);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', onRoute);
      window.removeEventListener('hashchange', onRoute);
      document.removeEventListener('click', onClick);
    };
  }, []);
  return [path, go];
}

export default function App() {
  const [path, navigate] = useRoute();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('colorblind', settings.colorblind);
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.dataset.theme = settings.theme;
    root.lang = settings.lang;
    saveSettings(settings);
  }, [settings]);

  const { modeId, variant } = parseRoute(path);
  const content = modeId ? null : parsePage(path);

  useEffect(() => {
    document.title = pageTitle(path, settings.lang);
  }, [path, settings.lang]);

  // First visit to the site, and first visit to each mode → show its rules once.
  // Content pages (FAQ, legal…) never trigger it.
  const isPage = !modeId && path !== '/';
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
  ) : path === '/' ? (
    <Home />
  ) : (
    <NotFoundPage />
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
            <a href={url('/')} className="logo" aria-label={tr({ en: 'Rocketdle home', es: 'Inicio de Rocketdle' })}>
              <LogoMark size={30} />
              <span className="logo__word">
                Rocket<b>dle</b>
              </span>
            </a>
          </div>
          <TopNav path={path} />
          <nav className="topbar__right" aria-label="Game menu">
            <RankChip path={path} />
            <button className="icon-btn icon-btn--settings" onClick={() => setDialog('settings')} aria-label={tr({ en: 'Settings', es: 'Ajustes' })}>
              <SettingsIcon size={20} />
            </button>
          </nav>
        </header>

        <main className="main">{page}</main>

        <SiteFooter />

        <HelpModal open={dialog === 'help'} onClose={close} modeId={modeId ?? 'classic'} />
        <SettingsModal open={dialog === 'settings'} onClose={close} settings={settings} onChange={setSettings} />
      </div>
    </SettingsContext>
  );
}
