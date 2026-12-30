/**
 * Every fact the site states about Novus Data and its author lives in this
 * file. Nothing factual is written inline in a page component.
 *
 * Why it is built this way
 * -----------------------
 * Rule 1 of the build brief forbids fabricated facts, and Rule 6 forbids
 * hand-edits when something changes. Centralising the facts satisfies both:
 * there is exactly one place to correct a claim, and a claim that has not
 * been supplied is `null` rather than invented.
 *
 * `INPUT_LEDGER` in ./input-ledger.ts records where each fact came from. A
 * fact marked `assumed` was drafted from the project description and still
 * needs the author's confirmation; a fact marked `unanswered` is `null` and the
 * site renders around its absence instead of filling the gap.
 *
 * This module is deliberately free of side effects, because it is imported by a
 * client component (the wordmark). The build-time readiness check that used to
 * live here now lives in ./input-ledger.ts, which only server code imports —
 * running a module-load assertion in the browser crashes hydration, which is
 * exactly what happened before it was moved.
 */

export interface AuthorProfile {
  /**
   * The stable key a register entry's `author` field points at. Lowercase,
   * URL-safe, and **permanent once any entry references it** — changing it
   * silently detaches every assessment that person made.
   *
   * It is never rendered. It exists so a file can name a person without
   * embedding a spelling that might later change.
   */
  id: string;
  /** Name exactly as it should appear in print. */
  name: string | null;
  /**
   * Short, verifiable, checkable-today statements. Nothing forthcoming,
   * nothing aspirational, no institutional affiliation that does not exist.
   * Rendered as sentences on /about, in order.
   */
  credentials: string[];
  /** One sentence in the person's own words, approved by them. Null renders nothing. */
  bio: string | null;
}

export interface Publication {
  name: string;
  /**
   * The home page's <title> and the title of a shared link to it. Longer than
   * `name` because a bare brand name tells a search result nothing. Keep it
   * under about 60 characters or search engines cut it.
   */
  homeTitle: string;
  /** One sentence. The single most repeated line on the site. */
  description: string;
  /** A few words for the footer, where the full sentence would repeat the page. */
  shortDescription: string;
  /** The home page's headline: what a reader can do here, in one sentence. */
  openingLine: string;
  /** The paragraph beneath it: what we track and what we stand behind. */
  openingBody: string;
  /** Why Novus Data exists, in one sentence. Used on / and /about. */
  mission: string;
  /** Slightly longer positioning paragraph, used on /about. */
  positioning: string;
  primaryReader: string;
  secondaryReaders: string[];
  /**
   * Publishing cadence as an adverb ("weekly", "twice a month"), or null if
   * no cadence has been fixed. When null the site never claims a schedule.
   */
  cadence: string | null;
  /**
   * How an issue is produced. Rendered as consecutive paragraphs on /about.
   * This is a claim about working method, so it has to be true — edit it to
   * match what actually happens rather than leaving a flattering draft.
   */
  methodology: string[];
  /**
   * The masthead, in masthead order.
   *
   * **The first entry is the editor**: the byline of record, the name a
   * production build refuses to run without, and the fallback author on any
   * register entry that does not name one. Everyone else is a contributor.
   *
   * This is an array rather than a single author because the site's whole
   * argument is that a claim can be traced to whoever made it. With more than
   * one person writing, a single site-wide byline stops being true — see the
   * per-entry `author` field in the register (CLAUDE.md §6a).
   */
  authors: AuthorProfile[];
  /**
   * Whether the site may mention an author's age, school, grade or student
   * status. This is each author's own decision, not the site's. Default false,
   * and it applies to everyone on the masthead.
   */
  discloseStudentStatus: boolean;
  /** The email briefing. One part of the site, not the whole of it. */
  newsletter: {
    name: string;
    /** Short enough for the front page strip and the briefing's share card. */
    headline: string;
    /** One sentence on what the email is, as distinct from the site. */
    description: string;
  };
  /** The alerts app, which does not exist yet. Copy must not imply it does. */
  alerts: {
    name: string;
    /** Null until there is a date worth announcing. */
    availableFrom: string | null;
  };
  /**
   * Why the site exists, told by one founder and signed with that name on
   * /about. Written from the founder's own words and approved by them: do not
   * reword it without asking. Null renders nothing.
   */
  founderStory: { authorId: string; paragraphs: string[] } | null;
  /**
   * What the publication is paid by, and by whom it is not. Rendered on /about.
   * Null renders nothing: a claim about independence that has not been
   * confirmed by the editor must not be published. Every sentence here has to be
   * true on the day it ships, and the page has to change before the facts do.
   */
  independence: string[] | null;
  /**
   * How mistakes are handled. On a site that names companies this is not
   * boilerplate — it is the thing that makes the rest of it credible.
   */
  corrections: string[];
  /** Shown in the footer and on /about. Not legal advice; a plain statement. */
  disclaimer: string;
}

