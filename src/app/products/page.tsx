import type { Metadata } from 'next';

import { ActionLink, ExternalActionLink } from '@/components/action';
import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { RadarPreview } from '@/components/radar/radar-preview';
import { StatusTag } from '@/components/status-tag';
import { SubscribePanel } from '@/components/subscribe-panel';
import { TextLink } from '@/components/text-link';
import { productById, productsByGroup, type Product } from '@/config/products';
import { listDisruptions } from '@/lib/disruptions';
import { CHOKEPOINTS } from '@/lib/live/nodes';
import { pageMetadata } from '@/lib/page-metadata';
import { placeMarkers } from '@/lib/place-markers';

export const metadata: Metadata = pageMetadata({
  title: 'Products',
  description:
    'Everything Novus Data makes: the Trade Radar, the disruption register, company exposure, SEC filing search, the Mancalë Index, the briefing and the data files.',
  path: '/products',
});

/** The whole list, from src/config/products.ts. Nothing here is written twice. */
export default async function ProductsPage() {
  const radar = productById('trade-radar');
  const places = radar
    ? placeMarkers(CHOKEPOINTS, (await listDisruptions()).filter((entry) => entry.status !== 'resolved'), [])
    : [];
  const groups = productsByGroup()
    .map((group) => ({ ...group, products: group.products.filter((product) => product.id !== radar?.id) }))
    .filter((group) => group.products.length > 0);

  return (
    <>
      <PageHeader
        title="Products"
        lede="Each one answers the same question a different way: which companies does this disruption reach, and how do we know. All of them are free to use, and none needs an account."
      />

      {radar ? (
        <section aria-labelledby="trade-radar" className="on-hull bg-hull py-12 text-surface sm:py-16 print:bg-surface print:text-fg">
          <Container className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.35fr]">
            <div>
              <h2 id="trade-radar" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-title">
                {radar.name}
                <StatusTag product={radar} dark large />
              </h2>
              <p className="mt-4 text-subhead text-hull-text print:text-muted">{radar.description}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ActionLink href={radar.href}>{radar.action}</ActionLink>
                {radar.also ? (
                  <ActionLink href={radar.also.href} variant="hull">
                    {radar.also.label}
                  </ActionLink>
                ) : null}
              </div>
            </div>
            <div className="text-fg" data-reveal="wipe">
              <RadarPreview places={places} />
            </div>
          </Container>
        </section>
      ) : null}

      <div className="bg-surface">
        <Container>
          {groups.map((group) => (
            <section
              key={group.id}
              aria-labelledby={`group-${group.id}`}
              className="grid gap-x-16 border-b border-rule py-10 last:border-b-0 sm:py-14 lg:grid-cols-[17rem_minmax(0,1fr)]"
            >
              <h2 id={`group-${group.id}`} className="mb-4 max-w-[16ch] text-heading lg:mb-0">
                {group.label}
              </h2>
              <ul className="border-t-2 border-fg">
                {group.products.map((product) => (
                  <ProductRow key={product.id} product={product} />
                ))}
              </ul>
            </section>
          ))}
        </Container>
      </div>

      <Container className="mt-12">
        <SubscribePanel campaign="products" heading="Start with the briefing" className="max-w-reading" />
      </Container>
    </>
  );
}

function ProductRow({ product }: { product: Product }) {
  const Open = product.external ? ExternalActionLink : ActionLink;
  return (
    <li
      id={product.id}
      className="grid scroll-mt-8 gap-x-10 gap-y-4 border-b border-hairline py-6 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:py-7"
    >
      <div>
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.3125rem] font-semibold leading-snug">
          {product.name}
          <StatusTag product={product} />
        </h3>
        <p className="mt-2 max-w-[60ch] text-muted">{product.description}</p>
        {product.also ? (
          <p className="mt-3">
            <TextLink href={product.also.href}>{product.also.label}</TextLink>
          </p>
        ) : null}
      </div>
      <Open href={product.href} variant={product.status === 'planned' ? 'quiet' : 'secondary'} className="sm:min-w-[12.5rem]">
        {product.action}
      </Open>
    </li>
  );
}
