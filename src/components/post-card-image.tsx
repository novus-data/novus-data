import { shareCard } from '@/components/share-card';

/**
 * The share card for a post: a briefing, an article or a long-term review.
 * `label` is the issue number or the kind.
 */
export function postCardImage({ title, label, date }: { title: string; label: string | null; date: string | null }) {
  return shareCard({ title, facts: [label, date] });
}
