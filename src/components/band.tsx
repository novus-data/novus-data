import clsx from 'clsx';
import type { ReactNode } from 'react';

import { Container } from '@/components/container';

/**
 * One full-width band of a company page: a heading, a line or two under it, and
 * whatever the band is for. White bands and tinted bands alternate, and `hull`
 * is the navy one, used at most twice on a page.
 */
export function Band({
  id,
  title,
  lede,
  actions,
  tone = 'ground',
  flush = false,
  children,
}: {
  id: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Links or a button, beside the heading where there is room. */
  actions?: ReactNode;
  tone?: 'ground' | 'white' | 'hull';
  /** Drops the bottom padding, for a band that ends in a picture. */
  flush?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={clsx(
        'band',
        tone === 'white' && 'band-white',
        tone === 'hull' && 'band-hull on-hull print:bg-surface print:text-fg',
        flush && '!pb-0',
      )}
    >
      <Container>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div>
            <h2 id={id} className="max-w-[24ch] scroll-mt-8 text-title">
              {title}
            </h2>
            {lede ? <p className="band-lede mt-4 max-w-[60ch] text-subhead">{lede}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">{actions}</div> : null}
        </div>
        {children ? <div className="mt-8 sm:mt-10">{children}</div> : null}
      </Container>
    </section>
  );
}