export const publication: Publication = {
  name: 'Novus Data',

  homeTitle: 'Novus Data — supply chain disruption tracker and briefing',

  description:
    'Novus Data tracks supply chain disruptions and shows which companies each one reaches, with a dated source for every claim.',

  shortDescription: 'Which companies a supply chain disruption reaches, and how we know.',

  openingLine: 'See which companies a disruption reaches, and how much trade it stops.',

  openingBody:
    'Novus Data tracks what is going wrong at the world’s straits, canals, ports and borders. We name the companies each problem reaches and give the source for every claim.',

  mission:
    'To make disruption in physical trade legible to the people it reaches, early enough to act on and sourced well enough to trust.',

  positioning:
    'A disruption in physical trade reaches a company’s results by a route that can be traced. Novus Data keeps a register of what is going wrong across the shipping lanes, ports, chokepoints and trade rules that carry the world’s goods, and maps each problem to the companies and sectors it reaches, with the mechanism and the source stated every time.',

  primaryReader:
    'investors and analysts who need to know how a disruption in physical trade reaches prices, earnings and risk',

  secondaryReaders: [
    'procurement and logistics managers who plan around freight cost and transit time',
    'operators and founders whose landed costs move with shipping',
    'anyone following trade policy closely enough to need the detail',
  ],

  // Gavin's line of 27 October 2026, replaced on 27 November 2026 and again on
  // 5 December 2026: the Friday issue is dropped, so the newsletter goes out
  // on Wednesday and Sunday, for a while. Sunday is The Price Tag, sent at
  // 8:00 AM Eastern. The site states only the days; it reads as "Published on
  // Wednesdays and Sundays, by email" (subscribe panel).
  cadence: 'on Wednesdays and Sundays',

  methodology: [
    'Everything starts from primary sources wherever they exist: canal and port authority notices, customs and trade statistics, regulatory texts and official releases, and the filings and announcements of the companies involved. Trade press and carrier commentary are used to find stories, not to settle them.',
    'Every entry in the register carries the date it was last reviewed, and every company or sector named against a disruption carries four things: the mechanism by which the problem reaches it, how confident that assessment is, the date of the assessment, and at least one source you can follow. An assessment that cannot supply all four is not published — it is dropped by the site itself, not left to editorial discretion.',
    'The register is built by reading rather than modelling. Novus Data does not run a proprietary dataset behind it and does not publish forecasts dressed as numbers. The one calculated figure on the site, the Mancalë Index, is built from two public feeds by a method printed on its own page, and it describes the past week rather than predicting the next. Where something is uncertain, it is marked as inferred or estimated rather than stated flatly.',
    'The standard is deliberately awkward to meet. It is easy to write that a company is "exposed" to a problem; it is much harder to say by what mechanism, how well established that is, and when it was last checked. Requiring all of it means the chart fills slowly — and that anything on it is worth the space it takes.',
    'Novus Data publishes analysis and commentary. It is not investment advice, it is not a recommendation to buy or sell any security, and it is not a substitute for your own work.',
  ],

  authors: [
    {
      // The editor, confirmed by him on 24 September 2026. A production build
      // refuses to run while this name is null — see assertLaunchReady() in
      // ./input-ledger.ts.
      id: 'editor',
      name: 'Gavin McGreevy',
      // Only statements that are true and checkable today belong here.
      credentials: [],
      bio: 'Gavin McGreevy co-founded Novus Data because he wanted supply chain news that spent less time on headlines and politics and more on the economic effects.',
    },
    // Added on 13 October 2026, before the first register entry, so every
    // entry can say who made its assessment (DECISIONS.md, "Launch calls
    // passed to arowsom-oss"). The id is permanent once an entry uses it.
    {
      id: 'alex',
      name: 'Alex Rowsom',
      credentials: [],
      // Alex writes and approves this one.
      bio: null,
    },
  ],

  // Default is false and stays false unless the author says otherwise.
  // See the build brief, section 12.2: this is a strategic decision that
  // belongs to the author.
  discloseStudentStatus: false,

  newsletter: {
    name: 'The Novus Data Briefing',
    headline: 'Which companies a disruption reaches',
    description:
      'When a strait closes or a tariff lands, see which companies it reaches, how it reaches them, and the filing or report that says so.',
  },

  alerts: {
    name: 'Novus Data Alerts',
    // No date is announced until one is real.
    availableFrom: null,
  },

  // Gavin's own account, dictated and approved by him on 28 December 2026. The
  // last paragraph is a goal, and says so: none of it may be reworded to read
  // as something that already exists.
  founderStory: {
    authorId: 'editor',
    paragraphs: [
      'Novus Data started with a Bloomberg terminal. When I first used one, I found it overcomplicated, and I couldn’t shape it around the information I needed.',
      'The news had a different problem. Supply chain coverage focused far too much on headlines and the politics behind them, and much less on the economic impact.',
      'Alex and I have been friends our whole lives. We were both interested in AI, and we both wanted to build a company. At first we produced a ton of work and had no one to give it to. Once I realized that, I had to venture out of my established economics comfort zone and into the world of social media and publicity. I also shifted toward tools that stand out and that people can use, not just news, and I pulled in more news than before.',
      'Here’s what we’re building toward. Your phone greets you with what’s happening to your companies and alerts you to anything major. You read our newsletter, or one personalized for you. Then, while you drink your morning coffee, you click around a map of the world and see what’s going on with every ship.',
    ],
  },

  // Held off until both founders confirm it is true (see INPUT_LEDGER). The two
  // sentences below are statements about money, so they ship only once that has
  // happened. To switch the Independence section on, replace `null` with:
  //
  //   [
  //     'Novus Data has no sponsors, advertisers, affiliate links or paid placements, and takes no payment from any company it names.',
  //     'If that ever changes, this page changes first, and anything paid for is labelled as paid for.',
  //   ]
  independence: null,

  corrections: [
    'If something here is wrong, it gets corrected rather than quietly edited. A correction to a register entry is made on the entry itself, the review date is updated, and what changed is stated in the briefing that follows.',
    'Assessments are withdrawn as readily as they are published. If the evidence behind an exposure stops holding, the exposure is removed from the chart — a claim is only as good as the source under it, and there is no benefit to defending one that has stopped being true.',
    'Corrections are the most useful thing a reader can send, and they are read first.',
  ],

  disclaimer:
    'Novus Data publishes analysis and commentary, not investment advice. Nothing here is a recommendation to buy or sell any security.',
};

