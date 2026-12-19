import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronRight, Infinity as InfinityIcon, Share2, Star } from 'lucide-react';
import { AUTHOR } from '../config';
import { useT, type Text } from '../lib/i18n';
import { META } from '../lib/meta';
import { startNotifyScheduler } from '../lib/notify';
import { useSettings } from '../lib/settings';
import { shareSite } from '../lib/shareSite';
import { MODES } from '../modes/registry';
import { PAGES, type FooterColumn } from '../pages/registry';
import { GithubIcon } from './GithubIcon';
import { LogoMark } from './LogoMark';
import { LangSelect, NotifySwitch, ThemePills } from './SiteControls';
import { url } from '../lib/urls';
import './site-footer.css';
import '../styles/themes.css';

const REPO_URL = 'https://github.com/iagoesteevezz/rocketdle';

const COLUMNS: { id: Exclude<FooterColumn, 'legal'>; title: Text }[] = [
  { id: 'play', title: { en: 'Play', es: 'Jugar' } },
  { id: 'explore', title: { en: 'Explore', es: 'Explorar' } },
  { id: 'help', title: { en: 'Help', es: 'Ayuda' } },
];

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <a href={href} className="sf-link">
        <ChevronRight size={14} className="sf-link__chev" aria-hidden="true" />
        <span>{children}</span>
      </a>
    </li>
  );
}

function ShareButton() {
  const t = useT();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    const res = await shareSite({
      title: 'Rocketdle',
      text: t({ en: 'The daily Rocket League guessing game', es: 'El juego diario de adivinar de Rocket League' }),
    });
    if (res === 'copied' || res === 'failed') {
      setState(res);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState('idle'), 2200);
    }
  };

  return (
    <button type="button" className={`sf-share${state === 'copied' ? ' is-done' : ''}`} onClick={onClick}>
      <span key={state} className="sf-share__swap">
        {state === 'copied' ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
        {state === 'copied'
          ? t({ en: 'Link copied', es: 'Enlace copiado' })
          : state === 'failed'
            ? t({ en: "Couldn't copy", es: 'No se pudo copiar' })
            : t({ en: 'Share link', es: 'Compartir' })}
      </span>
      <span className="sr-only" aria-live="polite">
        {state === 'copied' ? t({ en: 'Link copied to the clipboard', es: 'Enlace copiado al portapapeles' }) : ''}
      </span>
    </button>
  );
}

