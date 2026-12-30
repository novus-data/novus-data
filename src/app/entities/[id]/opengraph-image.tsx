import { shareCard } from '@/components/share-card';
import { publication } from '@/config/publication';
import { getEntityProfile, listEntityIds } from '@/lib/disruptions';
import { SEVERITY_LABELS } from '@/lib/disruptions/types';
import { formatLongDate } from '@/lib/format';
import { ogSize } from '@/lib/og';

export const alt = `A tracked company or sector from ${publication.name}`;
export const size = ogSize;
export const contentType = 'image/png';

/**
 * A card per entity. An entity page is the most likely thing to be shared —
 * somebody sends a colleague the page for a name they both hold — and without
 * this the link would fall back to the generic site card, which says nothing
 * about which name is being sent.
 *
 * The card states the count and the strongest assessment, never a synthesised
 * score, for the same reason the page itself does not: a number on a social
 * card travels further than the page it came from and is read with less care.
 */
export async function generateStaticParams() {
  const ids = await listEntityIds();
  return ids.map((id) => ({ id }));
}

export default async function EntityOpengraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getEntityProfile(id);

  const title = profile?.entity.name ?? publication.name;
  const subtitle = profile
    ? [profile.entity.ticker, profile.entity.kind === 'sector' ? 'Sector' : profile.entity.sector]
        .filter(Boolean)
        .join(', ')
    : null;
  const count = profile?.claims.length ?? 0;
  const worst = profile?.worstSeverity ? SEVERITY_LABELS[profile.worstSeverity] : null;
  const assessed = formatLongDate(profile?.lastAssessedAt ?? undefined);

  return shareCard({
    title,
    subtitle,
    facts: [
      count === 0 ? 'No open disruption' : `${count} ${count === 1 ? 'disruption reaches it' : 'disruptions reach it'}`,
      worst && `${worst} at strongest`,
      assessed && `Assessed ${assessed}`,
    ],
  });
}
