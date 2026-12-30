/**
 * Site navigation. The header, the mobile menu, the footer and the sitemap all
 * read from here and from ./products, so adding a section to the site is one edit.
 *
 * The header leads with what the company makes. "Products" opens a panel that
 * lists every one of them, so nothing has to fight for a place in the row.
 */

import {
  articlesEnabled,
  mancaleEnabled,
  monitorEnabled,
  portfolioEnabled,
  radarBetaEnabled,
  terminalEnabled,
} from '@/config/launch';
import { terminal } from '@/config/terminal';

export interface NavItem {
  href: string;
  label: string;
  /** Other sections that belong under this one, so the header can say where you are. */
  covers?: string[];
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}

/**
 * The links beside the Products button. With the button that makes five, the
 * number both founders settled on for a first visit (25 December 2026).
 */
export const primaryNav: NavItem[] = [
  ...(radarBetaEnabled ? [{ href: '/radar', label: 'Trade Radar' }] : []),
  { href: '/disruptions', label: 'Disruptions' },
  { href: '/newsletter', label: 'Newsletter', covers: ['/briefings', '/articles', '/subscribe'] },
  { href: '/about', label: 'Company', covers: ['/contact', '/press', '/coverage', '/privacy'] },
];

/**
 * Shown in the footer, in labelled groups. Home is not in a group: the logo
 * above them is the way home.
 */
export const footerGroups: NavGroup[] = [
  {
    heading: 'Products',
    items: [
      { href: '/products', label: 'All products' },
      ...(radarBetaEnabled
        ? [
            { href: '/radar', label: 'Trade Radar' },
            { href: '/radar/beta-4', label: 'Radar Beta 4' },
          ]
        : []),
      { href: '/disruptions', label: 'Disruption register' },
      { href: '/entities', label: 'Companies' },
      ...(portfolioEnabled ? [{ href: '/portfolio', label: 'My portfolio' }] : []),
      { href: '/exposure', label: 'Exposure chart' },
      // Assessments that rest on a company's own SEC filing, searchable.
      { href: '/filings', label: 'SEC filings' },
      { href: '/filings/hormuz', label: 'Hormuz in SEC filings' },
      ...(mancaleEnabled ? [{ href: '/mancale', label: 'Mancalë Index' }] : []),
      ...(monitorEnabled ? [{ href: '/monitor', label: 'Monitor' }] : []),
      ...(terminalEnabled
        ? [{ href: '/download', label: terminal.releases.length > 0 ? terminal.name : `${terminal.name}, planned` }]
        : []),
    ],
  },
  {
    heading: 'Read and follow',
    items: [
      { href: '/newsletter', label: 'Newsletter' },
      { href: '/briefings', label: 'Past issues' },
      ...(articlesEnabled ? [{ href: '/articles', label: 'Articles' }] : []),
      { href: '/subscribe', label: 'Subscribe' },
      // Feeds for one company, industry or place: the working part of Alerts.
      { href: '/follow', label: 'Follow by feed' },
      // The register as files (register.csv, register.json).
      { href: '/data', label: 'Data and downloads' },
    ],
  },
  {
    heading: 'Company',
    items: [
      { href: '/about', label: 'About' },
      { href: '/coverage', label: 'What we cover' },
      { href: '/press', label: 'Press and brand' },
      { href: '/alerts', label: 'Alerts, planned' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy' },
    ],
  },
];

/**
 * Every internal page the footer reaches, flat. The sitemap reads this, so it
 * is built from the groups rather than kept beside them: a page added to a
 * group is in the sitemap with no second edit.
 */
export const footerNav: NavItem[] = [
  { href: '/', label: 'Home' },
  ...footerGroups.flatMap((group) => group.items),
];
