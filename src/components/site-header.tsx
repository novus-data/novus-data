import { SiteNav } from '@/components/site-nav';

/**
 * The hull: a navy band with the logo and the menu, on every page.
 *
 * Not sticky. The menu is one flick away at any point, and a bar that follows a
 * reader down a phone screen costs a tenth of it.
 *
 * Hidden in print: a navigation bar on paper is a list of places the reader
 * cannot go. The footer keeps the name and the disclaimer, so a printed page
 * still says where it came from.
 */
export function SiteHeader() {
  return (
    <header className="on-hull relative z-30 bg-hull text-surface print:hidden">
      <SiteNav />
    </header>
  );
}
