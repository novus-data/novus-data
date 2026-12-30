import Link from 'next/link';

import { Container } from '@/components/container';
import { Wordmark } from '@/components/wordmark';
import { footerGroups } from '@/config/nav';
import { publication } from '@/config/publication';
import { env } from '@/lib/env';

const FOOTER_LINK =
  'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[0.9375rem] text-surface underline-offset-4 hover:underline lg:min-h-9';

/** Marks a link that leaves the site. Inline SVG, per the no-icon-library rule. */
function ExternalArrow() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 11 11"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 8 8 3M4 3h4v4" />
    </svg>
  );
}

/**
 * The hull below the waterline: a red boot-top, then navy. The same navy as the
 * header, so every page sits between the two.
 */
export function SiteFooter() {
  // Computed at render. The site is statically generated, so in practice this
  // is the year of the most recent deploy — and issues deploy regularly.
  const year = new Date().getUTCFullYear();

  const externalLinks = [
    // The channel Gavin posts Shorts to (his 12 December email).
    { href: 'https://www.youtube.com/@NovusData', label: 'YouTube' },
    env.beehiivHomeUrl ? { href: env.beehiivHomeUrl, label: 'Read on Beehiiv' } : null,
    env.beehiivFeedUrl ? { href: env.beehiivFeedUrl, label: 'RSS feed' } : null,
  ].filter((link): link is { href: string; label: string } => link !== null);

  return (
    <footer className="on-hull mt-24 bg-hull text-surface print:mt-8 print:bg-surface print:text-fg">
      <div className="h-4 border-y-[3px] border-surface bg-[var(--boot)] print:hidden" aria-hidden="true" />
      <Container className="py-12 sm:py-16 print:py-5">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-16">
          <div className="max-w-sm">
            <Wordmark className="h-12" />
            <p className="mt-5 text-[1.0625rem] text-hull-text print:text-muted">{publication.shortDescription}</p>
          </div>

          {/* Hidden in print: a link is the one thing paper cannot honour, whereas
              the name and the disclaimer below are what a forwarded page needs. */}
          <nav aria-label="Footer" className="print:hidden">
            <div className="grid grid-cols-2 gap-x-10 gap-y-9 sm:grid-cols-3 lg:gap-x-16">
              {footerGroups.map((group) => (
                <div key={group.heading}>
                  <p className="font-display text-[1.0625rem]">{group.heading}</p>
                  <ul className="mt-2">
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} className={FOOTER_LINK}>
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    {group.heading === 'Read and follow'
                      ? externalLinks.map((link) => (
                          <li key={link.href}>
                            <a href={link.href} rel="noopener noreferrer" target="_blank" className={FOOTER_LINK}>
                              {link.label}
                              <ExternalArrow />
                            </a>
                          </li>
                        ))
                      : null}
                  </ul>
                </div>
              ))}
            </div>
          </nav>
        </div>

        <div className="mt-12 border-t border-hull-rule pt-6 text-meta text-hull-text print:text-muted">
          <p className="max-w-[80ch]">{publication.disclaimer}</p>
          <p className="mt-2">
            <span data-numeric>&copy; {year}</span> {publication.name}
          </p>
        </div>
      </Container>
    </footer>
  );
}
