import { BadgeInfo, Copyright, FileWarning, Flag, Scale } from 'lucide-react';
import { AUTHOR } from '../config';
import { useT } from '../lib/i18n';
import { ExtLink, HelpCard, PageLink, TickList } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';

const REPO = `https://github.com/${AUTHOR.github}/rocketdle`;

export default function LegalPage(_props: PageProps) {
  const t = useT();
  return (
    <PageShell
      eyebrow={t({ en: 'Legal', es: 'Legal' })}
      title={t({ en: 'Legal notice', es: 'Aviso legal' })}
      lead={t({
        en: 'The short, plain version of who runs Rocketdle and whose things it uses.',
        es: 'La versión corta y clara de quién lleva Rocketdle y de quién son las cosas que usa.',
      })}
    >
      <div className="hp-stack">
        <HelpCard icon={BadgeInfo} accent="blue" title={t({ en: 'A fan project', es: 'Un proyecto fan' })} index={0}>
          <p>
            {t({
              en: 'Rocketdle is a free, non-commercial fan game made by an individual, ',
              es: 'Rocketdle es un juego fan gratuito y sin ánimo de lucro, hecho por una persona, ',
            })}
            <ExtLink href={AUTHOR.url}>@{AUTHOR.github}</ExtLink>
            {t({
              en: '. There are no ads, no purchases, no donations and no company behind it.',
              es: '. No tiene anuncios, ni compras, ni donaciones, ni ninguna empresa detrás.',
            })}
          </p>
          <p>
            <strong>
              {t({
                en: 'Rocketdle is not affiliated with, endorsed, sponsored or approved by Psyonix LLC or Epic Games, Inc.',
                es: 'Rocketdle no está afiliado, respaldado, patrocinado ni aprobado por Psyonix LLC ni Epic Games, Inc.',
              })}
            </strong>
          </p>
        </HelpCard>

        <HelpCard icon={Copyright} accent="orange" title={t({ en: 'Trademarks and artwork', es: 'Marcas y arte' })} index={1}>
          <p>
            {t({
              en: 'Rocket League, its logo, item names and item artwork are trademarks and copyrighted works of Psyonix LLC and Epic Games, Inc. They are used here only to identify the items the game is about. Every other name or mark belongs to its owner.',
              es: 'Rocket League, su logo, los nombres y el arte de los objetos son marcas y obras protegidas de Psyonix LLC y Epic Games, Inc. Aquí se usan solo para identificar los objetos de los que trata el juego. Cualquier otro nombre o marca pertenece a su dueño.',
            })}
          </p>
          <p>
            {t({
              en: 'The stadium photo in the background is an official Rocket League screenshot from its Steam store page, © Psyonix / Epic Games.',
              es: 'La foto del estadio del fondo es una captura oficial de Rocket League de su página en Steam, © Psyonix / Epic Games.',
            })}
          </p>
        </HelpCard>

        <HelpCard icon={Scale} accent="blue" title={t({ en: 'Data and licences', es: 'Datos y licencias' })} index={2}>
          <TickList
            items={[
              <>
                <ExtLink href="https://github.com/rocketleagueapi/items">rocketleagueapi/items</ExtLink>
                {t({
                  en: ': item data, used under the GNU LGPL-3.0.',
                  es: ': datos de objetos, usados bajo la GNU LGPL-3.0.',
                })}
              </>,
              <>
                <ExtLink href="https://rocketleague.fandom.com/">Rocket League Wiki</ExtLink>
                {t({
                  en: ': release dates and origins, under CC BY-SA. Rocketdle’s release history data (src/data/history.json) is shared under CC BY-SA too.',
                  es: ': fechas de salida y orígenes, bajo CC BY-SA. Los datos de historial de Rocketdle (src/data/history.json) también se comparten bajo CC BY-SA.',
                })}
              </>,
              <>
                <ExtLink href="https://rocket-league.com/items">RL Garage</ExtLink>
                {t({ en: ' and ', es: ' y ' })}
                <ExtLink href="https://github.com/bitsfdb/OpenRLApi">OpenRLApi</ExtLink>
                {t({
                  en: ': release dates, series and item pictures, credited to their sources.',
                  es: ': fechas de salida, series e imágenes de objetos, atribuidas a sus fuentes.',
                })}
              </>,
            ]}
          />
          <p className="muted">
            {t({ en: 'Full credits on ', es: 'Créditos completos en ' })}
            <PageLink to="/about">{t({ en: 'About', es: 'Acerca de' })}</PageLink>
            {t({ en: '. How your data is handled: ', es: '. Cómo se tratan tus datos: ' })}
            <PageLink to="/privacy">{t({ en: 'Privacy', es: 'Privacidad' })}</PageLink>.
          </p>
        </HelpCard>

        <HelpCard icon={Flag} accent="orange" title={t({ en: 'Takedown and corrections', es: 'Retiradas y correcciones' })} index={3}>
          <p>
            {t({
              en: 'If you own something used here and want it credited differently or removed, open an issue on ',
              es: 'Si eres titular de algo que se usa aquí y quieres que se atribuya de otra forma o se retire, abre una issue en ',
            })}
            <ExtLink href={`${REPO}/issues`}>{t({ en: 'GitHub', es: 'GitHub' })}</ExtLink>
            {t({
              en: ' saying what it is and where it appears. It will be handled as quickly as possible, and in good faith. The same goes for wrong item data.',
              es: ' indicando qué es y dónde aparece. Se atenderá lo antes posible y de buena fe. Lo mismo vale para datos incorrectos.',
            })}
          </p>
        </HelpCard>

        <HelpCard icon={FileWarning} accent="neutral" title={t({ en: 'Provided as is', es: 'Tal cual' })} index={4}>
          <p>
            {t({
              en: 'Rocketdle is provided “as is”, for fun, with no guarantees. Item data can be incomplete or wrong, the site may change or go offline, and progress saved in your browser can be lost (for example if you clear site data). Treat it as a game, not as a reference.',
              es: 'Rocketdle se ofrece “tal cual”, para pasar el rato, sin garantías. Los datos de los objetos pueden estar incompletos o mal, la web puede cambiar o dejar de estar disponible y el progreso guardado en tu navegador se puede perder (por ejemplo, si borras los datos del sitio). Tómatelo como un juego, no como una fuente de referencia.',
            })}
          </p>
        </HelpCard>
      </div>
      <p className="hp-meta">{t({ en: 'Last updated: 17 December 2026', es: 'Última actualización: 17 de diciembre de 2026' })}</p>
    </PageShell>
  );
}
