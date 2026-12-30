import clsx from 'clsx';

import { PRODUCT_STATUS_LABELS, type Product } from '@/config/products';

/** Only where the status is news: an available product needs no tag saying so. */
export function StatusTag({ product, dark, large }: { product: Product; dark?: boolean; large?: boolean }) {
  if (product.status === 'available') return null;
  return (
    <span
      className={clsx(
        'shrink-0 border font-sans font-medium tracking-normal',
        large ? 'px-2 py-0.5 text-[0.9375rem]' : 'px-1.5 text-[0.8125rem] leading-[1.375rem]',
        dark ? 'border-hull-text text-hull-text' : product.status === 'beta' ? 'border-mark text-mark' : 'border-rule text-muted',
      )}
    >
      {PRODUCT_STATUS_LABELS[product.status]}
    </span>
  );
}
