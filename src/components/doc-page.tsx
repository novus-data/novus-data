import Link from 'next/link';
import type { ReactNode } from 'react';

import { Container } from '@/components/container';

/**
 * A page a reader comes to for one answer: About, Press, Data, Alerts. Its
 * sections run down one readable column, with a list of them beside it that
 * stays in view, so nobody has to scroll a long page to find out what is on it.
 */
export function DocPage({
  contents,
  children,
}: {
  /** The sections, in page order. Each id is a DocSection on the page. */
  contents: Array<{ id: string; label: string }>;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-rule bg-surface">
      <Container className="grid gap-x-16 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="doc-contents print:hidden">
          <p className="font-semibold">On this page</p>
          <ul className="mt-2">
            {contents.map((item) => (
              <li key={item.id}>
                <Link href={`#${item.id}`} className="block py-1.5 text-muted hover:text-mark">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 lg:border-l lg:border-hairline lg:pl-16">{children}</div>
      </Container>
    </div>
  );
}

export function DocSection({
  id,
  title,
  footer,
  children,
}: {
  id: string;
  title: string;
  /** Where to go next from this section. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="doc-section">
      <h2 id={`${id}-title`} className="text-heading">
        {title}
      </h2>
      {children}
      {footer ? <p>{footer}</p> : null}
    </section>
  );
}
