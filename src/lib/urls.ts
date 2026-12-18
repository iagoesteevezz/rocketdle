/** Clean-path routing under the site's base ('/rocketdle/'). App paths look like '/codex/cars'. */
const BASE = import.meta.env.BASE_URL ?? '/';

/** Href for an app path: url('/codex') → '/rocketdle/codex'. */
export const url = (path: string) => BASE + path.replace(/^\/+/, '');

/** The app path of a browser pathname, without trailing slash: '/rocketdle/codex/' → '/codex'. */
export const toPath = (pathname: string) => '/' + pathname.slice(BASE.length).replace(/\/+$/, '').replace(/^index\.html$/, '');

/** Full address of an app path, for links that leave the site (share texts, invites). */
export const absoluteUrl = (path = '/') => window.location.origin + url(path);

/** Navigates inside the app; App listens to popstate. */
export function go(path: string) {
  window.history.pushState(null, '', url(path));
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** Old '#/codex' links keep working: rewrites them to '/codex' in place. */
export function upgradeHashUrl() {
  if (window.location.hash.startsWith('#/')) window.history.replaceState(null, '', url(window.location.hash.slice(1)));
}
