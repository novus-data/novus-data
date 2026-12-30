import { ImageResponse } from 'next/og';

import { cardFonts, logoOnHull, ogColors, ogSize } from '@/lib/og';

/**
 * The image a shared link shows: the logo on the hull, what the page is called,
 * and the facts that date it. Every page's card is drawn here, so a link to an
 * entry, a company and an issue look like they came from one place. It states
 * only what its page states (CLAUDE.md §6c).
 */
export function shareCard({
  title,
  subtitle = null,
  facts = [],
}: {
  title: string;
  subtitle?: string | null;
  facts?: Array<string | null | undefined | false>;
}) {
  // Long titles step down rather than overflowing the card.
  const titleSize = title.length > 90 ? 46 : title.length > 55 ? 56 : 68;
  const shown = facts.filter((fact): fact is string => Boolean(fact));

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: ogColors.surface,
          fontFamily: 'IBM Plex Sans',
          color: ogColors.text,
        }}
      >
        <CardHeader />
        <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center', padding: '0 72px' }}>
          <div style={{ display: 'flex', fontFamily: 'Archivo', fontWeight: 700, fontSize: titleSize, lineHeight: 1.16, letterSpacing: '-0.012em', maxWidth: 1040 }}>
            {title}
          </div>
          {subtitle ? (
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: ogColors.muted, marginTop: 22 }}>{subtitle}</div>
          ) : null}
        </div>
        {shown.length > 0 ? (
          <div style={{ display: 'flex', margin: '0 72px', padding: '24px 0 34px', borderTop: `2px solid ${ogColors.rule}`, fontSize: 26, fontWeight: 600, color: ogColors.muted }}>
            {shown.map((fact) => (
              <div key={fact} style={{ display: 'flex', marginRight: 52 }}>
                {fact}
              </div>
            ))}
          </div>
        ) : null}
        <div style={{ display: 'flex', height: 12, backgroundColor: ogColors.boot }} />
      </div>
    ),
    { ...ogSize, fonts: cardFonts() },
  );
}

export function CardHeader() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: 116, padding: '0 72px', backgroundColor: ogColors.hull }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={logoOnHull()} width={271} height={60} />
    </div>
  );
}
