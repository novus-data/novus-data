import type { ReactNode } from 'react';

import { Container } from '@/components/container';

/**
 * The opening of every interior page: a white band across the window with one h1
 * and an optional line or two under it. Full width, so an interior page starts
 * the way the home page does instead of as a column of text on a tint.
 */
export function PageHeader({
  title,
  lede,
  eyebrow,
  actions,
  width = 'page',
}: {
  title: ReactNode;
  lede?: ReactNode;
  /** Used only where it carries information, such as an issue number. */
  eyebrow?: ReactNode;
  /** One or two buttons, for a page that has something to open. */
  actions?: ReactNode;
  /**
   * Must match the container the page body uses. A heading in the wide
   * container above body copy in the reading container leaves the h1 and the
   * prose on two different left edges, which reads as a mistake.
   */
  width?: 'page' | 'reading';
}) {
  return (
    <div className="page-band">
      <Container width={width} className="py-10 sm:py-14">
        {eyebrow ? <p className="kicker kicker-muted mb-3">{eyebrow}</p> : null}
        <h1 className="max-w-[24ch] text-title text-fg">{title}</h1>
        {lede ? <div className="mt-4 max-w-[62ch] text-subhead text-muted">{lede}</div> : null}
        {actions ? <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div> : null}
      </Container>
    </div>
  );
}
