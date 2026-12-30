/**
 * What the Trade Radar's page hands to the browser. Pure types and helpers: no
 * file is read here, so the client component can import it (CLAUDE.md §6a).
 *
 * Nothing in it is new. An entry, a company and an assessment are the register's
 * own, and a place's traffic line is the one the Mancalë Index prints.
 */
import type {
  Confidence,
  DisruptionCategory,
  DisruptionStatus,
  EntityKind,
  Severity,
} from '@/lib/disruptions/types';

export interface RadarSource {
  title: string;
  url: string;
  publisher: string;
}

export interface RadarAssessment {
  entity: { id: string; name: string; kind: EntityKind; ticker: string | null; sector: string };
  severity: Severity;
  confidence: Confidence;
  mechanism: string;
  /** Printed date the assessment was last true. */
  asOf: string;
  sources: RadarSource[];
}

export interface RadarEntry {
  id: string;
  title: string;
  status: DisruptionStatus;
  category: DisruptionCategory;
  summary: string;
  /** Printed review date. */
  reviewed: string;
  /** Not reviewed within the window when the page was built. */
  stale: boolean;
  /** Ids of places on the chart. */
  places: string[];
  assessments: RadarAssessment[];
  sources: RadarSource[];
}

export interface RadarPlace {
  id: string;
  name: string;
  label: string;
  kind: 'chokepoint' | 'port' | 'industrial';
  /** Chart units. */
  x: number;
  y: number;
  /** The week's ship traffic, in words and with its care note, where the Mancalë Index scores the place. */
  traffic: { line: string; news: string; week: string; stale: boolean; note: string; href: string } | null;
  /** Briefings and articles whose writer tagged them with this place, newest first. */
  posts: Array<{ title: string; href: string; date: string | null }>;
}

export const PLACE_KIND_LABELS: Record<RadarPlace['kind'], string> = {
  chokepoint: 'Strait or canal',
  port: 'Port',
  industrial: 'Industrial cluster',
};

export type StatusFilter = 'all' | Exclude<DisruptionStatus, 'resolved'>;

/** Every word must appear somewhere in the text. */
export function matchesWords(text: string, query: string): boolean {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export interface RadarCompany {
  entity: RadarAssessment['entity'];
  claims: Array<{ entry: RadarEntry; assessment: RadarAssessment }>;
}

/** Every company and industry in the entries, with what reaches each one. */
export function companiesIn(entries: readonly RadarEntry[]): RadarCompany[] {
  const byId = new Map<string, RadarCompany>();
  for (const entry of entries) {
    for (const assessment of entry.assessments) {
      const company = byId.get(assessment.entity.id) ?? { entity: assessment.entity, claims: [] };
      company.claims.push({ entry, assessment });
      byId.set(assessment.entity.id, company);
    }
  }
  return [...byId.values()].sort((a, b) => a.entity.name.localeCompare(b.entity.name));
}
