import { ImageResponse } from 'next/og';

import { signed } from '@/components/mancale/mancale-charts';
import { mancaleEnabled } from '@/config/launch';
import { publication } from '@/config/publication';
import { absoluteUrl } from '@/lib/env';
import { formatLongDate } from '@/lib/format';
import { MANCALE_REGIME_LABELS, getMancale } from '@/lib/indicators';
import { cardFonts, ogColors, ogSize } from '@/lib/og';

export const alt = `Mancalë Index from ${publication.name}. Average daily ship transits and the change from each location’s 2019–22 median.`;
export const size = ogSize;
export const contentType = 'image/png';

const right = { display: 'flex', justifyContent: 'flex-end' } as const;
const mono = { ...right, fontFamily: 'IBM Plex Mono' };
const brandLink = absoluteUrl('/subscribe').replace(/^https?:\/\/(www\.)?/, '');

/** Keep the date, sources and units on the image when it leaves the site.
 * The rows and the scoreboard are built from the same weekly observations. */
export default async function MancaleOpengraphImage() {
  const index = mancaleEnabled ? await getMancale() : null;
  const rows = index?.chokepoints ?? [];
  const rowHeight = Math.min(47, Math.floor(370 / Math.max(rows.length, 1)));

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          justifyContent: 'space-between', padding: '30px 56px', fontFamily: 'IBM Plex Sans',
          backgroundColor: ogColors.ink, color: ogColors.text, fontWeight: 600,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 25, color: ogColors.muted }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 36, height: 5, backgroundColor: ogColors.accent }} />
            {publication.name} · Mancalë Index
          </div>
          {index ? <div style={{ display: 'flex' }}>Week of {formatLongDate(index.latestWeekStart)}</div> : null}
        </div>
        <div style={{ display: 'flex', fontSize: 46, letterSpacing: '-0.025em', fontWeight: 700 }}>
          Ship traffic at global chokepoints
        </div>
        {rows.length ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', height: 36, borderBottom: `2px solid ${ogColors.accent}`, fontSize: 20, color: ogColors.muted }}>
              <div style={{ display: 'flex', width: 335 }}>Chokepoint</div>
              <div style={{ ...right, width: 160 }}>Transits / day</div>
              <div style={{ ...right, width: 250 }}>vs 2019–22 median</div>
              <div style={{ ...right, width: 343 }}>Index reading</div>
            </div>
            {rows.map(({ id, label, latest }) => (
              <div key={id} style={{ display: 'flex', alignItems: 'center', height: rowHeight, borderBottom: '1px solid #c5c9d3', fontSize: Math.min(24, rowHeight - 8) }}>
                <div style={{ width: 335 }}>{label}</div>
                <div style={{ ...mono, width: 160 }}>{latest.transitsPerDay.toFixed(1)}</div>
                <div style={{ ...mono, width: 250 }}>{signed(latest.flowVsBaselinePct)}%</div>
                <div style={{ ...right, width: 343, color: ogColors.muted }}>{MANCALE_REGIME_LABELS[latest.regime]}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', fontSize: 34, color: ogColors.muted, maxWidth: 900 }}>
            How closely does news coverage track the ships passing through a chokepoint?
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 19, color: ogColors.muted }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div>Novus Data calculations using IMF PortWatch and GDELT.</div>
            {index ? <div style={{ display: 'flex' }}>Ship data through {formatLongDate(index.dataThrough)}. Tracking can miss crossings.</div> : null}
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: ogColors.accent }}>{brandLink}</div>
        </div>
      </div>
    ),
    { ...size, fonts: cardFonts() },
  );
}
