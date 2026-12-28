/**
 * Site navigation. The header, the mobile menu, the footer and the sitemap all
 * read from here, so adding a section to the site is one edit.
 *
 * Order is deliberate: the register and the exposure chart are what the site is
 * for, so they lead. The email briefing is one part of the site rather than the
 * whole of it, and sits after them.
 */

import { articlesEnabled, mancaleEnabled, monitorEnabled } from '@/config/launch';

export interface NavItem {
  href: string;
  label: string;
  /**
   * Words the header adds after the label when there is room (from `lg` up).
   * "Mancalë" alone is a coined word that tells a first-time reader nothing;
   * "Mancalë Index" says what kind of thing it is. At tablet width the seven
   * links already fill the row, so the suffix drops out there.
   */
  suffix?: string;
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}

/**
 * Shown in the header and the mobile menu. Five links, cut from seven on
 * 25 December 2026: both founders found seven too many for a first visit.
 * The wordmark is the way home, the chart is one link away on Companies, and
 * articles are linked from Briefings. All of them are still in the footer.
 */
export const primaryNav: NavItem[] = [
  { href: '/disruptions', label: 'Disruptions' },
  { href: '/entities', label: 'Companies' },
  // The Mancalë Index, named here for what it shows. The page keeps its name.
  ...(mancaleEnabled ? [{ href: '/mancale', label: 'Ship traffic' }] : []),
  { href: '/briefings', label: 'Briefings' },
  { href: '/about', label: 'About' },
];

/**
 * Shown in the footer, in labelled groups. Fourteen links in one grid read as a
 * sitemap dump; three headed lists tell a reader where to look. Home is not in
 * a group: the wordmark above them is the way home.
 */
export const footerGroups: NavGroup[] = [
  {
    heading: 'The record',
    items: [
      { href: '/disruptions', label: 'Disruptions' },
      { href: '/exposure', label: 'Exposure chart' },
      { href: '/entities', label: 'Companies' },
      // Assessments that rest on a company's own SEC filing, searchable.
      { href: '/filings', label: 'SEC filings' },
      { href: '/filings/hormuz', label: 'Hormuz in SEC filings' },
      ...(mancaleEnabled ? [{ href: '/mancale', label: 'Mancalë Index' }] : []),
      ...(monitorEnabled ? [{ href: '/monitor', label: 'Monitor' }] : []),
      // The register as files (register.csv, register.json). In the footer
      // rather than the header: it is for the reader who already trusts the
      // record enough to take it away.
      { href: '/data', label: 'Data and downloads' },
      // Feeds for one company, industry or place: the working part of Alerts.
      { href: '/follow', label: 'Follow by feed' },
    ],
  },
  {
    heading: 'Writing',
    items: [
      { href: '/briefings', label: 'Briefings' },
      ...(articlesEnabled ? [{ href: '/articles', label: 'Articles' }] : []),
      { href: '/subscribe', label: 'Subscribe' },
    ],
  },
  {
    heading: 'About',
    items: [
      { href: '/about', label: 'About' },
      { href: '/coverage', label: 'Coverage' },
      { href: '/alerts', label: 'Alerts' },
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
