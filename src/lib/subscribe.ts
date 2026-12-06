import { publication } from '@/config/publication';

/**
 * The one subscribe-by-email link, so its subject and body are defined once.
 * Sending it from the address being subscribed is the evidence that its owner
 * asked, which a typed-in address on a form would not be.
 */
export function subscribeMailto(email: string): string {
  const subject = encodeURIComponent('Subscribe');
  const body = encodeURIComponent(`Please add me to ${publication.newsletter.name}.`);
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

/**
 * The Beehiiv sign-up link tagged with where on the site the reader pressed
 * it, so Beehiiv's acquisition report can say which page a subscriber came
 * from. Beehiiv reads the utm_ parameters on its hosted sign-up page. The tag
 * names a page, never a reader: nothing about the visitor goes into the URL.
 * A base that does not parse as a URL is returned unchanged.
 */
export function taggedSubscribeUrl(base: string, campaign: string): string {
  try {
    const url = new URL(base);
    url.searchParams.set('utm_source', 'novusdata.news');
    url.searchParams.set('utm_medium', 'site');
    url.searchParams.set('utm_campaign', campaign);
    return url.toString();
  } catch {
    return base;
  }
}
