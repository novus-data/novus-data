import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { CopyText } from '@/components/copy-text';
import { DocPage, DocSection } from '@/components/doc-page';
import { PageHeader } from '@/components/page-header';
import { MailLink, TextLink } from '@/components/text-link';
import { mancaleEnabled, radarBetaEnabled } from '@/config/launch';
import { formatAuthorNames, namedAuthors, publication } from '@/config/publication';
import { env } from '@/lib/env';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Press and brand',
  description: `How to describe, name and cite ${publication.name}, with its logo files and a contact address.`,
  path: '/press',
});

const LOGOS = [
  { file: 'novus-data-logo.svg', label: 'Logo, for a light background', dark: false },
  { file: 'novus-data-logo-reversed.svg', label: 'Logo, for a dark background', dark: true },
  { file: 'novus-data-mark.svg', label: 'Mark, for small spaces', dark: false },
];

const CONTENTS = [
  { id: 'describe', label: 'Describing us' },
  { id: 'people', label: 'The founders' },
  { id: 'names', label: 'Names' },
  { id: 'logo', label: 'Logo files' },
  { id: 'citing', label: 'Citing our work' },
  { id: 'contact', label: 'Contact' },
];

/**
 * For someone writing about the company. Every description comes from
 * src/config/publication.ts, so this page and /about cannot disagree. There is
 * no reader count, client list or quote on it, because Rule 1 forbids one that
 * has not been earned and sourced.
 */
export default function PressPage() {
  const founders = formatAuthorNames();

  return (
    <>
      <PageHeader
        title="Press and brand"
        lede="What you need to write about Novus Data: a description you can copy, the names, the logo and how to cite our work."
      />

      <DocPage contents={CONTENTS}>
        <DocSection id="describe" title="Describing us">
          <Passage label="Copy the short version" text={publication.description} />
          <Passage label="Copy the longer version" text={publication.positioning} />
        </DocSection>

        <DocSection
          id="people"
          title="The founders"
          footer={publication.founderStory ? <TextLink href="/about#story">Why they started it</TextLink> : null}
        >
          {founders ? <p>Novus Data was founded by {founders}.</p> : null}
          {namedAuthors().map((author) => (author.bio ? <p key={author.id}>{author.bio}</p> : null))}
        </DocSection>

        <DocSection id="names" title="Names">
          <dl className="border-t-2 border-fg">
            <Name term={publication.name}>Two words, both capitalized.</Name>
            <Name term={publication.newsletter.name}>The newsletter. &ldquo;The briefing&rdquo; after the first mention.</Name>
            {radarBetaEnabled ? (
              <Name term="Novus Trade Radar">
                Use the full name the first time, because other products have similar names. The current version is
                Beta 4.
              </Name>
            ) : null}
            {mancaleEnabled ? (
              <Name term="Mancalë Index">With the two dots over the last letter where your system allows it.</Name>
            ) : null}
          </dl>
        </DocSection>

        <DocSection id="logo" title="Logo files">
          <p>
            Use these to refer to Novus Data. Please keep the shape and the colors as they are, and leave clear space
            around the logo.
          </p>
          <ul className="grid gap-5 sm:grid-cols-2">
            {LOGOS.map((logo) => (
              <li key={logo.file} className="flex flex-col border border-rule">
                <div className={`flex h-40 items-center justify-center p-8 ${logo.dark ? 'bg-[#0b1226]' : 'bg-surface'}`}>
                  {/* An SVG of ours, served as it is: next/image would add nothing. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/brand/${logo.file}`} alt="" className="max-h-full max-w-full" />
                </div>
                <p className="border-t border-rule px-4 py-3 text-[0.9375rem]">
                  <span className="block">{logo.label}</span>
                  <a
                    href={`/brand/${logo.file}`}
                    download
                    className="inline-flex min-h-11 items-center text-link underline underline-offset-4 hover:text-mark"
                  >
                    Download SVG<span className="sr-only">: {logo.label}</span>
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </DocSection>

        <DocSection
          id="citing"
          title="Citing our work"
          footer={<TextLink href="/data#citing">Bulk and commercial use</TextLink>}
        >
          <p>
            Quote or cite any entry with a link to its page and its review date, for example: Novus Data, &ldquo;Entry
            title&rdquo;, disruption register, last reviewed [date], [address].
          </p>
          <p>
            Addresses do not change once a page is published. If you want one page to point readers to,{' '}
            <TextLink href="/filings/hormuz">what companies told the SEC about Hormuz</TextLink> links every filing it
            counts.
          </p>
          <p>
            Before you rely on a claim, check its date and read{' '}
            <TextLink href="/about#method">the standard it has to meet</TextLink>.
          </p>
        </DocSection>

        <DocSection id="contact" title="Contact">
          {env.contactEmail ? (
            <p>
              Write to <MailLink email={env.contactEmail} />. If you are on a deadline, say so in the subject line.
            </p>
          ) : (
            <p>
              <TextLink href="/contact">Contact details</TextLink> are on their own page.
            </p>
          )}
          <p className="text-meta text-muted">{publication.disclaimer}</p>
        </DocSection>
      </DocPage>
    </>
  );
}

function Passage({ text, label }: { text: string; label: string }) {
  return (
    <div className="border-l-2 border-mark pl-5">
      <p>{text}</p>
      <CopyText value={text} label={label} />
    </div>
  );
}

function Name({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 border-b border-hairline py-4 sm:grid-cols-[14rem_1fr]">
      <dt className="font-semibold">{term}</dt>
      <dd className="text-muted">{children}</dd>
    </div>
  );
}
