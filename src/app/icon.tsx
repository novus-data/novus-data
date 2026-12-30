import { ImageResponse } from 'next/og';

import { logoMark } from '@/lib/og';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

/** The Novus Data mark, from public/brand. */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex' }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={logoMark()} width={64} height={64} />
      </div>
    ),
    size,
  );
}
