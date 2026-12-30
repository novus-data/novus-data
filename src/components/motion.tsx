'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Plays an element's entrance when a reader scrolls to it.
 *
 * Any element with `data-reveal` takes part; the value names the movement and
 * globals.css defines it ("wipe" for a picture, "fill" for the gauges, "lines"
 * for a list). This component only says when: it marks an element that starts
 * below the fold as `waiting`, and as `in` once it is on screen.
 *
 * Nothing is hidden unless this has run. With no JavaScript, with reduced motion
 * asked for, in print, or for an element already on screen, the page is simply
 * the page. That is why the waiting state is set here and not in the HTML.
 */
export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
      (element) =>
        !element.dataset.revealState && element.getBoundingClientRect().top > window.innerHeight * 0.92,
    );
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Also true for an element jumped past by an anchor link or a fast scroll.
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
          (entry.target as HTMLElement).dataset.revealState = 'in';
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 },
    );

    for (const element of targets) {
      element.dataset.revealState = 'waiting';
      observer.observe(element);
    }

    // Paper has no scroll position.
    const showAll = () => {
      for (const element of targets) element.dataset.revealState = 'in';
      observer.disconnect();
    };
    window.addEventListener('beforeprint', showAll);
    return () => {
      window.removeEventListener('beforeprint', showAll);
      showAll();
    };
  }, [pathname]);

  return null;
}
