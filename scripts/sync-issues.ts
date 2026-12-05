/**
 * Pull new issues from the Beehiiv RSS feed into content/issues/.
 *
 * This is the only code in the project that touches Beehiiv, and it runs by
 * hand — never at build time, never at request time. Whatever it writes into
 * content/issues/ is owned by this repository from then on.
 *
 *   npm run sync-issues                  fetch and write anything new
 *   npm run sync-issues -- --dry-run     report what would be written
 *   npm run sync-issues -- --force slug  re-pull and overwrite one issue
 *
 * Existing files are never overwritten without --force, because a local file
 * may have been hand-edited to fix a typo and that edit is the better copy.
 *
 * IMPORTANT: a Beehiiv feed carries only a window of recent items — commonly
 * about twenty. Sync promptly after each send. An issue that ages out of the
 * window cannot be recovered by this script and has to be written by hand.
 */

import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { XMLParser } from 'fast-xml-parser';
import matter from 'gray-matter';
import sanitizeHtml from 'sanitize-html';

import { POST_KIND_LABELS, kindFor, postPath, type PostKind } from '@/lib/content/types';

import { loadEnvLocal, plural, yamlString } from './lib/cli';

const ISSUES_DIR = path.join(process.cwd(), 'content', 'issues');
const EXCERPT_TARGET_LENGTH = 200;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// --- argument parsing -------------------------------------------------------

interface Options {
  dryRun: boolean;
  forceSlug: string | null;
}

function parseArgs(argv: string[]): Options {
  const options: Options = { dryRun: false, forceSlug: null };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    // npm strips the first `--`, but a direct `tsx scripts/...` invocation
    // does not. Tolerate it either way.
    if (arg === '--') {
      continue;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--force') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        fail('--force needs the slug of the issue to overwrite, e.g. --force panama-transits-recover');
      }
      options.forceSlug = value;
      i += 1;
    } else if (arg.startsWith('--force=')) {
      options.forceSlug = arg.slice('--force='.length);
    } else {
      fail(`Unrecognised argument: ${arg}`);
    }
  }

  if (options.forceSlug !== null && !SLUG_PATTERN.test(options.forceSlug)) {
    fail('--force needs a non-empty URL-safe slug, e.g. --force panama-transits-recover.');
  }

  return options;
}

function fail(message: string): never {
  console.error(`\nsync-issues: ${message}\n`);
  process.exit(1);
}

// --- feed parsing -----------------------------------------------------------

interface FeedItem {
  title: string;
  link: string | null;
  guid: string | null;
  pubDate: string | null;
  description: string | null;
  contentHtml: string | null;
  coverImageUrl: string | null;
  categories: string[];
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…',
};

/**
 * Turn HTML character references into the characters they stand for. Only
 * for values stored as plain text (titles, excerpts); never for bodies,
 * which stay HTML.
 */
function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, ref: string) => {
    if (ref[0] === '#') {
      const code = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[ref.toLowerCase()] ?? match;
  });
}

/** Anything that might be a string in parsed XML, flattened to a string. */
function text(value: unknown): string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (typeof value === 'number') return String(value);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    // fast-xml-parser puts element text under #text when attributes exist.
    if (typeof record['#text'] === 'string') return record['#text'].trim() || null;
  }
  return null;
}

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function attribute(value: unknown, name: string): string | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const raw = record[`@_${name}`];
  return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : null;
}

