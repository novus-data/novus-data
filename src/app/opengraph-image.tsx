import { ImageResponse } from 'next/og';

import { CardHeader } from '@/components/share-card';
import { publication } from '@/config/publication';
import { chartPoint } from '@/lib/chart';
import { listDisruptions } from '@/lib/disruptions';
import { CHOKEPOINTS } from '@/lib/live/nodes';
import { cardFonts, chartCrop, ogColors, ogSize } from '@/lib/og';
import { placeMarkers } from '@/lib/place-markers';

export const alt = `${publication.name}: ${publication.shortDescription}`;
export const size = ogSize;
export const contentType = 'image/png';

/** The chart from the Mediterranean to Malacca, in chart units, and its size on the card. */
const CROP = { x: 730, y: 176, w: 390, h: 337 };
const PANEL = { w: 580, h: 502 };

/** The default share card: the short description beside the chart, with a marker where an entry is open. */
export default async function OpengraphImage() {
  const places = placeMarkers(CHOKEPOINTS, await listDisruptions(), []);
  const scale = PANEL.w / CROP.w;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: ogColors.surface, fontFamily: 'IBM Plex Sans', color: ogColors.text }}>
        <CardHeader />
        <div style={{ display: 'flex', flexGrow: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', width: ogSize.width - PANEL.w, padding: '0 48px 0 72px' }}>
            <div style={{ display: 'flex', fontFamily: 'Archivo', fontWeight: 700, fontSize: 52, lineHeight: 1.16, letterSpacing: '-0.012em' }}>
              {publication.shortDescription}
            </div>
          </div>
          <div style={{ display: 'flex', position: 'relative', width: PANEL.w, height: PANEL.h, overflow: 'hidden', backgroundColor: ogColors.water }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <img src={chartCrop(CROP.x, CROP.y, CROP.w, CROP.h)} width={PANEL.w} height={PANEL.h} />
            {places.map((place) => {
              const [x, y] = chartPoint([place.lon, place.lat]);
              const open = place.entries.length > 0;
              return (
                <div
                  key={place.id}
                  style={{
                    position: 'absolute',
                    left: (x - CROP.x) * scale - 12,
                    top: (y - CROP.y) * scale - 12,
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    border: `4px solid ${ogColors.mark}`,
                    backgroundColor: open ? ogColors.mark : ogColors.surface,
                  }}
                />
              );
            })}
          </div>
        </div>
        <div style={{ display: 'flex', height: 12, backgroundColor: ogColors.boot }} />
      </div>
    ),
    { ...size, fonts: cardFonts() },
  );
}
