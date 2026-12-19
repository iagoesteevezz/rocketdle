import { AUTHOR } from '../config';
import { GithubIcon } from './GithubIcon';
import { useLang, useT } from '../lib/i18n';

/** "Follow me" block, used on the home screen and (compact) in the win modal. */
export function AuthorCard({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const lang = useLang();
  if (compact) {
    return (
      <a className="author author--compact" href={AUTHOR.url} target="_blank" rel="noreferrer">
        <GithubIcon size={18} />
        {lang === 'en' ? (
          <span>
            Enjoying Rocketdle? Follow <strong>@{AUTHOR.github}</strong> on GitHub
          </span>
        ) : (
          <span>
            ¿Te gusta Rocketdle? Sigue a <strong>@{AUTHOR.github}</strong> en GitHub
          </span>
        )}
      </a>
    );
  }
  return (
    <aside className="author">
      <img className="author__avatar" src={AUTHOR.avatar} alt="" width={56} height={56} loading="lazy" />
      <div className="author__text">
        <h2>{t({ en: `Made by @${AUTHOR.github}`, es: `Hecho por @${AUTHOR.github}` })}</h2>
        <p>{t({ en: 'Follow on GitHub for updates and other projects.', es: 'Sígueme en GitHub para ver las novedades y otros proyectos.' })}</p>
      </div>
      <a className="btn btn--github" href={AUTHOR.url} target="_blank" rel="noreferrer">
        <GithubIcon size={18} /> {t({ en: 'Follow on GitHub', es: 'Seguir en GitHub' })}
      </a>
    </aside>
  );
}