export function SiteFooter() {
  const { settings } = useSettings();
  const t = useT();

  // Daily "new puzzles" reminder while the site is open.
  const langRef = useRef(settings.lang);
  langRef.current = settings.lang;
  useEffect(() => {
    if (!settings.notify) return;
    return startNotifyScheduler(() => langRef.current);
  }, [settings.notify]);

  const pagesIn = (col: FooterColumn) => PAGES.filter((p) => p.column === col);

  return (
    <footer className="sf" aria-labelledby="sf-heading">
      <h2 id="sf-heading" className="sr-only">
        {t({ en: 'Site footer', es: 'Pie de página' })}
      </h2>
      <div className="sf__kickoff" aria-hidden="true">
        <i className="sf__kickoff-blue" />
        <i className="sf__kickoff-ball" />
        <i className="sf__kickoff-orange" />
      </div>

      <div className="sf__inner">
        <div className="sf__top">
          <div className="sf__brand">
            <a href={url('/')} className="logo sf__logo" aria-label={t({ en: 'Rocketdle home', es: 'Inicio de Rocketdle' })}>
              <LogoMark size={30} />
              <span className="logo__word">
                Rocket<b>dle</b>
              </span>
            </a>
            <p className="sf__tagline">
              {t({
                en: 'The daily Rocket League guessing game. Free, nothing to install.',
                es: 'El juego diario de adivinar de Rocket League. Gratis y sin instalar nada.',
              })}
            </p>
            <a className="sf-cta" href={REPO_URL} target="_blank" rel="noreferrer">
              <span className="sf-cta__badge" aria-hidden="true">
                <Star size={18} />
              </span>
              <span className="sf-cta__text">
                <small>{t({ en: 'Support the project', es: 'Apoya el proyecto' })}</small>
                <strong>{t({ en: 'Star it on GitHub', es: 'Dale una estrella en GitHub' })}</strong>
              </span>
              <ArrowUpRight size={18} className="sf-cta__arrow" aria-hidden="true" />
            </a>
          </div>

          <nav className="sf__cols" aria-label={t({ en: 'Site', es: 'Sitio' })}>
            {COLUMNS.map((col) => (
              <div key={col.id} className={`sf-col sf-col--${col.id}`}>
                <h3 className="sf-col__title">{t(col.title)}</h3>
                <ul>
                  {col.id === 'play' && (
                    <>
                      {MODES.map((m) => {
                        const Icon = m.icon;
                        return (
                          <li key={m.id}>
                            <a href={url(`/${m.id}`)} className={`sf-link sf-link--mode sf-link--${m.accent}`}>
                              <Icon size={14} className="sf-link__icon" aria-hidden="true" />
                              <span>{t(m.name)}</span>
                            </a>
                          </li>
                        );
                      })}
                      <li>
                        <a href={url('/classic/practice')} className="sf-link sf-link--mode">
                          <InfinityIcon size={14} className="sf-link__icon" aria-hidden="true" />
                          <span>{t({ en: 'Practice (endless)', es: 'Práctica (sin límite)' })}</span>
                        </a>
                      </li>
                    </>
                  )}
                  {pagesIn(col.id).map((p) => (
                    <FooterLink key={p.slug} href={url(`/${p.slug}`)}>
                      {t(META[p.slug]!.title)}
                    </FooterLink>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="sf-controls" role="group" aria-label={t({ en: 'Site preferences', es: 'Preferencias del sitio' })}>
          <div className="sf-controls__cell">
            <span className="ctl-label">{t({ en: 'Share', es: 'Compartir' })}</span>
            <ShareButton />
          </div>
          <div className="sf-controls__cell">
            <LangSelect />
          </div>
          <div className="sf-controls__cell sf-controls__cell--theme">
            <span className="ctl-label" aria-hidden="true">
              {t({ en: 'Theme', es: 'Tema' })}
            </span>
            <ThemePills />
          </div>
          <div className="sf-controls__cell sf-controls__cell--notify">
            <span className="ctl-label" aria-hidden="true">
              {t({ en: 'Notifications', es: 'Notificaciones' })}
            </span>
            <NotifySwitch />
          </div>
        </div>

        <section className="sf-about" aria-labelledby="sf-about-title">
          <h2 id="sf-about-title" className="sf-about__title">
            {t({ en: 'What is Rocketdle?', es: '¿Qué es Rocketdle?' })}
          </h2>
          <div className="sf-about__body">
            <p>
              {t({
                en: 'Rocketdle is a free daily guessing game for Rocket League players. Every day there are four modes: Classic (guess the item from its attributes), Silhouette (name the car body from its shadow), Goal Explosion (name it from a zoomed-in frame) and Higher or Lower (which item is rarer). Everyone gets the same puzzles, and new ones go live at 00:00 UTC.',
                es: 'Rocketdle es un juego diario y gratuito de adivinar para jugadores de Rocket League. Cada día hay cuatro modos: Clásico (adivina el objeto por sus atributos), Silueta (identifica el coche por su sombra), Goal Explosion (reconócela en un fotograma ampliado) y Más o menos (qué objeto es más raro). Todo el mundo juega los mismos retos y los nuevos salen a las 00:00 UTC.',
              })}
            </p>
            <p>
              {t({
                en: 'Practise as much as you like without touching your streak, follow your stats and streaks, replay past days from the archive, go versus your friends, and browse the codex of every item. No account needed: it works on phone and PC, right in the browser.',
                es: 'Practica todo lo que quieras sin tocar tu racha, sigue tus estadísticas y rachas, rejuega días anteriores desde el archivo, pícate en versus con tus amigos, y consulta el códice con todos los objetos. Sin cuentas: funciona en móvil y PC, directamente en el navegador.',
              })}
            </p>
          </div>
        </section>

        <div className="sf-bottom">
          <p className="sf-bottom__left">
            <span>
              {t({ en: 'Made by', es: 'Hecho por' })}{' '}
              <a href={AUTHOR.url} target="_blank" rel="noreferrer" className="sf-author">
                <GithubIcon size={14} /> @{AUTHOR.github}
              </a>
            </span>
            <span className="sf-dot sf-dot--first" aria-hidden="true" />
            <a href={url('/legal')} className="sf-plain">
              {t(META.legal!.title)}
            </a>
            <span className="sf-dot" aria-hidden="true" />
            <a href={url('/privacy')} className="sf-plain">
              {t(META.privacy!.title)}
            </a>
          </p>
          <p className="sf-bottom__right">
            {t({
              en: 'Fan project, not affiliated with Psyonix or Epic Games.',
              es: 'Proyecto fan, sin relación con Psyonix ni Epic Games.',
            })}
          </p>
        </div>

        <p className="sf-credits">
          {t({ en: 'Item data', es: 'Datos de objetos' })}:{' '}
          <a href="https://github.com/rocketleagueapi/items" target="_blank" rel="noreferrer">
            rocketleagueapi/items
          </a>
          ,{' '}
          <a href="https://github.com/bitsfdb/OpenRLApi" target="_blank" rel="noreferrer">
            OpenRLApi
          </a>
          . {t({ en: 'Release dates and origins', es: 'Fechas y orígenes' })}:{' '}
          <a href="https://rocket-league.com/items" target="_blank" rel="noreferrer">
            RL Garage
          </a>
          ,{' '}
          <a href="https://rocketleague.fandom.com/" target="_blank" rel="noreferrer">
            Rocket League Wiki
          </a>{' '}
          (
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
            CC BY-SA
          </a>
          ).{' '}
          {t({
            en: 'Background and rank icons: Rocket League © Psyonix / Epic Games.',
            es: 'Fondo e iconos de rango: Rocket League © Psyonix / Epic Games.',
          })}
        </p>
      </div>
    </footer>
  );
}
