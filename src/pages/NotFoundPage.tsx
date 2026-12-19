import { useT } from '../lib/i18n';
import { NOT_FOUND_TITLE } from '../lib/meta';
import { url } from '../lib/urls';
import { PageShell } from './PageShell';

/** Any address the site doesn't have. */
export default function NotFoundPage() {
  const t = useT();
  return (
    <PageShell
      eyebrow="404"
      title={t(NOT_FOUND_TITLE)}
      lead={t({
        en: 'That address doesn’t exist, or the link is missing a piece. Today’s puzzles are still waiting.',
        es: 'Esa dirección no existe o al enlace le falta un trozo. Los retos de hoy te siguen esperando.',
      })}
    >
      <p>
        <a className="btn btn--primary" href={url('/')}>
          {t({ en: 'See today’s puzzles', es: 'Ver los retos de hoy' })}
        </a>
      </p>
    </PageShell>
  );
}
