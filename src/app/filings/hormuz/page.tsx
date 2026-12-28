import type { Metadata } from 'next';
import Link from 'next/link';

import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { StoryBox } from '@/components/story-box';
import { SubscribePanel } from '@/components/subscribe-panel';
import { ExternalLink, TextLink } from '@/components/text-link';
import { publication } from '@/config/publication';
import { listDisruptions } from '@/lib/disruptions';
import { absoluteUrl } from '@/lib/env';
import { filingRows, type FilingRow } from '@/lib/filings';
import { formatLongDate, formatShortDate } from '@/lib/format';
import { groupHormuzFilings } from '@/lib/hormuz-filings';
import { pageMetadata } from '@/lib/page-metadata';

const PATH = '/filings/hormuz';

async function load() {
  const groups = groupHormuzFilings(filingRows(await listDisruptions()));
  const all = Object.values(groups).flat();
  return { groups, latest: all.map((row) => row.asOf).sort().at(-1) ?? null };
}

/** The page's one figure, as a sentence. Counted from the rows, never typed. */
function headline(count: number): string {
  if (count === 0) return 'What companies told the SEC about the Strait of Hormuz';
  return `${count} ${count === 1 ? 'company has' : 'companies have'} told the SEC that the Hormuz conflict hurt ${count === 1 ? 'its' : 'their'} business`;
}

export async function generateMetadata(): Promise<Metadata> {
  const { groups } = await load();
  return pageMetadata({
    title: headline(groups.hurt.length),
    description:
      'Company by company: what each SEC filing says the conflict around the Strait of Hormuz did to sales, costs or orders, with the date and a link to the filing.',
    path: PATH,
  });
}

function FilingTable({ title, note, rows }: { title: string; note: string; rows: FilingRow[] }) {
  if (rows.length === 0) return null;
  return (
    <section className="mt-10 first:mt-0">
      <h2 className="text-subhead font-semibold text-fg">{title}</h2>
      <p className="mt-1 max-w-measure text-muted">{note}</p>
      <table className="mt-4 w-full border-collapse border-t-2 border-accent text-left">
        <thead className="sr-only sm:not-sr-only">
          <tr className="border-b border-rule text-meta text-muted">
            <th scope="col" className="w-52 py-2 pr-6 font-medium">Company</th>
            <th scope="col" className="py-2 pr-6 font-medium">What the filing says, in our words</th>
            <th scope="col" className="w-44 py-2 font-medium">Filing</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="block border-b border-hairline py-4 align-top sm:table-row sm:py-0">
              <th scope="row" className="block font-normal sm:table-cell sm:py-4 sm:pr-6">
                <Link href={`/entities/${row.entityId}`} className="font-semibold text-fg hover:text-link">
                  {row.name}
                </Link>
                <span className="block text-meta text-muted">
                  {[row.ticker, row.sector].filter(Boolean).join(' · ')}
                </span>
              </th>
              <td className="mt-2 block sm:mt-0 sm:table-cell sm:py-4 sm:pr-6">
                <p className="max-w-measure text-fg">{row.mechanism}</p>
                {row.inferred ? (
                  <p className="mt-1 text-meta text-muted">
                    Part of this is our reading, not the company&rsquo;s words.
                  </p>
                ) : null}
              </td>
              <td className="mt-2 block text-meta sm:mt-0 sm:table-cell sm:py-4">
                {row.filings.map((filing) => (
                  <span key={filing.url} className="block">
                    <ExternalLink href={filing.url}>{filing.title}</ExternalLink>
                  </span>
                ))}
                <span className="mt-1 block text-muted">{formatShortDate(row.asOf)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/**
 * /filings/hormuz: one page to cite, for the one question reporters ask about
 * Hormuz that a ship count cannot answer. Derived from the register; the three
 * groups are in src/lib/hormuz-filings.ts.
 */
export default async function HormuzFilingsPage() {
  const { groups, latest } = await load();
  const title = headline(groups.hurt.length);
  const through = formatLongDate(latest);

  return (
    <>
      <PageHeader
        title={title}
        lede={
          <>
            What each filing says happened to sales, costs or orders, with a link to the filing.
            {through ? ` Newest filing here: ${through}.` : null}
          </>
        }
      />

      <Container className="mt-8">
        <FilingTable
          title="Say it hurt them"
          note="These companies report lost sales, higher costs, shortages or delayed work."
          rows={groups.hurt}
        />
        <FilingTable
          title="Name it as one cause among several"
          note="Not counted in the headline."
          rows={groups.partly}
        />
        <FilingTable
          title="Say the effect is small, or that there is none so far"
          note="Not counted in the headline."
          rows={groups.little}
        />
        <FilingTable
          title="Not sorted yet"
          note="In the register, but not yet placed in a group. Not counted in the headline."
          rows={groups.unsorted}
        />
      </Container>

      <Container className="mt-10 flex flex-col gap-5">
        <StoryBox as="section" level={2} id="method" kicker="Method" kickerTone="muted" title="What the count means">
          <p>
            We searched SEC filings for the strait and the conflict, read what each company said
            about its own business, and sorted the companies into the groups above. Some name the
            strait itself. Others name the wider Middle East conflict.
          </p>
          <p>
            It is a count of the companies we have read, not of every company affected. Many more
            mention the strait only as a risk, and those are left out. Companies that do not file
            with the SEC cannot appear. The descriptions are ours, so quote the filing, not us, for
            a company&rsquo;s words. This is not financial advice.
          </p>
        </StoryBox>
        <StoryBox
          as="section"
          level={2}
          id="cite"
          kicker="Citing"
          kickerTone="muted"
          title="Use this page"
          footer={
            <>
              <TextLink href="/disruptions/strait-of-hormuz-closure">The Hormuz entry</TextLink>
              <TextLink href="/register.csv">Download the register</TextLink>
              <TextLink href="/contact">Send a correction or question</TextLink>
            </>
          }
        >
          <p>You can quote it with a link. A citation to copy:</p>
          <p className="break-words border-l-2 border-accent pl-4">
            {publication.name}, &ldquo;{title}&rdquo;{through ? `, filings to ${through}` : ''},{' '}
            {absoluteUrl(PATH)}
          </p>
        </StoryBox>
        <SubscribePanel campaign="filings" strip />
      </Container>
    </>
  );
}