function parseFeed(xml: string): FeedItem[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    trimValues: true,
    // Keep namespace prefixes so content:encoded and media:content stay
    // distinguishable from their unprefixed cousins.
    removeNSPrefix: false,
    // Treat every value as text. Without this a numeric-looking title or a
    // slug such as "2026" would come back as a number.
    parseTagValue: false,
    parseAttributeValue: false,
  });

  const parsed = parser.parse(xml) as Record<string, unknown>;
  const rss = parsed.rss as Record<string, unknown> | undefined;
  const channel = (rss?.channel ?? parsed.channel) as Record<string, unknown> | undefined;

  if (!channel) {
    fail('The feed parsed, but it has no <channel> element. Is the URL really an RSS feed?');
  }

  const rawItems = asArray(channel.item as Record<string, unknown> | Record<string, unknown>[]);

  return rawItems.map((item) => {
    const enclosure = item.enclosure;
    const mediaContent = item['media:content'];

    return {
      // Beehiiv escapes apostrophes in titles as &#39; inside CDATA, where an
      // XML parser leaves them alone. Titles are stored as plain text, so
      // decode them here; otherwise "China&#39;s" reaches every page.
      title: decodeEntities(text(item.title) ?? '') || 'Untitled',
      link: text(item.link),
      guid: text(item.guid),
      pubDate: text(item.pubDate),
      description: text(item.description),
      contentHtml: text(item['content:encoded']),
      coverImageUrl:
        attribute(enclosure, 'url') ??
        attribute(mediaContent, 'url') ??
        attribute(item['media:thumbnail'], 'url'),
      categories: asArray(item.category)
        .map((category) => text(category))
        .filter((category): category is string => category !== null),
    };
  });
}

// --- field derivation -------------------------------------------------------

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

/**
 * The final path segment of <link> is the published URL of the issue, so it is
 * the slug the outside world already uses. Falling back to the title only
 * happens when a feed item has no usable link.
 */
function deriveSlug(item: FeedItem): string {
  if (item.link) {
    try {
      const url = new URL(item.link);
      const segments = url.pathname.split('/').filter(Boolean);
      const last = segments[segments.length - 1];
      if (last) {
        const slug = slugify(decodeURIComponent(last));
        if (slug) return slug;
      }
    } catch {
      // Not a parseable URL; fall through to the title.
    }
  }

  return slugify(item.title) || 'issue';
}

/**
 * Only reads a number the title actually states. Never counts position in the
 * directory, because a numbering gap or a special issue would corrupt it.
 */
function deriveIssueNumber(title: string): number | null {
  const patterns = [/\bissue\s*#?\s*(\d{1,5})\b/i, /\bno\.?\s*(\d{1,5})\b/i, /#(\d{1,5})\b/];

  for (const pattern of patterns) {
    const match = title.match(pattern);
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value)) return value;
    }
  }

  return null;
}

function stripHtml(html: string): string {
  // sanitize-html re-escapes text (& becomes &amp;); an excerpt is plain text.
  return decodeEntities(sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Truncate at a word boundary near the target length; never mid-word. */
function deriveExcerpt(item: FeedItem): string | null {
  const source = item.description ?? item.contentHtml;
  if (!source) return null;

  const plain = stripHtml(source);
  if (!plain) return null;
  if (plain.length <= EXCERPT_TARGET_LENGTH) return plain;

  const clipped = plain.slice(0, EXCERPT_TARGET_LENGTH);
  const lastSpace = clipped.lastIndexOf(' ');
  const cut = lastSpace > EXCERPT_TARGET_LENGTH * 0.6 ? clipped.slice(0, lastSpace) : clipped;

  return `${cut.replace(/[,;:.\-–—]+$/, '')}…`;
}

function derivePublishedAt(item: FeedItem): string | null {
  if (!item.pubDate) return null;
  const date = new Date(item.pubDate);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// --- sanitisation -----------------------------------------------------------

/**
 * The allowlist. Everything not named here is dropped, including script,
 * style, iframe, every event handler and every inline style.
 */
const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'p', 'br', 'hr',
    'ul', 'ol', 'li',
    'a', 'strong', 'em', 'b', 'i', 'u', 's', 'sup', 'sub', 'span',
    'blockquote', 'figure', 'figcaption', 'img',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
    'code', 'pre',
  ],
  allowedAttributes: {
    // rel and target must be listed here as well as set in transformTags:
    // the allowlist is applied after the transform, so an attribute the
    // transform adds is stripped again unless it is permitted.
    a: ['href', 'title', 'rel', 'target'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  // Drop the contents of these entirely rather than leaving their text behind.
  nonTextTags: ['script', 'style', 'textarea', 'noscript', 'iframe'],
  transformTags: {
    // Outbound links are rel-hardened and open in a new tab, matching how the
    // same link behaves in the email.
    a: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, rel: 'noopener noreferrer', target: '_blank' },
    }),
    // Images stay plain <img> rather than going through next/image, which
    // would need a remotePatterns allowlist that breaks silently whenever the
    // newsletter CDN changes host.
    img: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, loading: 'lazy', decoding: 'async' },
    }),
  },
};

