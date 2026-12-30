import { shareCard } from '@/components/share-card';
import { publication } from '@/config/publication';
import { getDisruption, listDisruptionIds } from '@/lib/disruptions';
import { STATUS_LABELS } from '@/lib/disruptions/types';
import { formatLongDate } from '@/lib/format';
import { ogSize } from '@/lib/og';

export const alt = `A tracked disruption from ${publication.name}`;
export const size = ogSize;
export const contentType = 'image/png';

/**
 * A card per register entry. Register entries are the site's most shareable
 * content, and without this a shared link fell back to the generic site card —
 * which told a reader nothing about which disruption they were being sent.
 */
export async function generateStaticParams() {
  const ids = await listDisruptionIds();
  return ids.map((id) => ({ id }));
}

export default async function DisruptionOpengraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const disruption = await getDisruption(id);

  const title = disruption?.title ?? publication.name;
  const reviewed = formatLongDate(disruption?.updatedAt);
  const status = disruption ? STATUS_LABELS[disruption.status] : null;
  const reach = disruption?.exposures.length ?? 0;

  return shareCard({
    title,
    facts: [status, reach > 0 && `${reach} ${reach === 1 ? 'name affected' : 'names affected'}`, reviewed && `Reviewed ${reviewed}`],
  });
}
