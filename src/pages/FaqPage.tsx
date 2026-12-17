import type { CSSProperties, ReactNode } from 'react';
import { ChevronDown, MessageCircleQuestion } from 'lucide-react';
import { AUTHOR } from '../config';
import { useT } from '../lib/i18n';
import { ExtLink, PageLink } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';

const REPO = `https://github.com/${AUTHOR.github}/rocketdle`;

export default function FaqPage(_props: PageProps) {
  const t = useT();

  const faqs: { id: string; q: string; a: ReactNode }[] = [
    {
      id: 'reset',
      q: t({ en: 'When do new puzzles come out?', es: '¿Cuándo salen los retos nuevos?' }),
      a: (
        <p>
          {t({
            en: 'Every day at 00:00 UTC, for every mode at once. That is 01:00 in Spain in winter and 02:00 in summer. The countdown on the home screen and on ',
            es: 'Cada día a las 00:00 UTC, en todos los modos a la vez. En España es la 01:00 en invierno y las 02:00 en verano. La cuenta atrás de la portada y de ',
          })}
          <PageLink to="/how-to-play">{t({ en: 'How to play', es: 'Cómo se juega' })}</PageLink>
          {t({ en: ' shows exactly how long is left.', es: ' te dice exactamente cuánto falta.' })}
        </p>
      ),
    },
    {
      id: 'same',
      q: t({ en: 'Why does everyone get the same puzzle?', es: '¿Por qué a todo el mundo le sale el mismo reto?' }),
      a: (
        <p>
          {t({
            en: 'So you can compare results with friends. The answer is picked from the date (the UTC day number) with a fixed shuffle, right in your browser. No server decides it, and an item doesn’t come back until the whole pool has been used once.',
            es: 'Para que puedas comparar con tus amigos. La respuesta sale de la fecha (el número de día UTC) con un barajado fijo, en tu propio navegador. No la decide ningún servidor, y un objeto no se repite hasta que haya salido todo el resto.',
          })}
        </p>
      ),
    },
    {
      id: 'streak',
      q: t({ en: 'Did I lose my streak?', es: '¿He perdido mi racha?' }),
      a: (
        <>
          <p>
            {t({
              en: 'Your streak stays alive as long as you solved that mode’s daily puzzle today or yesterday (UTC). It resets if a whole UTC day goes by without a win, or if you run out of turns. Each mode has its own streak, and practice never counts.',
              es: 'Tu racha sigue viva mientras hayas resuelto el reto diario de ese modo hoy o ayer (UTC). Se reinicia si pasa un día UTC entero sin ganar o si te quedas sin turnos. Cada modo tiene su propia racha y la práctica nunca cuenta.',
            })}
          </p>
          <p>
            {t({
              en: 'Streaks live in this browser. Clearing site data, using a private window or switching device starts from zero, unless you move your progress with ',
              es: 'Las rachas se guardan en este navegador. Si borras los datos del sitio, usas una ventana privada o cambias de dispositivo, empiezas de cero, salvo que traslades tu progreso con ',
            })}
            <PageLink to="/save">{t({ en: 'Save & transfer', es: 'Guardar y transferir' })}</PageLink>.
          </p>
        </>
      ),
    },
    {
      id: 'past',
      q: t({ en: 'Can I play days I missed?', es: '¿Puedo jugar días que me perdí?' }),
      a: (
        <p>
          {t({ en: 'Yes. Every earlier puzzle since launch day is in ', es: 'Sí. Todos los retos anteriores desde el lanzamiento están en ' })}
          <PageLink to="/archive">{t({ en: 'Past days', es: 'Días anteriores' })}</PageLink>
          {t({
            en: '. For endless random rounds, every mode also has a Practice button.',
            es: '. Si quieres rondas al azar sin fin, cada modo tiene también un botón de Práctica.',
          })}
        </p>
      ),
    },
    {
      id: 'friends',
      q: t({ en: 'Can I play against my friends?', es: '¿Puedo jugar contra mis amigos?' }),
      a: (
        <p>
          {t({ en: 'Yes, two ways. ', es: 'Sí, de dos formas. ' })}
          <PageLink to="/match">{t({ en: 'Private matches', es: 'Partidas privadas' })}</PageLink>
          {t({
            en: ' let your group play the same puzzle of your own. ',
            es: ' permiten que tu grupo juegue un mismo reto vuestro. ',
          })}
          <PageLink to="/versus">{t({ en: 'Versus friends', es: 'Versus amigos' })}</PageLink>
          {t({
            en: ' puts your results side by side. Neither needs an account: you share a link.',
            es: ' pone vuestros resultados cara a cara. Ninguno necesita cuenta: basta con compartir un enlace.',
          })}
        </p>
      ),
    },
    {
      id: 'data',
      q: t({ en: 'Where does the item data come from?', es: '¿De dónde salen los datos de los objetos?' }),
      a: (
        <p>
          {t({ en: 'Item names, types and rarities come from ', es: 'Los nombres, tipos y rarezas salen de ' })}
          <ExtLink href="https://github.com/rocketleagueapi/items">rocketleagueapi/items</ExtLink>
          {t({ en: ' (LGPL-3.0), pictures from ', es: ' (LGPL-3.0), las imágenes de ' })}
          <ExtLink href="https://github.com/bitsfdb/OpenRLApi">OpenRLApi</ExtLink>
          {t({ en: ', and release dates and origins from ', es: ', y las fechas de salida y orígenes de ' })}
          <ExtLink href="https://rocket-league.com/items">RL Garage</ExtLink>
          {t({ en: ' and the ', es: ' y la ' })}
          <ExtLink href="https://rocketleague.fandom.com/">Rocket League Wiki</ExtLink>
          {t({ en: ' (CC BY-SA). Full credits on ', es: ' (CC BY-SA). Créditos completos en ' })}
          <PageLink to="/about">{t({ en: 'About', es: 'Acerca de' })}</PageLink>.
        </p>
      ),
    },
    {
      id: 'wrong',
      q: t({ en: 'An item’s data looks wrong. What do I do?', es: 'Los datos de un objeto parecen incorrectos. ¿Qué hago?' }),
      a: (
        <p>
          {t({
            en: 'It happens: some old items have patchy records. Tell us on ',
            es: 'Puede pasar: algunos objetos antiguos tienen datos incompletos. Avísanos en ',
          })}
          <PageLink to="/feedback">{t({ en: 'Feedback & bugs', es: 'Sugerencias y errores' })}</PageLink>
          {t({
            en: ' with “Wrong item data”, the item name and a source if you have one. A grey “?” cell means the data is simply missing, and it gives no hint either way.',
            es: ' con «Datos incorrectos», el nombre del objeto y una fuente si la tienes. Una celda gris con «?» significa que falta el dato, y no da pista en ningún sentido.',
          })}
        </p>
      ),
    },
    {
      id: 'offline',
      q: t({ en: 'Does it work on my phone? Offline?', es: '¿Funciona en el móvil? ¿Sin conexión?' }),
      a: (
        <p>
          {t({
            en: 'It is built for phones first, and you can add it to your home screen from the browser menu to get its own icon. There’s no offline mode: you need a connection to load the site and the item pictures. Your guesses themselves are checked in your browser and never sent anywhere.',
            es: 'Está pensado primero para el móvil, y puedes añadirlo a la pantalla de inicio desde el menú del navegador para tener su propio icono. No hay modo sin conexión: necesitas internet para cargar la web y las imágenes de los objetos. Tus intentos se comprueban en tu navegador y no se envían a ningún sitio.',
          })}
        </p>
      ),
    },
    {
      id: 'device',
      q: t({ en: 'How do I move my progress to another device?', es: '¿Cómo paso mi progreso a otro dispositivo?' }),
      a: (
        <p>
          {t({ en: 'Open ', es: 'Abre ' })}
          <PageLink to="/save">{t({ en: 'Save & transfer', es: 'Guardar y transferir' })}</PageLink>
          {t({
            en: ', copy your code or download the file, then paste or upload it on the other device. It replaces that device’s Rocketdle progress (stats, streaks, today’s turns and settings).',
            es: ', copia tu código o descarga el archivo y pégalo o súbelo en el otro dispositivo. Sustituye el progreso de Rocketdle de ese dispositivo (estadísticas, rachas, turnos de hoy y ajustes).',
          })}
        </p>
      ),
    },
    {
      id: 'official',
      q: t({ en: 'Is this an official Rocket League game?', es: '¿Es un juego oficial de Rocket League?' }),
      a: (
        <p>
          {t({
            en: 'No. Rocketdle is a free fan project. It is not affiliated with, endorsed or sponsored by Psyonix or Epic Games. Rocket League and its items belong to them. More in the ',
            es: 'No. Rocketdle es un proyecto fan gratuito. No está afiliado, respaldado ni patrocinado por Psyonix ni Epic Games. Rocket League y sus objetos son suyos. Más en el ',
          })}
          <PageLink to="/legal">{t({ en: 'Legal notice', es: 'Aviso legal' })}</PageLink>.
        </p>
      ),
    },
    {
      id: 'cookies',
      q: t({ en: 'Does it use cookies or track me?', es: '¿Usa cookies o me rastrea?' }),
      a: (
        <p>
          {t({
            en: 'No cookies, no analytics, no ads and no accounts. Your progress is saved in your browser’s local storage and never sent anywhere. The full list is in ',
            es: 'Sin cookies, sin analíticas, sin anuncios y sin cuentas. Tu progreso se guarda en el almacenamiento local de tu navegador y no se envía a ningún sitio. La lista completa está en ',
          })}
          <PageLink to="/privacy">{t({ en: 'Privacy', es: 'Privacidad' })}</PageLink>.
        </p>
      ),
    },
    {
      id: 'support',
      q: t({ en: 'How can I support Rocketdle?', es: '¿Cómo puedo apoyar Rocketdle?' }),
      a: (
        <p>
          {t({
            en: 'Share your result with your friends or team, star the ',
            es: 'Comparte tu resultado con tus amigos o tu equipo, dale una estrella al ',
          })}
          <ExtLink href={REPO}>{t({ en: 'repository on GitHub', es: 'repositorio en GitHub' })}</ExtLink>
          {t({ en: ', follow ', es: ', sigue a ' })}
          <ExtLink href={AUTHOR.url}>@{AUTHOR.github}</ExtLink>
          {t({ en: ' for new modes, and report anything odd on ', es: ' para ver los modos nuevos y avisa de cualquier fallo en ' })}
          <PageLink to="/feedback">{t({ en: 'Feedback & bugs', es: 'Sugerencias y errores' })}</PageLink>
          {t({ en: '. There’s nothing to pay for.', es: '. No hay nada que pagar.' })}
        </p>
      ),
    },
  ];

  return (
    <PageShell
      eyebrow={t({ en: 'Help', es: 'Ayuda' })}
      title={t({ en: 'Frequently asked questions', es: 'Preguntas frecuentes' })}
      lead={t({
        en: 'Short answers about puzzles, streaks, your data and the project.',
        es: 'Respuestas cortas sobre los retos, las rachas, tus datos y el proyecto.',
      })}
    >
      <div className="hp-faq">
        {faqs.map((f, i) => (
          <details key={f.id} className="hp-faq__item" id={`faq-${f.id}`} style={{ '--i': i } as CSSProperties}>
            <summary>
              <span className="hp-faq__num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="hp-faq__q">{f.q}</span>
              <ChevronDown className="hp-faq__chev" size={20} aria-hidden="true" />
            </summary>
            <div className="hp-faq__a">{f.a}</div>
          </details>
        ))}
      </div>

      <div className="hp-note" style={{ marginTop: 22 }}>
        <MessageCircleQuestion size={20} aria-hidden="true" />
        <p>
          {t({ en: 'Still stuck? Ask on ', es: '¿Sigues con dudas? Pregunta en ' })}
          <PageLink to="/feedback">{t({ en: 'Feedback & bugs', es: 'Sugerencias y errores' })}</PageLink>
          {t({ en: ' or see ', es: ' o mira ' })}
          <PageLink to="/contact">{t({ en: 'Contact', es: 'Contacto' })}</PageLink>.
        </p>
      </div>
    </PageShell>
  );
}
