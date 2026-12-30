import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Font data for generated images (icons and social cards).
 *
 * The TTFs are committed rather than fetched, for three reasons: the image
 * generator needs TTF or WOFF and next/font serves WOFF2; a build should not
 * depend on a third-party request succeeding; and the files are small because
 * they are the Latin subset. IBM Plex and Archivo are both SIL Open Font License
 * families, so redistributing them inside this repository is permitted.
 *
 * **These must stay the same family the site sets (§9).** A social card is the
 * part of the site that travels furthest and is judged fastest, and a card in
 * a different typeface from the page it links to reads as two different
 * products. When the site's faces change, change these in the same commit.
 */
const FONT_DIR = path.join(process.cwd(), 'src', 'assets', 'fonts');
const PUBLIC_DIR = path.join(process.cwd(), 'public');

function read(file: string): Buffer {
  return readFileSync(path.join(FONT_DIR, file));
}

/**
 * The faces every generated image is drawn with.
 *
 * Satori cannot read a variable font — it throws on the `fvar` table — so
 * these are static instances, taken from Google Fonts' static endpoint and
 * checked for the absence of `fvar` before being committed. Verify the same
 * way if they are ever replaced.
 *
 * Archivo is the semi-expanded cut the headings use. Plex Mono is here for the
 * columns of figures on the Mancalë cards, where digits have to line up.
 */
export function cardFonts() {
  return [
    {
      name: 'Archivo',
      data: read('ArchivoSemiExpanded-Bold.ttf'),
      weight: 700 as const,
      style: 'normal' as const,
    },
    {
      name: 'IBM Plex Sans',
      data: read('PlexSans-SemiBold.ttf'),
      weight: 600 as const,
      style: 'normal' as const,
    },
    {
      name: 'IBM Plex Sans',
      data: read('PlexSans-Bold.ttf'),
      weight: 700 as const,
      style: 'normal' as const,
    },
    {
      name: 'IBM Plex Mono',
      data: read('PlexMono-SemiBold.ttf'),
      weight: 600 as const,
      style: 'normal' as const,
    },
  ];
}

/**
 * Brand values, repeated here because generated images cannot read the CSS.
 * Keep them in step with the tokens in globals.css (CLAUDE.md §9).
 */
export const ogColors = {
  ink: '#ffffff',
  surface: '#ffffff',
  text: '#10202e',
  muted: '#4a5b69',
  accent: '#33658a',
  mark: '#a01e6b',
  rule: '#b9cbd6',
  hull: '#0a2540',
  hullText: '#c9d8e3',
  boot: '#a8322a',
  land: '#efddaa',
  water: '#edf4f7',
} as const;

export const ogSize = { width: 1200, height: 630 };

function svgUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/** The logo for a navy ground, with the file's own background square taken out. */
export function logoOnHull(): string {
  const svg = readFileSync(path.join(PUBLIC_DIR, 'brand', 'novus-data-logo-reversed.svg'), 'utf8');
  return svgUri(svg.replace(/<rect width="[\d.]+" height="108" fill="#0B1226"\/>/, ''));
}

export function logoMark(): string {
  return svgUri(readFileSync(path.join(PUBLIC_DIR, 'brand', 'novus-data-mark.svg'), 'utf8'));
}

/** Part of the world chart, as an image: the crop is in the chart's own units (src/lib/chart.ts). */
export function chartCrop(x: number, y: number, w: number, h: number): string {
  const svg = readFileSync(path.join(PUBLIC_DIR, 'chart', 'land.svg'), 'utf8');
  return svgUri(
    svg
      .replace(/^<!--[\s\S]*?-->\s*/, '')
      .replace('viewBox="0 0 1400 680"', `viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"`)
      .replace('<path id="land"', `<path id="land" fill="${ogColors.land}" stroke="#8a7a45" stroke-width="0.5"`)
      .replace(' vector-effect="non-scaling-stroke"', ''),
  );
}
