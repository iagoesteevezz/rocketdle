import { translate } from './i18n';
import { msUntilNextUtcMidnight, utcDayNumber } from './seed';
import { readJSON, writeJSON, type Lang } from './storage';
import { go } from './urls';

/**
 * "New puzzles are live" reminders, without a push server: while Rocketdle is open in any tab,
 * a timer fires right after 00:00 UTC and shows a local notification. Several open tabs agree
 * through localStorage, so only one of them notifies per day.
 */

export type NotifySupport = 'unsupported' | 'insecure' | 'default' | 'granted' | 'denied';

interface NotifyEnv {
  hasNotification: boolean;
  isSecureContext: boolean;
  permission?: NotificationPermission;
}

/** What the notifications toggle can do in this browser. */
export function notifySupport(env: NotifyEnv = readEnv()): NotifySupport {
  if (!env.hasNotification) return 'unsupported';
  if (!env.isSecureContext) return 'insecure';
  return env.permission ?? 'default';
}

function readEnv(): NotifyEnv {
  const has = typeof window !== 'undefined' && 'Notification' in window;
  return {
    hasNotification: has,
    isSecureContext: typeof window !== 'undefined' && window.isSecureContext !== false,
    permission: has ? Notification.permission : undefined,
  };
}

/** Asks the browser for permission. Resolves true only if notifications are allowed. */
export async function requestNotify(): Promise<boolean> {
  if (notifySupport() === 'unsupported') return false;
  try {
    return (await Notification.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

/** Longest single wait: short enough that a laptop waking from sleep catches up quickly. */
export const MAX_WAIT_MS = 10 * 60 * 1000;

/** How long to wait before checking again: until just past midnight UTC, capped at MAX_WAIT_MS. */
export function nextCheckDelay(now: Date = new Date()): number {
  return Math.min(msUntilNextUtcMidnight(now) + 1500, MAX_WAIT_MS);
}

/**
 * Should this tab announce `day`? Only once the day has moved past the one the tab started on
 * (no notification on page load) and only if no other tab already announced it.
 */
export function shouldAnnounce(day: number, startDay: number, lastAnnounced: number): boolean {
  return day > startDay && day > lastAnnounced;
}

const NOTIFIED_KEY = 'notify:lastDay';

export const NOTIFY_TEXT = {
  title: { en: 'New Rocketdle puzzles are live', es: 'Ya hay nuevos retos de Rocketdle' },
  body: {
    en: 'All four daily modes have reset. Keep your streak going.',
    es: 'Los cuatro modos diarios se han renovado. Que no se corte tu racha.',
  },
};

function show(lang: Lang) {
  const title = translate(NOTIFY_TEXT.title, lang);
  const options: NotificationOptions = {
    body: translate(NOTIFY_TEXT.body, lang),
    icon: `${import.meta.env.BASE_URL}apple-touch-icon.png`,
    tag: 'rocketdle-daily',
  };
  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      go('/');
      n.close();
    };
  } catch {
    // Some mobile browsers only allow notifications from a service worker; there's none here.
  }
}

/** Starts the daily reminder loop. Returns a cleanup function. */
export function startNotifyScheduler(getLang: () => Lang): () => void {
  const startDay = utcDayNumber();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const check = () => {
    const day = utcDayNumber();
    const last = readJSON(NOTIFIED_KEY, { day: 0 }).day;
    if (notifySupport() === 'granted' && shouldAnnounce(day, startDay, last)) {
      writeJSON(NOTIFIED_KEY, { day });
      show(getLang());
    }
    timer = setTimeout(check, nextCheckDelay());
  };

  timer = setTimeout(check, nextCheckDelay());
  // Timers stall while a device sleeps; check again as soon as the tab is visible.
  const onVisible = () => {
    if (document.visibilityState !== 'visible') return;
    clearTimeout(timer);
    check();
  };
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
