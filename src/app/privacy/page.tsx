import type { Metadata } from 'next';

import { DocPage, DocSection } from '@/components/doc-page';
import { PageHeader } from '@/components/page-header';
import { ExternalLink, TextLink } from '@/components/text-link';
import { monitorEnabled, portfolioEnabled, subscribeVia, visitorCounterEnabled } from '@/config/launch';
import { publication } from '@/config/publication';
import { accountsConfigured, env } from '@/lib/env';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Privacy',
  description: `What ${publication.name} does and does not collect.`,
  path: '/privacy',
});

/*
 * This page is a plain description of how the site actually behaves today. It
 * is deliberately not drafted as a legal privacy policy, and it has not been
 * reviewed by anyone qualified to write one. If embeds, a comment system or
 * another script is added, or what the visitor counter sends changes, this page
 * stops being accurate the moment that change ships — update it in the same
 * change.
 */
export default function PrivacyPage() {
  // The page describes what this deployment actually does. With no account
  // store configured there is genuinely nothing held, and saying otherwise
  // would be its own kind of inaccuracy.
  const accounts = accountsConfigured();
  const contents = [
    { id: 'site', label: 'This site' },
    ...(visitorCounterEnabled ? [{ id: 'visits', label: 'Counting visits' }] : []),
    { id: 'accounts', label: 'Accounts' },
    { id: 'subscribing', label: 'Subscribing' },
    { id: 'email', label: 'Email you send' },
    { id: 'changes', label: 'Changes' },
  ];

  return (
    <>
      <PageHeader
        title="Privacy"
        lede="What this site does with information, described plainly."
      />

      <DocPage contents={contents}>
        <DocSection id="site" title="This site">
          <p>
            The pages you read — the register, the exposure chart, the company and sector pages
            and the briefing archive{monitorEnabled ? ', plus the monitor' : ''} — are
            served as pre-built files.{' '}
            {visitorCounterEnabled
              ? 'They embed no tracking pixels and load no advertising or social media scripts. The one thing counted as you read is page views, described below.'
              : 'They run no analytics, embed no tracking pixels and load no third-party scripts. Nothing you do while reading is recorded by Novus Data.'}
          </p>
          {monitorEnabled ? (
            <p>
              The monitor is rebuilt on the server every fifteen minutes from public data feeds.
              Your browser never contacts those feeds, so none of them learns anything about you.
              While the monitor is open, it asks this site — and only this site — for a newer copy
              every five minutes. Headlines on it link to other publishers&rsquo; websites, which
              have their own privacy terms once you follow a link.
            </p>
          ) : null}
          {portfolioEnabled ? (
            <p>
              If you make a list on <TextLink href="/portfolio">My portfolio</TextLink>, the names on
              it are kept in your browser&rsquo;s own storage on that device and compared with the
              register there. The list is never sent to us. Clearing it on that page, or clearing
              your browser&rsquo;s data for this site, removes it.
            </p>
          ) : null}
          {accounts ? (
            <p>
              One cookie exists, and only after you sign in: a session cookie set by Supabase, the
              service that handles sign-in. It is what keeps you signed in between pages. It is
              not used to track reading, it is not shared, and signing out removes it. If you
              never sign in, the site sets no cookie at all.
            </p>
          ) : null}
          <p>
            The site is hosted on Vercel, which keeps standard server logs of requests, including
            IP addresses, in the ordinary course of serving a website. Novus Data does not read
            those logs to identify readers.
          </p>
        </DocSection>

        {visitorCounterEnabled ? (
          <DocSection id="visits" title="Counting visits">
            <p>
              The live site counts page views, so we can see what gets read. It uses Vercel Web
              Analytics, from the company that hosts the site. The counting script is Vercel&rsquo;s,
              served from this site&rsquo;s own address.
            </p>
            <p>
              For each page view it may store the time, the page&rsquo;s address, where you came
              from if your browser says, your approximate location (country, region and city), and
              your type of device, operating system and browser. Anything after a ? or # in the
              page&rsquo;s address is cut off before it is counted, so what you type into a
              search box here is not part of the count. The address you came from is sent as your
              browser gives it.
            </p>
            <p>
              <strong className="font-medium text-fg">The counter sets no cookie.</strong> To tell
              one visitor from another, Vercel makes a code, called a hash, from the request your
              browser sends, and discards it after 24 hours. Vercel says what it stores is not tied
              to any person or IP address. We do not use it to identify anyone.
            </p>
            <p>
              <ExternalLink standalone href="https://vercel.com/docs/analytics/privacy-policy">
                How Vercel Web Analytics handles privacy
              </ExternalLink>
            </p>
          </DocSection>
        ) : null}

        {accounts ? (
          <DocSection id="accounts" title="If you create an account">
            <p>
              Accounts are optional. Everything on this site is free to read without one, and
              nothing is withheld from readers who do not have one.
            </p>
            <p>
              <strong className="font-medium text-fg">There is no password.</strong> Signing in
              works by emailed link: you enter an address, we email a one-time link, and clicking
              it signs you in. No password is ever chosen, typed, transmitted or stored — so there
              is no password here to be stolen or reused.
            </p>
            <p>What is held, in full:</p>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                <strong className="font-medium text-fg">Your email address</strong>, because
                signing in and any future alert has to reach you somewhere.
              </li>
              <li>
                <strong className="font-medium text-fg">The companies, sectors and categories
                you follow</strong>, because that is the point of having an account.
              </li>
              <li>
                <strong className="font-medium text-fg">Your alert preferences</strong> — whether
                alerts are on, how severe a problem has to be, and which channels.
              </li>
              <li>
                <strong className="font-medium text-fg">The date you joined.</strong>
              </li>
            </ul>
            <p>
              That is the whole list. No name is required. No IP address, device, browser or
              reading history is attached to your account. What you follow is not used to profile
              you, is not sold, and is not shared with anyone.
            </p>
            <p>
              This data lives in a Supabase database, which provides the sign-in and the storage.
              Supabase can technically reach the data it stores, as any database provider can.
            </p>
            <p>
              <ExternalLink standalone href="https://supabase.com/privacy">
                Supabase&rsquo;s privacy policy
              </ExternalLink>
            </p>
            <p>
              <strong className="font-medium text-fg">Deleting is immediate and complete.</strong>{' '}
              There is a delete button on your account page. It removes your address, what you
              follow and your preferences at once. Nothing is soft-deleted, archived or kept in a
              form that could be restored, and you do not have to email anyone to ask.
            </p>
          </DocSection>
        ) : (
          <DocSection id="accounts" title="Accounts are not open">
            <p>
              Accounts are not open. There is no sign-in form on this site, and nothing about you is
              collected for accounts.
            </p>
            <p>
              When accounts go live, this page will describe exactly what is held and why in the
              same release, not afterwards.
            </p>
          </DocSection>
        )}

        <DocSection id="subscribing" title="Subscribing">
          {subscribeVia === 'mailto' && env.contactEmail ? (
            <p>
              For now, subscribing means emailing {env.contactEmail}. Your message and address
              sit in that ordinary email account until I add the address to Beehiiv by hand; they
              are used for nothing else and not shared. A subscribe email is deleted 30 days after
              the address is added to Beehiiv. You can ask for it to be deleted sooner by emailing
              the same address. Once your
              address is on the list, Beehiiv sends the newsletter, stores the subscriber list and
              handles unsubscribes, and Beehiiv&rsquo;s privacy policy governs it from that point.
            </p>
          ) : (
            <p>
              Subscribing happens on Beehiiv, not here. When you subscribe, your email address goes
              to Beehiiv, which sends the newsletter, stores the subscriber list and handles
              unsubscribes. Beehiiv&rsquo;s privacy policy governs what happens to it from that
              point, and its terms are between you and Beehiiv.
            </p>
          )}
          {subscribeVia === 'mailto' && env.contactEmail ? null : (
            <p>
              A signup link tells Beehiiv which part of the site or which invitation brought you
              there. We use fixed labels such as “briefing” or “LinkedIn”. We do not include
              your address, a reader ID or your search terms in those labels. Beehiiv can record
              them with your subscription.
            </p>
          )}
          <p>
            Copy buttons put public links or summaries on your clipboard when you press them.
            We never read your clipboard. Sharing by email opens a draft in your email app.
            You choose the recipient and whether to send it.
          </p>
          <p>
            <ExternalLink standalone href="https://www.beehiiv.com/privacy">
              Beehiiv&rsquo;s privacy policy
            </ExternalLink>
          </p>
          <p>Every issue includes an unsubscribe link. Unsubscribing removes you from the list.</p>
        </DocSection>

        <DocSection id="email" title="Email you send">
          {env.contactEmail ? (
            <p>
              If you email {publication.name}, that message and your address sit in an ordinary
              email account. They are not added to the subscriber list, and they are not shared,
              unless the message asks to subscribe.
            </p>
          ) : (
            <p>
              No contact address is published yet. When one is, mail sent to it will sit in an
              ordinary email account and will not be added to the subscriber list.
            </p>
          )}
        </DocSection>

        <DocSection id="changes" title="Changes">
          <p>
            If this site adds anything new that collects information, such as an embedded form,
            this page will be updated before that change goes live. That rule has applied before:
            this page was rewritten in the same release that made accounts possible, rather than
            after it.
          </p>
          <p>
            Questions about any of this can go to{' '}
            <TextLink href="/contact">the contact page</TextLink>.
          </p>
        </DocSection>
      </DocPage>
    </>
  );
}
