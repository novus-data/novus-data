import clsx from 'clsx';
import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * The site's buttons: square-cornered boxes, never rounded pills.
 *
 * Only one weight is loud. `primary` is for the one thing a page wants a reader
 * to do: subscribe, or open the Radar on the Radar's own page. `secondary` is
 * the outlined button beside it. `quiet` is a hairline outline for a third
 * option. Two solid buttons on one screen compete, so a page has one.
 *
 * Tap target is at least 44px tall at every size (py-3 + line height).
 */
const shared =
  'inline-flex min-h-[2.875rem] items-center justify-center border px-5 py-3 font-sans text-[0.9375rem] font-semibold transition-colors duration-200';

// Primary is chart magenta (7.3:1 under white text): on a nautical chart it is
// the ink for whatever a navigator has to act on. `hull` is the outlined button
// for a navy band, where the other three would disappear.
const variants = {
  primary: 'border-mark bg-mark text-surface hover:border-mark-strong hover:bg-mark-strong',
  secondary: 'border-fg bg-surface text-fg hover:bg-fg hover:text-surface',
  quiet: 'border-rule bg-transparent text-fg hover:bg-surface-2 hover:border-accent',
  hull: 'border-hull-text bg-transparent text-surface hover:bg-surface hover:text-hull',
} as const;

export type ActionVariant = keyof typeof variants;

export function ActionLink({
  href,
  children,
  variant = 'primary',
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: ActionVariant;
  className?: string;
}) {
  return (
    <Link href={href} className={clsx(shared, variants[variant], className)}>
      {children}
    </Link>
  );
}

export function ExternalActionLink({
  href,
  children,
  variant = 'primary',
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: ActionVariant;
  className?: string;
}) {
  return (
    <a
      href={href}
      rel="noopener noreferrer"
      target="_blank"
      className={clsx(shared, variants[variant], className)}
    >
      {children}
    </a>
  );
}

/** A button that opens the reader's mail client. No target: a new tab would be left empty. */
export function MailActionLink({
  href,
  children,
  variant = 'primary',
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: ActionVariant;
  className?: string;
}) {
  return (
    <a href={href} className={clsx(shared, variants[variant], className)}>
      {children}
    </a>
  );
}

/**
 * Shown in place of a subscribe control when no subscribe URL is configured.
 * A disabled control that explains itself beats a button that goes nowhere.
 */
export function UnavailableAction({ children }: { children: ReactNode }) {
  return (
    <span
      className={clsx(
        shared,
        'cursor-not-allowed border-dashed border-accent bg-transparent text-muted',
      )}
      aria-disabled="true"
    >
      {children}
    </span>
  );
}
