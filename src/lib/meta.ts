/** Same shape as i18n's Text; declared here because the build config also reads this file. */
type Text = Record<'en' | 'es', string>;

/** Where the site lives. Link previews and the sitemap need full addresses. */
export const SITE_URL = 'https://iagoestevez.com/rocketdle/';

export interface RouteMeta {
  title: Text;
  description: Text;
}

/**
 * Tab title and search description of every fixed address. The app sets the title as you move around;
 * the build writes the English version into each page's HTML (vite.config.ts), which is what search
 * engines and link previews read.
 */
export const META: Record<string, RouteMeta> = {
  '': {
    title: { en: 'Rocketdle: the daily Rocket League guessing game', es: 'Rocketdle: el juego diario de adivinar de Rocket League' },
    description: {
      en: 'Four free daily puzzles with real Rocket League items: guess the item, the car silhouette, the goal explosion and which one is rarer.',
      es: 'Cuatro retos diarios gratis con objetos reales de Rocket League: adivina el objeto, la silueta del coche, la explosión de gol y cuál es más raro.',
    },
  },
  classic: {
    title: { en: 'Classic', es: 'Clásico' },
    description: {
      en: 'Guess the Rocket League item of the day from its type, rarity, year, season and origin. Eight guesses.',
      es: 'Adivina el objeto de Rocket League del día por su tipo, rareza, año, temporada y origen. Ocho intentos.',
    },
  },
  silhouette: {
    title: { en: 'Silhouette', es: 'Silueta' },
    description: {
      en: 'Name today’s Rocket League car from its shadow. Eight guesses, with hitbox hints.',
      es: 'Adivina el coche de Rocket League de hoy por su sombra. Ocho intentos, con pistas de hitbox.',
    },
  },
  explosion: {
    title: { en: 'Goal Explosion', es: 'Goal Explosion' },
    description: {
      en: 'Name the Rocket League goal explosion from a zoomed-in frame. Every miss pulls the camera back.',
      es: 'Adivina la explosión de gol de Rocket League por un fotograma ampliado. Cada fallo aleja la cámara.',
    },
  },
  rarer: {
    title: { en: 'Higher or Lower', es: 'Más o menos' },
    description: {
      en: 'Two Rocket League items face off: pick the rarer one. Ten matchups a day.',
      es: 'Dos objetos de Rocket League frente a frente: elige el más raro. Diez duelos al día.',
    },
  },
  archive: {
    title: { en: 'Past days', es: 'Días anteriores' },
    description: { en: 'Replay any past Rocketdle with that day’s exact puzzles.', es: 'Repite cualquier Rocketdle pasado con los retos exactos de ese día.' },
  },
  codex: {
    title: { en: 'Codex', es: 'Códice' },
    description: {
      en: 'Browse every Rocket League item in Rocketdle, with its picture, rarity, series and release date.',
      es: 'Consulta todos los objetos de Rocket League de Rocketdle, con su imagen, rareza, serie y fecha.',
    },
  },
  'codex/cars': {
    title: { en: 'Rocket League cars', es: 'Coches de Rocket League' },
    description: { en: 'Every Rocket League car body in Rocketdle, with its hitbox.', es: 'Todos los coches de Rocket League de Rocketdle, con su hitbox.' },
  },
  'codex/explosions': {
    title: { en: 'Rocket League goal explosions', es: 'Explosiones de gol de Rocket League' },
    description: { en: 'Every Rocket League goal explosion in Rocketdle, with its rarity.', es: 'Todas las explosiones de gol de Rocketdle, con su rareza.' },
  },
  yesterday: {
    title: { en: "Yesterday's answers", es: 'Respuestas de ayer' },
    description: { en: 'The solutions to yesterday’s four Rocketdle puzzles.', es: 'Las soluciones de los cuatro retos de Rocketdle de ayer.' },
  },
  versus: {
    title: { en: 'Versus friends', es: 'Contra tus amigos' },
    description: {
      en: 'Send friends a link with your Rocketdle results and see who needed fewer guesses.',
      es: 'Manda a tus amigos un enlace con tus resultados de Rocketdle y mirad quién necesitó menos intentos.',
    },
  },
  'my-stats': {
    title: { en: 'My statistics', es: 'Mis estadísticas' },
    description: { en: 'Your Rocketdle wins, averages and best streaks in every mode.', es: 'Tus victorias, medias y mejores rachas de Rocketdle en cada modo.' },
  },
  streak: {
    title: { en: 'My streak', es: 'Mi racha' },
    description: { en: 'Your daily Rocketdle streak and its rank, from Bronze to Supersonic Legend.', es: 'Tu racha diaria de Rocketdle y su rango, de Bronce a Leyenda Supersónica.' },
  },
  news: {
    title: { en: "What's new", es: 'Novedades' },
    description: { en: 'Latest changes to Rocketdle.', es: 'Últimos cambios de Rocketdle.' },
  },
  'how-to-play': {
    title: { en: 'How to play', es: 'Cómo se juega' },
    description: { en: 'The rules, colours and hints of every Rocketdle mode.', es: 'Las reglas, los colores y las pistas de cada modo de Rocketdle.' },
  },
  faq: {
    title: { en: 'FAQ', es: 'Preguntas frecuentes' },
    description: { en: 'When puzzles change, how streaks work and other questions about Rocketdle.', es: 'Cuándo cambian los retos, cómo van las rachas y otras dudas sobre Rocketdle.' },
  },
  feedback: {
    title: { en: 'Feedback & bugs', es: 'Sugerencias y bugs' },
    description: { en: 'Report a bug, a wrong item or an idea for Rocketdle.', es: 'Avisa de un fallo, de un dato mal o de una idea para Rocketdle.' },
  },
  about: {
    title: { en: 'About', es: 'Acerca de' },
    description: { en: 'What Rocketdle is, who makes it and where its item data comes from.', es: 'Qué es Rocketdle, quién lo hace y de dónde salen sus datos.' },
  },
  contact: {
    title: { en: 'Contact', es: 'Contacto' },
    description: { en: 'How to reach the maker of Rocketdle.', es: 'Cómo contactar con quien hace Rocketdle.' },
  },
  legal: {
    title: { en: 'Legal notice', es: 'Aviso legal' },
    description: { en: 'Legal notice of Rocketdle, an unofficial Rocket League fan project.', es: 'Aviso legal de Rocketdle, un proyecto fan no oficial de Rocket League.' },
  },
  privacy: {
    title: { en: 'Privacy', es: 'Privacidad' },
    description: { en: 'What Rocketdle stores in your browser, and what it never collects.', es: 'Qué guarda Rocketdle en tu navegador y qué no recoge nunca.' },
  },
};

const PRACTICE: Text = { en: 'practice', es: 'práctica' };
export const NOT_FOUND_TITLE: Text = { en: 'Page not found', es: 'Página no encontrada' };

/** Full tab title of an app path: '/classic/practice' → "Classic (practice) | Rocketdle". */
export function pageTitle(path: string, lang: keyof Text): string {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return META['']!.title[lang];
  // Addresses with extra parts (an archive day, a versus invite) use the title of their page.
  const meta = META[parts.slice(0, 2).join('/')] ?? META[parts[0]!];
  const name = (meta?.title ?? NOT_FOUND_TITLE)[lang];
  return `${name}${meta && parts[1] === 'practice' ? ` (${PRACTICE[lang]})` : ''} | Rocketdle`;
}
