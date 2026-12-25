import { articlesEnabled } from '@/config/launch';
import { publication } from '@/config/publication';
import { listArticles, listIssues, postPath } from '@/lib/content';
import { absoluteUrl } from '@/lib/env';

/**
 * Google's news sitemap: posts from the last two days, so its news crawler
 * finds a new one quickly. The main sitemap still lists everything.
 *
 * It cannot be fully static like the others. Google asks for posts under two
 * days old only, and a file built once would go on listing old ones, so it is
 * rebuilt hourly from the same archive. A quiet week gives a valid, empty list.
 */
export const revalidate = 3600;

const WINDOW_MS = 2 * 24 * 60 * 60 * 1000;

function xml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function GET() {
  const [briefings, articles] = await Promise.all([
    listIssues(),
    articlesEnabled ? listArticles() : Promise.resolve([]),
  ]);
  const now = Date.now();
  const recent = [...briefings, ...articles].filter((post) => {
    const age = now - Date.parse(post.publishedAt);
    // An unparseable date gives NaN, which fails both tests.
    return age >= 0 && age <= WINDOW_MS;
  });

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    ...recent.map((post) =>
      [
        '  <url>',
        `    <loc>${xml(absoluteUrl(postPath(post)))}</loc>`,
        '    <news:news>',
        '      <news:publication>',
        `        <news:name>${xml(publication.name)}</news:name>`,
        '        <news:language>en</news:language>',
        '      </news:publication>',
        `      <news:publication_date>${new Date(post.publishedAt).toISOString()}</news:publication_date>`,
        `      <news:title>${xml(post.title)}</news:title>`,
        '    </news:news>',
        '  </url>',
      ].join('\n'),
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
