import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { TextLink } from '@/components/text-link';
import { publication } from '@/config/publication';
import { env } from '@/lib/env';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description: `How to reach ${publication.name}.`,
  path: '/contact',
});

/** No form. There is no backend to receive one, and a form that silently discards messages is worse than an address. */
export default function ContactPage() {
  const email = env.contactEmail;

  return (
    <>
      <PageHeader
        title="Contact"
        lede={
          email ? (
            <a
              href={`mailto:${email}`}
              className="text-heading font-semibold text-link underline decoration-mark decoration-2 underline-offset-[0.3em] [overflow-wrap:anywhere] hover:text-mark"
            >
              {email}
            </a>
          ) : (
            'No contact address is published yet. Set NEXT_PUBLIC_CONTACT_EMAIL to add one.'
          )
        }
      />

      <div className="border-b border-rule bg-surface">
        <Container className="py-10 sm:py-14">
          <ul className="grid gap-x-12 md:grid-cols-2">
            <Reason id="corrections" title="Something we got wrong" footer={<TextLink href="/about#corrections">How we handle corrections</TextLink>}>
              Send the page and what is wrong with it. Corrections get read first.
            </Reason>
            <Reason id="write" title="Something we missed" footer={<TextLink href="/coverage">What we cover</TextLink>}>
              Sources, questions about something in an issue, and requests to cover a particular lane or policy are all
              welcome.
            </Reason>
            <Reason id="work" title="Do you track company exposure for a living?" footer={<TextLink href="/data">What the register publishes as files</TextLink>}>
              If you cover companies, write credit or cargo risk, or advise on procurement, tell us how you find out
              today which companies a disruption reaches, and what would save you time. We read every reply.
            </Reason>
            <Reason id="press" title="Writing about us" footer={<TextLink href="/press">Press and brand</TextLink>}>
              Our description, the logo files and how to cite the register are on one page.
            </Reason>
          </ul>
        </Container>
      </div>
    </>
  );
}

function Reason({ id, title, footer, children }: { id: string; title: string; footer: ReactNode; children: ReactNode }) {
  return (
    <li id={id} className="flex scroll-mt-8 flex-col gap-3 border-t-2 border-fg py-6 pb-10">
      <h2 className="text-heading">{title}</h2>
      <p className="max-w-[56ch] text-muted">{children}</p>
      <p>{footer}</p>
    </li>
  );
}
