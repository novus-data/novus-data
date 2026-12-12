import assert from 'node:assert/strict';

import { absoluteUrl } from '../../src/lib/env';
import {
  forwardLink, headerCampaign, samplePath, shareText, signupDestination, taggedSubscribeUrl,
} from '../../src/lib/subscribe';

const base = 'https://example.invalid/subscribe?ref=publication&utm_source=replace#form';
const sample = '/briefings/example';

assert.equal(headerCampaign('/'), 'home-header');
assert.equal(headerCampaign('/briefings'), 'briefings-header');
assert.equal(headerCampaign(sample), 'briefing-header');
assert.equal(headerCampaign('/entities/a-reader@example.invalid'), 'entity-header');
assert.equal(headerCampaign('/private/anything'), 'site-header');
assert.equal(taggedSubscribeUrl('/local', 'home'), null);
assert.equal(taggedSubscribeUrl('javascript:void(0)', 'home'), null);
assert.equal(signupDestination('beehiiv-link', null, null, 'home'), null);
assert.match(signupDestination('mailto', 'desk@example.invalid', base, 'home')!, /^mailto:desk@example\.invalid\?/);
assert.equal(signupDestination('mailto', null, base, 'home'), taggedSubscribeUrl(base, 'home'));

for (const via of [null, '', 'constructor', '__proto__', 'name@example.invalid', 'linkedin&email=x']) {
  const url = new URL(taggedSubscribeUrl(base, 'home-top', via)!);
  assert.equal(samplePath(sample, via), sample);
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    ref: 'publication', utm_source: 'novusdata.news', utm_medium: 'site', utm_campaign: 'home-top',
  });
  assert.equal(url.hash, '#form');
}
for (const [via, source, medium] of [
  ['linkedin', 'linkedin', 'social'], ['profile', 'linkedin', 'profile'],
  ['partner', 'partner', 'newsletter'], ['forward', 'reader', 'email'],
  ['share', 'reader', 'share'], ['club', 'club', 'referral'],
  ['directory', 'directory', 'referral'], ['qr', 'print', 'qr'],
]) {
  const url = new URL(signupDestination('beehiiv-link', null, base, 'site-header', via)!);
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    ref: 'publication', utm_source: source, utm_medium: medium, utm_campaign: `briefing-${via}`,
  });
  assert.equal(samplePath(sample, via), `${sample}?via=${via}`);
}

const subject = 'Fuel & freight #1';
const mail = new URL(forwardLink(subject, sample));
assert.equal(mail.pathname, '');
assert.equal(mail.searchParams.get('subject'), subject);
assert.ok(mail.searchParams.get('body')?.includes(absoluteUrl(`${sample}?via=forward`)));
assert.ok(mail.searchParams.get('body')?.endsWith(absoluteUrl('/subscribe?via=forward')));
const snippet = shareText(subject, 'share', '/mancale', 'A dated reading');
assert.ok(snippet.includes('A dated reading'));
assert.ok(snippet.endsWith(absoluteUrl('/subscribe?via=share')));
console.log('PASS signup destinations, invitation allowlist, sample attribution and reader-initiated sharing');
