import { postCardImage } from '@/components/post-card-image';
import { publication } from '@/config/publication';
import { ogSize } from '@/lib/og';
import { deliveryLine } from '@/lib/subscribe';

export const alt = `${publication.newsletter.name}. ${publication.newsletter.headline}. ${deliveryLine}`;
export const size = ogSize;
export const contentType = 'image/png';

export default function BriefingCard() {
  return postCardImage({
    title: publication.newsletter.headline,
    label: deliveryLine,
    date: null,
  });
}