// --- the masthead, read back -------------------------------------------------
//
// These are pure functions over `publication.authors`. They live here rather
// than in a component so that every surface — /about, the home page, JSON-LD,
// the register, the scaffolder — answers "who wrote this" the same way.

/** The byline of record. The build refuses to run while this one has no name. */
export function editor(): AuthorProfile {
  return publication.authors[0];
}

/**
 * Everyone on the masthead whose name is actually known.
 *
 * An author entry with a null name is a placeholder, not a person, and nothing
 * on the site may render one as though it were — Rule 1 applies to people too.
 */
export function namedAuthors(): AuthorProfile[] {
  return publication.authors.filter((author) => Boolean(author.name));
}

/** True once there is more than one real person on the masthead. */
export function hasCoAuthors(): boolean {
  return namedAuthors().length > 1;
}

/**
 * Look up an author by the id a register entry carries.
 *
 * Returns null for an unknown id rather than inventing a person. Callers fall
 * back to the editor, which is the honest default: the publication stands
 * behind anything it publishes regardless of who drafted it.
 */
export function authorById(id: string | null | undefined): AuthorProfile | null {
  if (!id) return null;
  return publication.authors.find((author) => author.id === id && author.name) ?? null;
}

/**
 * Who recorded an entry: its named author, else the editor, who stands behind
 * anything the publication prints. Null only while the editor is unnamed.
 */
export function recordedBy(id: string | null | undefined): AuthorProfile | null {
  return authorById(id) ?? (editor().name ? editor() : null);
}

/**
 * Names as a reader would say them: "A", "A and B", "A, B and C".
 *
 * Null when nobody on the masthead is named, so the caller can render its own
 * "not supplied yet" state instead of an empty string that looks like a bug.
 */
export function formatAuthorNames(authors: AuthorProfile[] = namedAuthors()): string | null {
  const names = authors
    .map((author) => author.name)
    .filter((name): name is string => Boolean(name));

  if (names.length === 0) return null;
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;

  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
