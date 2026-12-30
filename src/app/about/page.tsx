import type { Metadata } from 'next';

import { ActionLink } from '@/components/action';
import { Container } from '@/components/container';
import { DocPage, DocSection } from '@/components/doc-page';
import { NeedsInput } from '@/components/needs-input';
import { PageHeader } from '@/components/page-header';
import { SubscribePanel } from '@/components/subscribe-panel';
import { MailLink, TextLink } from '@/components/text-link';
import { mancaleEnabled, monitorEnabled, shipsEnabled, weatherEnabled } from '@/config/launch';
import {
  authorById,
  formatAuthorNames,
  hasCoAuthors,
  namedAuthors,
  publication,
} from '@/config/publication';
import {
  CONFIDENCES,
  CONFIDENCE_LABELS,
  CONFIDENCE_NOTES,
  SEVERITIES,
  SEVERITY_LABELS,
  SEVERITY_NOTES,
  STALE_AFTER_DAYS,
} from '@/lib/disruptions/types';
import { env } from '@/lib/env';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'About',
  description: `Who runs ${publication.name}, why it exists, what it covers and the standard every claim has to meet.`,
  path: '/about',
});

export default function AboutPage() {
  const story = publication.founderStory;
  const storyteller = story ? authorById(story.authorId)?.name : null;
  const contents = [
    ...(story && storyteller ? [{ id: 'story', label: 'Why we started it' }] : []),
    { id: 'masthead', label: 'Who writes it' },
    { id: 'scope', label: 'What it covers' },
    { id: 'readers', label: 'Who it is for' },
    { id: 'method', label: 'How it is produced' },
    ...(publication.independence?.length ? [{ id: 'independence', label: 'Independence' }] : []),
    { id: 'corrections', label: 'Corrections' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <>
      <PageHeader
        title={`About ${publication.name}`}
        lede={`${publication.name} exists ${publication.mission.charAt(0).toLowerCase()}${publication.mission.slice(1)}`}
        actions={
          <>
            <ActionLink href="/products" variant="secondary">
              See what we make
            </ActionLink>
            <ActionLink href="/press" variant="quiet">
              Press and brand
            </ActionLink>
          </>
        }
      />

      <DocPage contents={contents}>
        {/* First person, so it only renders with the name of the founder telling it. */}
        {story && storyteller ? (
          <DocSection id="story" title="Why we started it">
            {story.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
            <p className="font-semibold">{storyteller}, co-founder</p>
          </DocSection>
        ) : null}

        <DocSection id="masthead" title="Who writes it">
          {formatAuthorNames() ? (
            <>
              <p>
                Novus Data is written by {formatAuthorNames()}.{' '}
                {hasCoAuthors()
                  ? 'Every entry in the register says which of us recorded it, and the review date is when that person last checked it.'
                  : 'I research and write every issue.'}
              </p>
              {namedAuthors().map((author) =>
                author.bio ? <p key={author.id}>{author.bio}</p> : null,
              )}
              {/* One block per author, so a credential is attached to the person
                  it belongs to rather than pooled into an anonymous list. */}
              {namedAuthors().map((author) =>
                author.credentials.length > 0 ? (
                  <div
                    key={author.id}
                    className="flex flex-col gap-2 border-t border-hairline pt-5"
                  >
                    {hasCoAuthors() ? (
                      <p className="text-meta font-medium text-fg">{author.name}</p>
                    ) : null}
                    <ul className="flex list-none flex-col gap-2">
                      {author.credentials.map((fact) => (
                        <li key={fact} className="text-muted">
                          {fact}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </>
          ) : (
            <p>
              Novus Data is written by <NeedsInput label="author name" />. Nothing is stated here
              about the author until there is something verifiable to state.
            </p>
          )}
        </DocSection>

        <DocSection id="scope" title="What it covers">
          <p>
            Novus Data follows the physical and regulatory machinery of trade: shipping and
            freight, chokepoints, ports, trade policy, concentrated industrial inputs, the energy
            costs attached to moving goods, and the economic releases that describe all of it.
          </p>
          <p>
            What is going wrong at any moment is kept in{' '}
            <TextLink href="/disruptions">the register</TextLink>, and{' '}
            <TextLink href="/exposure">the exposure chart</TextLink> maps each entry to the
            companies and sectors it reaches. {publication.newsletter.name} summarises the
            movement in both by email.
          </p>
          {mancaleEnabled ? (
            <p>
              The <TextLink href="/mancale">Mancalë Index</TextLink> is the site&rsquo;s one
              calculated indicator. Each week it sets how unusually much English-language news
              mentions a shipping chokepoint against how unusually few ships passed through it,
              both scored from 0 to 6 against a fixed 2019&ndash;22 normal. It describes the past
              week; it does not forecast.
            </p>
          ) : null}
          <p>
            <TextLink standalone href="/coverage">
              Each topic is set out in full, with why it matters
            </TextLink>
            .
          </p>
        </DocSection>

        <DocSection id="readers" title="Who it is for">
          <p>{publication.positioning}</p>
          <p>
            It is written for {publication.primaryReader}. It is also read by{' '}
            {joinWithAnd(publication.secondaryReaders)}.
          </p>
        </DocSection>

        <DocSection id="method" title="How it is produced">
          {publication.methodology.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
          {publication.cadence ? <p>Novus Data is published {publication.cadence}.</p> : null}

          {/* The standard itself, stated rather than gestured at. A reader who
              wants to know whether to trust the chart should be able to find
              out exactly what it takes for something to appear on it. */}
          <div className="border-t border-hairline pt-6">
            <h3 className="text-[1.0625rem] font-medium text-fg">
              What it takes to appear on the exposure chart
            </h3>
            <p className="mt-3">
              Naming a company against a problem is a claim someone may act on, so every one of
              them has to carry four things. An assessment missing any of them is not published —
              the site drops it when the page is built, rather than leaving it to editorial
              discretion.
            </p>
            {/* An unordered list on purpose: these are four requirements that
                all apply at once, not four steps. Numbering a set implies a
                sequence that is not there. */}
            <ul className="mt-4 flex flex-col gap-3">
              {[
                ['A mechanism', 'The sentence explaining how the disruption reaches that company. “Affected” is not a finding.'],
                ['A confidence level', 'How well established the assessment is, stated on the chart itself.'],
                ['A date', 'When the assessment was last true, shown on every cell and every entry.'],
                ['A source', 'At least one, with a publisher and a link you can follow.'],
              ].map(([term, detail]) => (
                <li key={term} className="border-l-2 border-accent pl-4">
                  <span className="text-fg">{term}.</span> {detail}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-hairline pt-6">
            <h3 className="text-[1.0625rem] font-medium text-fg">What the confidence levels mean</h3>
            <dl className="mt-4 flex flex-col gap-3">
              {CONFIDENCES.map((confidence) => (
                <div key={confidence} className="flex flex-col gap-1 sm:flex-row sm:gap-4">
                  <dt className="min-w-[7rem] text-fg">{CONFIDENCE_LABELS[confidence]}</dt>
                  <dd>{CONFIDENCE_NOTES[confidence]}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4">
              Severity is a three-step scale — {SEVERITIES.map((s) => SEVERITY_LABELS[s].toLowerCase()).join(', ')} — and no finer.
              A more granular scale would imply a precision that reading public sources cannot
              support. It measures how hard the problem lands if the mechanism holds; how sure the
              assessment is belongs to the confidence level, so the two are never mixed.
            </p>
            <dl className="mt-4 flex flex-col gap-3">
              {SEVERITIES.map((severity) => (
                <div key={severity} className="flex flex-col gap-1 sm:flex-row sm:gap-4">
                  <dt className="min-w-[7rem] text-fg">{SEVERITY_LABELS[severity]}</dt>
                  <dd>{SEVERITY_NOTES[severity]}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="border-t border-hairline pt-6">
            <h3 className="text-[1.0625rem] font-medium text-fg">How old is too old</h3>
            <p className="mt-3">
              Every register entry carries the date it was last reviewed. An entry not reviewed
              within <span data-numeric>{STALE_AFTER_DAYS}</span> days says so on its own page
              rather than presenting itself as current. The review date is the figure to trust:
              it is a fact about when the work was done, and it does not go out of date the way a
              relative &ldquo;three days ago&rdquo; would.
            </p>
          </div>

          {monitorEnabled ? <div className="border-t border-hairline pt-6">
            <h3 className="text-[1.0625rem] font-medium text-fg" id="live">
              Live readings are not assessments
            </h3>
            <p className="mt-3">
              The <TextLink href="/monitor">monitor</TextLink> shows raw readings from public
              feeds, re-read every fifteen minutes: where news reporting of strikes, blockades,
              sanctions and fighting is running above its own normal,{shipsEnabled ? ' ships heard at chokepoints,' : ''}
              natural hazards{weatherEnabled ? ', port wind' : ''} and energy prices. Each carries the name of its source, a
              link to it, and the time the <em>source</em> produced the data, which is not the same
              as when the page was built. Each is marked delayed or stale against that
              source&rsquo;s own normal update cycle. A feed that fails shows as unavailable, with
              the reason, and nothing is drawn in its place.
            </p>
            <p className="mt-3">
              &ldquo;Above normal&rdquo; is measured, not judged: a place&rsquo;s share of all
              reporting in the last three hours against its share in the same hours on each of the
              previous seven days. It counts reporting, not events. A place counts only reporting
              placed within its own stated radius, drawn to leave out large cities whose news is
              not about it, and a city with no measurable normal is listed but never flagged.
              Flags are published rules
              firing on readings — every rule is printed on the monitor — and a flag is a reason to
              look, not a finding.
            </p>
            <p className="mt-3">
              None of it feeds the register or the exposure chart automatically. A reading becomes
              a register entry only when it has been read, explained and sourced to the standard
              above.
            </p>
          </div> : null}
        </DocSection>

        {publication.independence && publication.independence.length > 0 ? (
          <DocSection id="independence" title="Independence">
            {publication.independence.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
          </DocSection>
        ) : null}

        <DocSection id="corrections" title="Corrections">
          {publication.corrections.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </DocSection>

        <DocSection id="contact" title="Contact">
          {env.contactEmail ? (
            <p>
              Corrections, questions and sources are welcome at{' '}
              <MailLink email={env.contactEmail} />.
              Corrections are the most useful thing you can send.
            </p>
          ) : (
            <p>
              <TextLink href="/contact">Contact details</TextLink> are on their own page.
            </p>
          )}
        </DocSection>
      </DocPage>

      <Container className="mt-10">
        <SubscribePanel campaign="about" className="max-w-reading" />
      </Container>
    </>
  );
}

/** "a, b and c" — no Oxford comma, matching the rest of the site's prose. */
function joinWithAnd(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
