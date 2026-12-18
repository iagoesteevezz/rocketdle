import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  CircleCheck,
  CircleQuestionMark,
  Flame,
  Infinity as InfinityIcon,
  Library,
  Megaphone,
  Menu,
  MessageSquare,
  MessagesSquare,
  Swords,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useT, type Text } from '../lib/i18n';
import { url } from '../lib/urls';
import './top-nav.css';

interface Entry {
  href: string;
  icon: LucideIcon;
  title: Text;
  note: Text;
}
interface Group {
  tone: 'purple' | 'orange' | 'green' | 'pink' | 'blue';
  title: Text;
  entries: Entry[];
}

const FRIENDS: Group[][] = [
  [
    {
      tone: 'green',
      title: { en: 'Play with friends', es: 'Jugar con amigos' },
      entries: [
        {
          href: url('/versus'),
          icon: Swords,
          title: { en: 'Challenge a friend', es: 'Reta a un amigo' },
          note: { en: 'Same puzzles, compare results with a link', es: 'Mismos retos, comparad con un enlace' },
        },
      ],
    },
  ],
];

/** Each inner array is one column of the panel. */
const MORE: Group[][] = [
  [
    {
      tone: 'purple',
      title: { en: 'Going further', es: 'Para seguir' },
      entries: [
        { href: url('/classic/practice'), icon: InfinityIcon, title: { en: 'Unlimited mode', es: 'Modo infinito' }, note: { en: 'Random puzzles, as many as you want', es: 'Retos al azar, todos los que quieras' } },
        { href: url('/yesterday'), icon: CircleCheck, title: { en: "Yesterday's answers", es: 'Respuestas de ayer' }, note: { en: 'The solutions of past days', es: 'Las soluciones de días pasados' } },
      ],
    },
    {
      tone: 'orange',
      title: { en: 'Codex', es: 'Códice' },
      entries: [{ href: url('/codex'), icon: Library, title: { en: 'Codex', es: 'Códice' }, note: { en: 'Every item, car and explosion', es: 'Todos los objetos, coches y explosiones' } }],
    },
  ],
  [
    {
      tone: 'green',
      title: { en: 'My progress', es: 'Mi progreso' },
      entries: [
        { href: url('/streak'), icon: Flame, title: { en: 'My streak', es: 'Mi racha' }, note: { en: 'Your calendar and how to keep it', es: 'Tu calendario y cómo mantenerla' } },
        { href: url('/archive'), icon: CalendarDays, title: { en: 'Past days', es: 'Días anteriores' }, note: { en: 'Replay earlier puzzles', es: 'Repite retos de otros días' } },
      ],
    },
  ],
  [
    {
      tone: 'pink',
      title: { en: 'News and feedback', es: 'Novedades y opiniones' },
      entries: [
        { href: url('/news'), icon: Megaphone, title: { en: "What's new", es: 'Novedades' }, note: { en: 'What has changed', es: 'Lo que ha cambiado' } },
        { href: url('/feedback'), icon: MessageSquare, title: { en: 'Feedback and bugs', es: 'Sugerencias y bugs' }, note: { en: 'An idea, a bug? Tell us', es: '¿Una idea, un fallo? Cuéntanoslo' } },
      ],
    },
    {
      tone: 'blue',
      title: { en: 'Help', es: 'Ayuda' },
      entries: [
        { href: url('/how-to-play'), icon: CircleQuestionMark, title: { en: 'How to play', es: 'Cómo se juega' }, note: { en: 'The rules of every mode', es: 'Las reglas de cada modo' } },
        { href: url('/faq'), icon: MessagesSquare, title: { en: 'FAQ', es: 'Preguntas frecuentes' }, note: { en: 'The usual questions', es: 'Las dudas habituales' } },
      ],
    },
  ],
];

const MENUS = [
  { id: 'friends', label: { en: 'With friends', es: 'Con amigos' }, columns: FRIENDS },
  { id: 'more', label: { en: 'More', es: 'Más' }, columns: MORE },
] as const;

const LINKS: { href: string; label: Text }[] = [
  { href: url('/'), label: { en: 'Play', es: 'Jugar' } },
  { href: url('/my-stats'), label: { en: 'My stats', es: 'Mis estadísticas' } },
];

function Columns({ columns }: { columns: readonly Group[][] }) {
  const t = useT();
  return (
    <>
      {columns.map((groups, i) => (
        <div key={i} className="tn-col">
          {groups.map((g) => (
            <section key={g.title.en} className={`tn-group tn-group--${g.tone}`}>
              <h2>{t(g.title)}</h2>
              <ul>
                {g.entries.map((e) => (
                  <li key={e.href}>
                    <a href={e.href} className="tn-entry">
                      <span className="tn-entry__icon" aria-hidden="true">
                        <e.icon size={20} />
                      </span>
                      <span>
                        <strong>{t(e.title)}</strong>
                        <small>{t(e.note)}</small>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ))}
    </>
  );
}

/** Header navigation: two links and two dropdown panels; one "menu" button on narrow screens. */
export function TopNav({ path }: { path: string }) {
  const t = useT();
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (id: string) => setOpen((o) => (o === id ? null : id));

  // With a mouse, panels open on hover; the short delay lets the pointer cross into the panel.
  const leaving = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(leaving.current), []);
  const hover = (e: React.PointerEvent, id: string | null) => {
    if (e.pointerType === 'mouse') setOpen(id);
  };
  const enterNav = () => window.clearTimeout(leaving.current);
  const leaveNav = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') leaving.current = window.setTimeout(() => setOpen(null), 180);
  };
  // Following a link to the current page doesn't change the route, so close on any link click too.
  const onClick = (e: React.MouseEvent) => (e.target as HTMLElement).closest('a') && setOpen(null);
  const menu = MENUS.find((m) => m.id === open);

  return (
    <nav ref={ref} className="tn" aria-label={t({ en: 'Main', es: 'Principal' })} onClick={onClick} onPointerEnter={enterNav} onPointerLeave={leaveNav}>
      <div className="tn-bar">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} onPointerEnter={(e) => hover(e, null)} className="tn-item" aria-current={url(path) === l.href ? 'page' : undefined}>
            {t(l.label)}
          </a>
        ))}
        {MENUS.map((m) => (
          <button key={m.id} type="button" className="tn-item" aria-expanded={open === m.id} onPointerEnter={(e) => hover(e, m.id)}
            // A mouse already opened it on hover, so its click must not close it again; keyboard and touch toggle.
            onClick={(e) => ((e.nativeEvent as PointerEvent).pointerType === 'mouse' ? setOpen(m.id) : toggle(m.id))}
          >
            {t(m.label)} <ChevronDown size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="icon-btn tn-burger"
        aria-expanded={open === 'all'}
        aria-label={t({ en: 'Menu', es: 'Menú' })}
        onClick={() => toggle('all')}
      >
        {open === 'all' ? <X size={20} /> : <Menu size={20} />}
      </button>

      {menu && (
        <div className={`tn-panel tn-panel--${menu.id}`}>
          <Columns columns={menu.columns} />
        </div>
      )}
      {open === 'all' && (
        <div className="tn-panel tn-panel--all">
          <div className="tn-col">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="tn-item">
                {t(l.label)}
              </a>
            ))}
          </div>
          <Columns columns={[...FRIENDS, ...MORE]} />
        </div>
      )}
    </nav>
  );
}
