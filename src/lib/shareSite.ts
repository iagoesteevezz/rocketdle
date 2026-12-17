/** Public address of the site, used when sharing it. */
export const SITE_URL = 'https://iagoestevez.com/rocketdle/';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Native share sheet on touch devices that have one, otherwise copy the link to the clipboard. */
export async function shareSite(text: { title: string; text: string }): Promise<ShareOutcome> {
  // Desktop share sheets are clunky; there a copied link is what people expect.
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (touch && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: text.title, text: text.text, url: SITE_URL });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Fall through to the clipboard (e.g. share blocked by permissions policy).
    }
  }
  try {
    await navigator.clipboard.writeText(SITE_URL);
    return 'copied';
  } catch {
    return 'failed';
  }
}
