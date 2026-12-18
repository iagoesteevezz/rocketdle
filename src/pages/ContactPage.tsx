import { CircleDot, MailX, MessagesSquare } from 'lucide-react';
import { AUTHOR } from '../config';
import { GithubIcon } from '../components/GithubIcon';
import { useT } from '../lib/i18n';
import { HelpCard, PageLink } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';
import { url } from '../lib/urls';

const REPO = `https://github.com/${AUTHOR.github}/rocketdle`;

export default function ContactPage(_props: PageProps) {
  const t = useT();
  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Help', es: 'Ayuda' })}
      title={t({ en: 'Contact', es: 'Contacto' })}
      lead={t({
        en: 'Rocketdle is a one-person fan project, and all contact goes through GitHub. It keeps every report public, searchable and in one place.',
        es: 'Rocketdle es un proyecto fan de una sola persona, y todo el contacto va por GitHub. Así cada mensaje queda público, se puede buscar y está en un solo sitio.',
      })}
    >
      <div className="hp-grid">
        <HelpCard
          icon={CircleDot}
          accent="orange"
          kicker={t({ en: 'Best for most things', es: 'Lo mejor para casi todo' })}
          title={t({ en: 'GitHub issues', es: 'Issues de GitHub' })}
          index={0}
          className="hp-action"
        >
          <p>
            {t({
              en: 'Bugs, ideas, wrong item data, questions, and takedown or rights requests. You need a free GitHub account to post.',
              es: 'Errores, ideas, datos incorrectos, preguntas y peticiones de retirada o de derechos. Necesitas una cuenta gratuita de GitHub para publicar.',
            })}
          </p>
          <div className="hp-action__foot">
            <a className="btn btn--primary btn--sm" href={url('/feedback')}>
              {t({ en: 'Write a report', es: 'Escribir un mensaje' })}
            </a>
            <a className="btn btn--ghost btn--sm" href={`${REPO}/issues`} target="_blank" rel="noreferrer">
              {t({ en: 'All issues', es: 'Todas las issues' })}
            </a>
          </div>
        </HelpCard>

        <HelpCard
          icon={MessagesSquare}
          accent="blue"
          kicker={t({ en: 'Who makes it', es: 'Quién lo hace' })}
          title={`@${AUTHOR.github}`}
          index={1}
          className="hp-action"
        >
          <p>
            {t({
              en: `Rocketdle is made by @${AUTHOR.github}. Follow on GitHub to see new modes first and what else is being built.`,
              es: `Rocketdle lo hace @${AUTHOR.github}. Sigue su perfil de GitHub para ver antes los modos nuevos y en qué más se está trabajando.`,
            })}
          </p>
          <div className="hp-action__foot">
            <a className="btn btn--github btn--sm" href={AUTHOR.url} target="_blank" rel="noreferrer">
              <GithubIcon size={16} /> {t({ en: 'GitHub profile', es: 'Perfil de GitHub' })}
            </a>
          </div>
        </HelpCard>

        <HelpCard
          icon={MailX}
          accent="neutral"
          kicker={t({ en: 'Heads-up', es: 'Aviso' })}
          title={t({ en: 'No email, no form', es: 'Sin email ni formulario' })}
          index={2}
          className="hp-action"
        >
          <p>
            {t({
              en: 'There’s no contact email or form on this site, and nobody from Rocketdle will ever message you asking for your Epic or Steam account. Rocketdle has no accounts at all.',
              es: 'En esta web no hay email de contacto ni formulario, y nadie de Rocketdle te escribirá nunca pidiendo tu cuenta de Epic o Steam. Rocketdle no tiene cuentas.',
            })}
          </p>
          <div className="hp-action__foot">
            <PageLink to="/faq">{t({ en: 'Read the FAQ first', es: 'Mira antes las preguntas frecuentes' })}</PageLink>
          </div>
        </HelpCard>
      </div>
    </PageShell>
  );
}
