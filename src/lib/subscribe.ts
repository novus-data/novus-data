import { publication } from '@/config/publication';
import { absoluteUrl } from '@/lib/env';
import { isHttpUrl } from '@/lib/url';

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
 * The name of a section, never an arbitrary path, search, company or reader.
 * Even a missing page can be reached with personal information in its URL.
 */
export function headerCampaign(path: string): string {
  if (path === '/') return 'home-header';
  const [, section, detail] = path.split('/');
  if (section === 'briefings') return detail ? 'briefing-header' : 'briefings-header';
  if (section === 'articles') return detail ? 'article-header' : 'articles-header';
  if (section === 'disruptions') return detail ? 'register-entry-header' : 'register-header';
  if (section === 'entities') return detail ? 'entity-header' : 'entities-header';
  if ([
    'mancale', 'monitor', 'exposure', 'filings', 'data', 'follow', 'subscribe',
    'products', 'radar', 'newsletter', 'about', 'press', 'contact',
  ].includes(section)) {
    return `${section}-header`;
  }
  return 'site-header';
}

// Links distributed outside the site use /subscribe?via=… . Only the fixed
// labels below may reach the hosted form. No raw query, referrer or cookie.
const invitations = new Map([
  ['linkedin', ['linkedin', 'social']],
  ['profile', ['linkedin', 'profile']],
  ['forward', ['reader', 'email']],
  ['share', ['reader', 'share']],
  ['partner', ['partner', 'newsletter']],
  ['club', ['club', 'referral']],
  ['qr', ['print', 'qr']],
  ['directory', ['directory', 'referral']],
]);

/** Preserve a known invitation through one sample read, without storage. */
export function samplePath(path: string, via?: string | null): string {
  return via && invitations.has(via) ? `${path}?via=${via}` : path;
}

export function taggedSubscribeUrl(base: string, campaign: string, via?: string | null): string | null {
  if (!isHttpUrl(base)) return null;
  const url = new URL(base);
  const invite = via ? invitations.get(via) : undefined;
  url.searchParams.set('utm_source', invite?.[0] ?? 'novusdata.news');
  url.searchParams.set('utm_medium', invite?.[1] ?? 'site');
  url.searchParams.set('utm_campaign', invite ? `briefing-${via}` : campaign);
  return url.toString();
}

/** The link is still meaningful when no schedule has been set. */
export const deliveryLine = publication.cadence
  ? `Free by email ${publication.cadence}.`
  : 'Free by email.';

/** A draft in the reader's own mail app. No recipient and no automatic send. */
export function forwardLink(title: string, path?: string, summary?: string): `mailto:${string}` {
  const body = shareText(title, 'forward', path, summary);
  return `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

export function shareText(title: string, via: 'forward' | 'share', path?: string, summary?: string): string {
  const note = path
    ? [title, summary, absoluteUrl(`${path}?via=${via}`)].filter(Boolean).join('\n')
    : publication.newsletter.description;
  const invite = `${publication.newsletter.name} · ${deliveryLine}\n${absoluteUrl(`/subscribe?via=${via}`)}`;
  return `${note}\n\n${invite}`;
}

export function signupDestination(
  mode: 'mailto' | 'beehiiv-link',
  contact: string | null,
  base: string | null,
  campaign: string,
  via?: string | null,
): string | null {
  if (mode === 'mailto' && contact) return subscribeMailto(contact);
  return base ? taggedSubscribeUrl(base, campaign, via) : null;
}
