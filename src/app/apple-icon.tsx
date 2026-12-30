import { ImageResponse } from 'next/og';

import { logoMark } from '@/lib/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** The Novus Data mark, from public/brand. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex' }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={logoMark()} width={180} height={180} />
      </div>
    ),
    size,
  );
}
