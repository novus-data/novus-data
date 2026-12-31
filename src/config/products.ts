/**
 * Everything Novus Data makes, in one list. The header's Products panel, the
 * /products page, the home page and the footer all read it, so a product added
 * here appears in all four and none of them can describe it differently.
 *
 * `status` has to be true on the day it ships. `planned` is for something that
 * does not exist: nothing may link to it as though it did (CLAUDE.md §13, the
 * alerts app). No product here carries a price: money needs both founders
 * (DECISIONS.md), and nothing on the site is withheld from a reader.
 *
 * Pure data, safe in client components.
 */
import { articlesEnabled, mancaleEnabled, portfolioEnabled, radarBetaEnabled, terminalEnabled } from '@/config/launch';
import { publication } from '@/config/publication';
import { terminal } from '@/config/terminal';

export type ProductStatus = 'available' | 'beta' | 'planned';

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  available: 'Available',
  beta: 'Beta 4',
  planned: 'Planned',
};

/** What a reader is trying to do, which is how the products are grouped. */
export const PRODUCT_GROUPS = [
  { id: 'see', label: 'See it on a map' },
  { id: 'look-up', label: 'Look up a company or a disruption' },
  { id: 'read', label: 'Read and watch' },
  { id: 'use', label: 'Put it in your own tools' },
] as const;

export type ProductGroupId = (typeof PRODUCT_GROUPS)[number]['id'];

export interface Product {
  id: string;
  name: string;
  group: ProductGroupId;
  status: ProductStatus;
  /** Where the product itself opens. */
  href: string;
  /** What the link to it says. */
  action: string;
  /** A few words, for the menu. */
  short: string;
  /** One or two sentences, for the products page. */
  description: string;
  /** Opens another site. */
  external?: boolean;
  /** A second page worth reaching from the same place. */
  also?: { href: string; label: string };
}

const ALL: Array<Product & { enabled?: boolean }> = [
  {
    id: 'trade-radar',
    name: 'Novus Trade Radar',
    group: 'see',
    status: 'beta',
    enabled: radarBetaEnabled,
    href: '/radar/beta-4',
    action: 'Open Radar Beta 4',
    short: 'The world chart of trade disruption',
    description:
      'A world chart of the disruptions we track. Pick a strait, a port or a company, and see what is happening there, who it reaches, how, and the source for each claim.',
    also: { href: '/radar', label: 'What is in Beta 4' },
  },
  {
    id: 'mancale',
    name: 'Mancalë Index',
    group: 'see',
    status: 'available',
    enabled: mancaleEnabled,
    href: '/mancale',
    action: 'Open the index',
    short: 'Ship traffic against the headlines',
    description:
      'Each week’s ship traffic at the main straits and canals, set against how loud the news about them was. It shows where the headlines and the ships disagree.',
    also: { href: '/mancale/scorecard', label: 'Its public scorecard' },
  },
  {
    id: 'register',
    name: 'Disruption register',
    group: 'look-up',
    status: 'available',
    href: '/disruptions',
    action: 'Open the register',
    short: 'What is going wrong, and since when',
    description:
      `Every disruption we track, with its status, the date we last reviewed it and the sources behind it. The ${
        radarBetaEnabled ? 'Radar, the company pages' : 'company pages'
      } and the filing search are built on this record.`,
  },
  {
    id: 'companies',
    name: 'Company exposure',
    group: 'look-up',
    status: 'available',
    href: '/entities',
    action: 'Search companies',
    short: 'Who a disruption reaches, and how',
    description:
      'Search a company, a ticker or an industry and see which disruptions reach it, how each one gets there, how sure we are and when we last checked.',
    also: { href: '/exposure', label: 'The exposure chart' },
  },
  {
    id: 'portfolio',
    name: 'My portfolio',
    group: 'look-up',
    status: 'available',
    enabled: portfolioEnabled,
    href: '/portfolio',
    action: 'Check my companies',
    short: 'Which disruptions reach the companies you follow',
    description:
      'List the companies you own or follow and see which open disruptions reach them, how, and the source for each. Your list stays in your browser.',
  },
  {
    id: 'filings',
    name: 'SEC filing search',
    group: 'look-up',
    status: 'available',
    href: '/filings',
    action: 'Search filings',
    short: 'What companies told the SEC',
    description:
      'Companies whose own SEC filings bear on a disruption we track, in plain words, with a link to each filing so you can read it yourself.',
    also: { href: '/filings/hormuz', label: 'The Hormuz filings on one page' },
  },
  {
    id: 'briefing',
    name: publication.newsletter.name,
    group: 'read',
    status: 'available',
    href: '/newsletter',
    action: 'See the newsletter',
    short: 'Our free newsletter',
    description: `What moved in the register and which companies it reaches, by email${
      publication.cadence ? ` ${publication.cadence}` : ''
    }. Free, with every past issue open to read.`,
    also: { href: '/briefings', label: 'Every past issue' },
  },
  {
    id: 'articles',
    name: 'Articles and reviews',
    group: 'read',
    status: 'available',
    enabled: articlesEnabled,
    href: '/articles',
    action: 'Read the articles',
    short: 'Longer pieces on one subject',
    description: 'Longer pieces that take one part of the supply chain and follow it from the port to the price.',
  },
  {
    id: 'video',
    name: 'Novus Data on YouTube',
    group: 'read',
    status: 'available',
    href: 'https://www.youtube.com/@NovusData',
    external: true,
    action: 'Watch on YouTube',
    short: 'Supply chains in under a minute',
    description: 'Short videos that take one chart or one price and explain what moved it.',
  },
  {
    id: 'data',
    name: 'Data and feeds',
    group: 'use',
    status: 'available',
    href: '/data',
    action: 'Get the data',
    short: 'The register as a spreadsheet or a feed',
    description:
      'The register as a spreadsheet and as JSON, and a feed for any company, industry or place, so a change reaches you without an account.',
    also: { href: '/follow', label: 'Follow by feed' },
  },
  {
    id: 'terminal',
    name: terminal.name,
    group: 'use',
    status: terminal.releases.length > 0 ? 'available' : 'planned',
    enabled: terminalEnabled,
    href: '/download',
    action: terminal.releases.length > 0 ? 'Get the app' : 'Read about it',
    short: 'The whole picture in one desktop app',
    description:
      `A free app for Mac and Windows with the live map, prices, news and which companies each disruption reaches, your own included, in one window.${
        terminal.releases.length > 0 ? '' : ' It is being tested and is not out yet.'
      }`,
  },
  {
    id: 'alerts',
    name: publication.alerts.name,
    group: 'use',
    status: 'planned',
    href: '/alerts',
    action: 'Read the plan',
    short: 'Notifications for the companies you follow',
    description:
      'Notifications on your phone when something changes for a company you follow. It is not built yet, and it has no date.',
  },
];

export const products: Product[] = ALL.filter((product) => product.enabled !== false);

export function productById(id: string): Product | null {
  return products.find((product) => product.id === id) ?? null;
}

/** The groups that have something in them, each with its products. */
export function productsByGroup(): Array<{ id: ProductGroupId; label: string; products: Product[] }> {
  return PRODUCT_GROUPS.map((group) => ({
    ...group,
    products: products.filter((product) => product.group === group.id),
  })).filter((group) => group.products.length > 0);
}