/**
 * The src of every image in a sanitised body that has no alt attribute.
 *
 * A screen reader announces an image with no alt by reading out its file
 * name, which for a newsletter CDN is a long hex string. An empty alt (`alt=""`)
 * is a different, deliberate thing: it marks the image as decorative and
 * screen readers skip it, so it is not reported here.
 *
 * Matching with a regular expression is safe only because this runs on
 * sanitize-html's output, never the raw feed. By then every tag has been
 * rebuilt from the allowlist: names are lowercase, values are double-quoted,
 * and a `"` or `>` inside a value has been escaped. So `<img ...>` is always a
 * real tag, and ` alt="` cannot appear inside some other attribute's value.
 * Text that mentions "<img" has become "&lt;img" and cannot match either.
 */
function imagesWithoutAlt(html: string | null): string[] {
  if (!html) return [];
  return (html.match(/<img\b[^>]*>/g) ?? [])
    .filter((tag) => !/\salt="/.test(tag))
    .map((tag) => tag.match(/\ssrc="([^"]*)"/)?.[1] ?? '(image with no src)');
}

/**
 * The src of every image in a sanitised body that is not inside a <figure>
 * whose caption credits it.
 *
 * Rule 3 was amended on 21 October 2026 to allow photographs, provided every
 * one carries its credit (WRITING.md section 4, rule 11). Beehiiv cannot
 * check a licence, and neither can this script, so this is a prompt rather
 * than a gate: it looks for the words a credit line uses ("Photo:",
 * "Credit", "Source:" or "Sources listed", a licence name, "public domain",
 * ©) in the figure's caption. A chart you made carries "Source: ..." and
 * passes, as it should.
 *
 * The same sanitised-output guarantee as above makes the regular expressions
 * safe: figures and captions are real, rebuilt tags by now.
 */
const CREDIT_WORDS = /photo\s*:|credit|sources?\s*(?::|listed)|©|\bcc[ -]?(?:by|0)\b|public domain|licen[cs]e|courtesy/i;

function imagesWithoutCredit(html: string | null): string[] {
  if (!html) return [];
  const credited = new Set<string>();
  for (const figure of html.match(/<figure\b[\s\S]*?<\/figure>/g) ?? []) {
    const caption = figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? '';
    if (!CREDIT_WORDS.test(caption.replace(/<[^>]+>/g, ' '))) continue;
    for (const tag of figure.match(/<img\b[^>]*>/g) ?? []) credited.add(tag);
  }
  return (html.match(/<img\b[^>]*>/g) ?? [])
    .filter((tag) => !credited.has(tag))
    .map((tag) => tag.match(/\ssrc="([^"]*)"/)?.[1] ?? '(image with no src)');
}

/**
 * Beehiiv's RSS feed appends a "Powered by beehiiv" link to every post, after
 * a rule and a line break (its URL carries utm_medium=post_rss). Nobody wrote
 * it: it is the feed's footer, not the post's, and on this site it read as
 * the last line of the article. Only that link, and the rule and breaks
 * directly before it, are removed, and only at the very end of the body.
 *
 * Matching with a regular expression is safe for the reason given at
 * imagesWithoutAlt below: this runs on sanitize-html's output, where every tag
 * has been rebuilt and every attribute value double-quoted.
 */
const FEED_FOOTER =
  /(?:\s*<br \/>)*\s*(?:<hr \/>)?\s*<a\b[^>]*\shref="https:\/\/www\.beehiiv\.com\/powered-by[^"]*"[^>]*>\s*Powered by beehiiv\s*<\/a>\s*$/i;

