'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { Container } from '@/components/container';
import { SubscribeAction } from '@/components/subscribe-action';
import { StatusTag } from '@/components/status-tag';
import { Wordmark } from '@/components/wordmark';
import { primaryNav, type NavItem } from '@/config/nav';
import { productsByGroup, type Product } from '@/config/products';
import { headerCampaign } from '@/lib/subscribe';

const groups = productsByGroup();
const productPaths = groups.flatMap((group) =>
  group.products
    .filter((product) => !product.external)
    .flatMap((product) => (product.also ? [product.href, product.also.href] : [product.href])),
);

/**
 * The menu row, the Products panel and the phone menu.
 *
 * Both panels are plain disclosures: a button that says whether it is open, and
 * the panel straight after it in the page, so the tab order is the reading
 * order. Escape closes either and puts focus back on its button. The products
 * panel floats over the page because pushing a chart down the screen to read a
 * menu loses the reader's place; the phone menu sits in the flow.
 */
export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<'products' | 'menu' | null>(null);
  const [navigatedFrom, setNavigatedFrom] = useState(pathname);
  const productsId = useId();
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const productsButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Close after navigating. The header stays mounted between pages, so without
  // this an open panel would still be open on the next one. Adjusting state
  // during render is the documented way to reset it when a prop-like value changes.
  if (pathname !== navigatedFrom) {
    setNavigatedFrom(pathname);
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (open === 'products' ? productsButton : menuButton).current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  function inSection(item: NavItem): boolean {
    return isActive(item.href) || (item.covers ?? []).some(isActive);
  }
  /** `page` only for the page itself; a page inside a section marks the section. */
  function current(item: NavItem): 'page' | 'true' | undefined {
    if (pathname === item.href) return 'page';
    return inSection(item) ? 'true' : undefined;
  }
  const inProducts = isActive('/products') || (productPaths.some(isActive) && !primaryNav.some(inSection));

  return (
    <div ref={root}>
      <Container className="flex min-h-16 items-center gap-2 sm:gap-5 lg:min-h-[4.75rem] xl:gap-8">
        <Link href="/" className="mr-auto inline-flex items-center py-2">
          <Wordmark className="h-9 sm:h-10 lg:h-11" />
          <span className="sr-only">, home</span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-6 xl:gap-8">
            <li>
              <button
                ref={productsButton}
                type="button"
                aria-expanded={open === 'products'}
                aria-controls={productsId}
                onClick={() => setOpen((value) => (value === 'products' ? null : 'products'))}
                className={clsx('nav-link cursor-pointer gap-2', inProducts && 'nav-link-active')}
              >
                Products
                <Chevron open={open === 'products'} />
              </button>
            </li>
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current(item)}
                  className={clsx('nav-link', inSection(item) && 'nav-link-active')}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <SubscribeAction header campaign={headerCampaign(pathname)} />

        <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen((value) => (value === 'menu' ? null : 'menu'))}
          aria-expanded={open === 'menu'}
          aria-controls={menuId}
          className="-mr-2 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 px-2 text-[0.9375rem] font-medium lg:hidden"
        >
          <MenuIcon open={open === 'menu'} />
          <span className="max-[380px]:sr-only">{open === 'menu' ? 'Close' : 'Menu'}</span>
        </button>
      </Container>

      <div
        id={productsId}
        className="nav-panel absolute inset-x-0 top-full hidden border-b border-rule bg-surface text-fg lg:block"
        data-open={open === 'products' || undefined}
      >
        <Container className="py-8">
          <div className="grid grid-cols-4 gap-x-8">
            {groups.map((group) => (
              <div key={group.id}>
                <p className="border-t-2 border-fg pt-3 text-[0.875rem] font-semibold text-muted">{group.label}</p>
                <ul className="mt-2">
                  {group.products.map((product) => (
                    <li key={product.id}>
                      <ProductLink product={product} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-6 border-t border-hairline pt-4 text-[0.9375rem]">
            <Link href="/products" className="font-semibold underline decoration-mark underline-offset-4 hover:text-mark">
              See every product on one page
            </Link>
          </p>
        </Container>
      </div>

      <div id={menuId} hidden={open !== 'menu'} className="border-t border-hull-rule lg:hidden">
        <Container className="pb-6">
          <nav aria-label="Primary, mobile">
            <ul>
              {[{ href: '/products', label: 'All products' }, ...primaryNav].map((item) => (
                <li key={item.href} className="border-b border-hull-rule">
                  <Link
                    href={item.href}
                    aria-current={current(item)}
                    className="font-display flex min-h-13 items-center text-[1.25rem]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            {groups.map((group) => (
              <div key={group.id} className="mt-5">
                <p className="text-[0.875rem] text-hull-text">{group.label}</p>
                <ul className="mt-1">
                  {group.products.map((product) => (
                    <li key={product.id}>
                      <PanelAnchor product={product} className="flex min-h-11 items-center gap-3 text-[1.0625rem]">
                        {product.name}
                        <StatusTag product={product} dark />
                      </PanelAnchor>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </Container>
      </div>
    </div>
  );
}

function PanelAnchor({
  product,
  className,
  children,
}: {
  product: Product;
  className: string;
  children: React.ReactNode;
}) {
  return product.external ? (
    <a href={product.href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={product.href} className={className}>
      {children}
    </Link>
  );
}

function ProductLink({ product }: { product: Product }) {
  return (
    <PanelAnchor product={product} className="group -mx-3 block px-3 py-2.5 transition-colors hover:bg-surface-2">
      <span className="flex items-center gap-2.5 text-[1.0625rem] font-semibold group-hover:text-mark">
        {product.name}
        <StatusTag product={product} />
      </span>
      <span className="mt-0.5 block text-[0.9375rem] text-muted">{product.short}</span>
    </PanelAnchor>
  );
}


function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="11"
      height="7"
      viewBox="0 0 11 7"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden="true"
      focusable="false"
      className={clsx('transition-transform duration-200', open && 'rotate-180')}
    >
      <path d="M1 1l4.5 4.5L10 1" />
    </svg>
  );
}

/** Inline SVG, per the no-icon-library and no-emoji rules. */
function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden="true"
      focusable="false"
      className="menu-icon"
      data-open={open || undefined}
    >
      <line x1="2" y1="6" x2="16" y2="6" />
      <line x1="2" y1="12" x2="16" y2="12" />
    </svg>
  );
}
