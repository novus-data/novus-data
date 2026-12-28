import { visitorCounterEnabled } from '@/config/launch';

/**
 * Vercel Web Analytics, loaded the documented way for a site without the
 * `@vercel/analytics` package (CLAUDE.md §13). The script counts the first page
 * and every client-side change of path by itself.
 *
 * `beforeSend` cuts the query string and fragment from the page address before
 * it is sent: the company search puts what a reader typed in `?q=`. It is queued
 * before the script loads, so it applies to the first page view too.
 *
 * If what this sends ever changes, /privacy changes in the same commit.
 */
const queue = [
  'window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};',
  "window.va('beforeSend',function(e){return Object.assign({},e,{url:e.url.split(/[?#]/)[0]})});",
].join('');

export function VisitorCounter() {
  // A server component in the root layout, so this is read when the page is
  // built. Vercel sets VERCEL_ENV to 'production' only for the live site.
  if (!visitorCounterEnabled || process.env.VERCEL_ENV !== 'production') return null;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: queue }} />
      <script defer src="/_vercel/insights/script.js" />
    </>
  );
}
