'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

import { Container } from '@/components/container';
import { SubscribeAction } from '@/components/subscribe-action';
import { Wordmark } from '@/components/wordmark';
import { primaryNav } from '@/config/nav';
import { headerCampaign } from '@/lib/subscribe';

/**
 * The masthead row and the mobile menu.
 *
 * The open menu sits in the document flow and pushes the page down rather than
 * floating over it. The header is not sticky, so there is nothing to gain from
 * an overlay, and an overlay clipping the first line of a headline reads like a
 * rendering fault. In flow there is no absolute positioning and no z-index to
 * reason about.
 */
export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [navigatedFrom, setNavigatedFrom] = useState(pathname);
  const panelId = useId();

  // Close the menu after navigating. Client-side navigation keeps this
  // component mounted, so without this the panel would stay open on the new
  // page. Adjusting state during render — rather than in an effect — is the
  // documented way to reset state when a prop-like value changes, and avoids
  // the extra render pass an effect would cost.
  if (pathname !== navigatedFrom) {
    setNavigatedFrom(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      <Container className="flex min-h-16 items-center gap-2 sm:min-h-[4.5rem] sm:gap-5 xl:gap-7">
        <Link href="/" className="mr-auto inline-flex items-center py-2">
          <Wordmark className="text-[1.0625rem] min-[360px]:text-[1.1875rem] sm:text-[1.25rem]" />
          <span className="sr-only">— home</span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-5 xl:gap-7">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={clsx(
                    'inline-flex min-h-11 items-center text-[0.9375rem] transition-colors',
                    isActive(item.href)
                      ? 'text-fg underline decoration-accent decoration-2 underline-offset-[0.45em]'
                      : 'text-muted hover:text-fg',
                  )}
                >
                  {item.label}
                  {item.suffix ? <span className="hidden lg:inline">&nbsp;{item.suffix}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <SubscribeAction header campaign={headerCampaign(pathname)} />

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="-mr-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 text-[0.9375rem] text-fg lg:hidden"
        >
          <MenuIcon open={open} />
          <span className="max-[350px]:sr-only">{open ? 'Close' : 'Menu'}</span>
        </button>
      </Container>

      <div id={panelId} hidden={!open} className="border-t border-hairline lg:hidden">
        <Container>
          <nav aria-label="Primary, mobile">
            <ul className="flex flex-col pb-3">
              {primaryNav.map((item) => (
                <li key={item.href} className="border-t border-hairline first:border-t-0">
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className={clsx(
                      'flex min-h-12 items-center text-[1.0625rem]',
                      isActive(item.href) ? 'text-fg' : 'text-muted',
                    )}
                  >
                    {item.label}
                    {item.suffix ? ` ${item.suffix}` : ''}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-hairline py-3">
            <Link
              href="/subscribe"
              className="flex min-h-12 items-center text-[1.0625rem] text-link underline underline-offset-4"
            >
              About the free briefing
            </Link>
          </div>
        </Container>
      </div>
    </>
  );
}

/** Inline SVG, per the no-icon-library and no-emoji rules. */
function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      {open ? (
        <>
          <line x1="3" y1="3" x2="13" y2="13" />
          <line x1="13" y1="3" x2="3" y2="13" />
        </>
      ) : (
        <>
          <line x1="2" y1="4.5" x2="14" y2="4.5" />
          <line x1="2" y1="11.5" x2="14" y2="11.5" />
        </>
      )}
    </svg>
  );
}
