import clsx from 'clsx';

import { CopyText } from '@/components/copy-text';
import { ExternalLink, MailtoLink } from '@/components/text-link';
import { absoluteUrl } from '@/lib/env';
import { forwardLink, shareText } from '@/lib/subscribe';

/**
 * "Share: LinkedIn · X · Email" under a post or a register entry.
 *
 * Plain links on purpose. The networks' own share buttons load their scripts
 * and set their cookies for every reader who merely sees them, which would
 * make /privacy untrue and add the site's first third-party script. A plain
 * link sends nothing to anyone until a reader clicks it. The email draft
 * includes a separate invitation so a forwarded story can lead to a signup.
 *
 * The way to pass a page on sits where a reader finishes it. Hidden in print,
 * where a link cannot be followed; the printed page carries its permanent
 * address instead (PrintPermalink).
 */
export function ShareLinks({
  path,
  title,
  summary,
  className,
}: {
  /** Site-relative path of the page being shared. */
  path: string;
  title: string;
  /** A dated, sourced reading to include when copying or emailing an index page. */
  summary?: string;
  className?: string;
}) {
  const url = absoluteUrl(`${path}?via=share`);
  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const x = `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;
  const email = forwardLink(title, path, summary);

  return (
    <div className={clsx('flex flex-wrap items-center gap-x-4 text-meta text-muted print:hidden', className)}>
      <span>Share</span>
      <ExternalLink standalone href={linkedIn}>LinkedIn</ExternalLink>
      <ExternalLink standalone href={x}>X</ExternalLink>
      <MailtoLink className="inline-flex min-h-11 items-center" href={email}>Email</MailtoLink>
      {summary ? (
        <CopyText value={shareText(title, 'share', path, summary)} label="Copy weekly summary" />
      ) : (
        <CopyText value={url} label="Copy link" />
      )}
    </div>
  );
}