function sanitiseBody(html: string | null): string | null {
  if (!html) return null;
  const cleaned = sanitizeHtml(html, sanitizeOptions)
    // Removing a <script> or <style> block leaves the blank line it sat on.
    // Collapse those so the stored file stays readable for hand-editing.
    .replace(/(?:[ \t]*\r?\n){3,}/g, '\n\n')
    .trim()
    .replace(FEED_FOOTER, '')
    .trimEnd();
  const readableText = stripHtml(cleaned).replace(/&(?:nbsp|#0*160|#x0*a0);/gi, ' ').trim();
  // Empty markup is not an issue body. An image-only issue still has content.
  return readableText || /<img\b[^>]*\ssrc="[^"]+"/.test(cleaned) ? cleaned : null;
}

// --- writing ----------------------------------------------------------------

interface IssueFile {
  kind: PostKind;
  fileName: string;
  slug: string;
  contents: string;
}

function renderIssueFile(fields: {
  issueNumber: number | null;
  title: string;
  slug: string;
  publishedAt: string | null;
  excerpt: string | null;
  beehiivUrl: string | null;
  beehiivGuid: string | null;
  coverImageUrl: string | null;
  tags: string[];
  body: string | null;
}): string {
  const frontmatter = [
    '---',
    `issueNumber: ${fields.issueNumber === null ? 'null' : fields.issueNumber}`,
    `title: ${yamlString(fields.title)}`,
    `slug: ${yamlString(fields.slug)}`,
    `publishedAt: ${yamlString(fields.publishedAt)}`,
    `excerpt: ${yamlString(fields.excerpt)}`,
    `beehiivUrl: ${yamlString(fields.beehiivUrl)}`,
    `beehiivGuid: ${yamlString(fields.beehiivGuid)}`,
    `coverImageUrl: ${yamlString(fields.coverImageUrl)}`,
    fields.tags.length === 0
      ? 'tags: []'
      : `tags:\n${fields.tags.map((tag) => `  - ${yamlString(tag)}`).join('\n')}`,
    '---',
    '',
  ].join('\n');

  return `${frontmatter}${fields.body ?? ''}\n`;
}

interface ExistingIssue {
  fileName: string;
  guid: string | null;
  link: string | null;
}

/** Source identifiers stay separate: an opaque GUID is not necessarily a URL. */
function sourceIdentities(guid: string | null, link: string | null): string[] {
  const identities: string[] = [];
  if (guid) identities.push(`guid:${guid}`);
  if (link) identities.push(`link:${link}`);
  return identities;
}

/** Frontmatter slugs are permanent URLs; filenames only supply the sort prefix. */
async function readExisting(): Promise<{
  bySlug: Map<string, ExistingIssue>;
  byIdentity: Map<string, string>;
  maxPrefix: number;
}> {
  const bySlug = new Map<string, ExistingIssue>();
  const byIdentity = new Map<string, string>();
  let maxPrefix = 0;

  if (!existsSync(ISSUES_DIR)) return { bySlug, byIdentity, maxPrefix };

  for (const name of (await readdir(ISSUES_DIR)).sort()) {
    if (!name.endsWith('.md')) continue;
    const match = name.match(/^(\d+)-(.+)\.md$/);
    if (match) maxPrefix = Math.max(maxPrefix, Number(match[1]));

    let data: Record<string, unknown>;
    try {
      data = matter(await readFile(path.join(ISSUES_DIR, name), 'utf8')).data;
    } catch (error) {
      fail(`Cannot read frontmatter in content/issues/${name}: ${error instanceof Error ? error.message : String(error)}. Nothing was written.`);
    }

    const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
    if (!SLUG_PATTERN.test(slug)) {
      fail(`content/issues/${name} has no valid frontmatter slug. Fix it before syncing; nothing was written.`);
    }
    const duplicate = bySlug.get(slug);
    if (duplicate) {
      fail(`content/issues/${name} and ${duplicate.fileName} both use slug "${slug}". Resolve the duplicate permanent URL before syncing; nothing was written.`);
    }

    const existing = {
      fileName: name,
      guid: text(data.beehiivGuid),
      link: text(data.beehiivUrl) ?? text(data.externalUrl),
    };
    for (const identity of sourceIdentities(existing.guid, existing.link)) {
      const otherSlug = byIdentity.get(identity);
      if (otherSlug) {
        fail(`content/issues/${name} and ${bySlug.get(otherSlug)?.fileName} share a Beehiiv source identifier. Resolve the duplicate source before syncing; nothing was written.`);
      }
      byIdentity.set(identity, slug);
    }
    bySlug.set(slug, existing);
  }

  return { bySlug, byIdentity, maxPrefix };
}

// --- main -------------------------------------------------------------------

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  loadEnvLocal();

  const feedUrl = process.env.BEEHIIV_RSS_URL?.trim();
  if (!feedUrl) {
    fail(
      'BEEHIIV_RSS_URL is not set.\n' +
        '  Add it to .env.local (it is only ever read by this script, never by the site):\n' +
        '    BEEHIIV_RSS_URL=https://rss.beehiiv.com/feeds/Al3vKLY95D.xml',
    );
  }

  console.log(`Fetching ${feedUrl}`);

  let xml: string;
  try {
    const response = await fetch(feedUrl, {
      headers: { accept: 'application/rss+xml, application/xml, text/xml' },
    });
    if (!response.ok) {
      fail(`The feed returned HTTP ${response.status} ${response.statusText}. Nothing was written.`);
    }
    xml = await response.text();
  } catch (error) {
    // Never silent: a failed sync must be obvious in the terminal and must
    // exit non-zero so it cannot pass unnoticed in a script.
    fail(`Could not fetch the feed: ${error instanceof Error ? error.message : String(error)}`);
  }

  const items = parseFeed(xml);
  console.log(`Feed contains ${plural(items.length, 'item')}.`);

  if (items.length === 0) {
    if (options.forceSlug) fail(`--force ${options.forceSlug} matched no item in the feed. Nothing was written.`);
    console.log('Nothing to sync. Full-text support cannot be checked until an issue is published.');
    return;
  }

  const { bySlug, byIdentity, maxPrefix } = await readExisting();

  // Never suffix a permanent URL based on feed order. Match stored source
  // identifiers first, and stop on ambiguity rather than skipping a new issue.
  const seenSlugs = new Set<string>();
  const seenIdentities = new Set<string>();
  const resolved = items.map((item) => {
    const identities = sourceIdentities(item.guid, item.link);
    if (identities.length === 0) {
      fail(`Feed item "${item.title}" has neither a link nor a GUID. A stable source identifier is required; nothing was written.`);
    }
    const knownSlugs = new Set<string>();
    for (const identity of identities) {
      if (seenIdentities.has(identity)) {
        fail(`Feed item "${item.title}" repeats a source identifier. Check the feed for duplicate items; nothing was written.`);
      }
      seenIdentities.add(identity);
      const knownSlug = byIdentity.get(identity);
      if (knownSlug) knownSlugs.add(knownSlug);
    }
    if (knownSlugs.size > 1) {
      fail(`Feed item "${item.title}" matches different archived issues by GUID and link. Check their Beehiiv identifiers; nothing was written.`);
    }

    const slug = knownSlugs.values().next().value ?? deriveSlug(item);
    const existing = bySlug.get(slug);
    if (existing && knownSlugs.size === 0) {
      fail(`Feed item "${item.title}" derives slug "${slug}", already used by ${existing.fileName}, but its source identifiers do not match. Check beehiivUrl and beehiivGuid before syncing; nothing was written.`);
    }
    if (seenSlugs.has(slug)) {
      fail(`More than one feed item resolves to slug "${slug}". Give the posts distinct source URLs; nothing was written.`);
    }

    seenSlugs.add(slug);
    return { item, slug };
  });

  if (options.forceSlug && !resolved.some(({ slug }) => slug === options.forceSlug)) {
    fail(`--force ${options.forceSlug} matched no item in the feed. Nothing was written.`);
  }

  const toWrite: IssueFile[] = [];
  const skipped: string[] = [];
  const missingBodies: string[] = [];

  // New issues are numbered in publication order, so the filename prefix is a
  // reliable sort key even when the feed returns items newest-first.
  const pending = resolved
    .filter(({ slug }) => {
      if (options.forceSlug) return slug === options.forceSlug;
      const exists = bySlug.has(slug);
      if (exists) {
        skipped.push(slug);
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = derivePublishedAt(a.item) ?? '';
      const dateB = derivePublishedAt(b.item) ?? '';
      return dateA.localeCompare(dateB);
    });

  let nextPrefix = maxPrefix;

  for (const { item, slug } of pending) {
    const overwriting = bySlug.get(slug);
    // A forced re-pull keeps the file it already had, prefix included, so the
    // archive's sort order does not shift underneath a permanent URL.
    const fileName = overwriting?.fileName ?? `${String(++nextPrefix).padStart(4, '0')}-${slug}.md`;

    const body = sanitiseBody(item.contentHtml);
    const publishedAt = derivePublishedAt(item);

    if (!publishedAt) {
      console.warn(`  warning: ${slug} has no usable pubDate; publishedAt will be null.`);
    }
    if (!body) {
      console.warn(
        `  warning: ${slug} has no content:encoded body. The feed may carry summaries only.`,
      );
      missingBodies.push(slug);
      continue;
    }
    const noAlt = imagesWithoutAlt(body);
    if (noAlt.length > 0) {
      console.warn(
        `  warning: ${slug} has ${noAlt.length} image${noAlt.length === 1 ? '' : 's'} with no alt text. ` +
          'A screen reader will read out the file name instead.\n' +
          '           Describe each one in Beehiiv (or mark it decorative), then re-sync with\n' +
          `           npm run sync-issues -- --force ${slug}\n` +
          noAlt.map((src) => `             ${src}`).join('\n'),
      );
    }
    const noCredit = imagesWithoutCredit(body);
    if (noCredit.length > 0) {
      console.warn(
        `  warning: ${slug} has ${noCredit.length} image${noCredit.length === 1 ? '' : 's'} with no credit in a caption. ` +
          'Every photo must show its credit (WRITING.md section 4, rule 11).\n' +
          '           Add "Photo: <creator> / <source>, <licence>" as the caption in Beehiiv, then re-sync with\n' +
          `           npm run sync-issues -- --force ${slug}\n` +
          noCredit.map((src) => `             ${src}`).join('\n'),
      );
    }

    toWrite.push({
      fileName,
      slug,
      kind: kindFor(undefined, item.categories),
      contents: renderIssueFile({
        issueNumber: deriveIssueNumber(item.title),
        title: item.title,
        slug,
        publishedAt,
        excerpt: deriveExcerpt(item),
        // A temporary omission must not erase a known source identifier.
        beehiivUrl: item.link ?? overwriting?.link ?? null,
        beehiivGuid: item.guid ?? overwriting?.guid ?? null,
        coverImageUrl: item.coverImageUrl,
        tags: item.categories,
        body,
      }),
    });
  }

  if (missingBodies.length > 0) {
    fail(`${plural(missingBodies.length, 'issue')} has no usable content:encoded body after sanitisation. Nothing was written. Check the publication's full-text RSS output before retrying; descriptions are not substituted for bodies.`);
  }

  if (!options.dryRun && toWrite.length > 0) {
    await mkdir(ISSUES_DIR, { recursive: true });
    for (const file of toWrite) {
      await writeFile(path.join(ISSUES_DIR, file.fileName), file.contents, 'utf8');
    }
  }

  // --- summary --------------------------------------------------------------
  console.log('');
  console.log(`  items in feed   ${items.length}`);
  console.log(`  written         ${toWrite.length}${options.dryRun ? ' (dry run — nothing saved)' : ''}`);
  console.log(`  skipped         ${skipped.length} already present`);

  if (toWrite.length > 0) {
    console.log('');
    for (const file of toWrite) {
      // Where the post will appear, so a mis-tagged article is caught here
      // rather than found later in the briefing archive.
      const where = postPath(file);
      console.log(
        `  ${options.dryRun ? 'would write' : 'wrote'}  content/issues/${file.fileName}  → ${POST_KIND_LABELS[file.kind]}, ${where}`,
      );
    }
  }

  console.log('');
  console.log('Next: review the new files, then commit and push. Vercel deploys on push.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
