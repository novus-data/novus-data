/**
 * Launch gates for sections that are not approved for the public launch.
 *
 * Two switches, not one, because DECISIONS.md launches them separately:
 * articles go live once the first one is finished, so the section never opens
 * empty; the monitor is a new kind of data and needs its own decision. Turning
 * either on needs Gavin and Alex to agree, recorded in DECISIONS.md.
 */
export const articlesEnabled = true;
/**
 * Monitor switched on (proposed 28 November 2026): Gavin asked for it; merging
 * the pull request that sets this is Alex's agreement (DECISIONS.md, "Monitor
 * switched on"). It shows six keyless feeds (port weather is off, below), and ships once
 * AISSTREAM_API_KEY is set. Set back to false to take /monitor, /live.json and
 * /vessels.json down again: they then 404 and no navigation links to them.
 *
 * Switched off on 25 December 2026 (DECISIONS.md, "Trust fixes"): it showed 0
 * ships at all ten chokepoints and no prices, and its ship feed, AISStream,
 * closes on 31 December 2026.
 */
export const monitorEnabled = false;

/**
 * Aircraft at air-cargo hubs on /monitor (OpenSky). OFF until both founders
 * hold OpenSky's written answer on commercial use (DECISIONS.md), so the
 * section does not render at all, not even as "not switched on".
 */
export const airEnabled = false;

/**
 * Port weather on /monitor (Open-Meteo). OFF, for two reasons: its free API is
 * for non-commercial use only and this site may charge, and on 28 November 2026
 * the feed could not be reached from GitHub's runner, so no real reading from it
 * has been seen (DECISIONS.md, "Monitor switched on"). While off, no call is
 * made, the section, its feed-status row and its wind rule are not drawn, the
 * home page and About do not mention wind, and /live.json reports the source as
 * not configured.
 */
export const weatherEnabled = false;

/**
 * The Mancalë Index (/mancale), added 21 October 2026 and switched on by Alex
 * on 25 October 2026 (DECISIONS.md, "The Mancalë Index"). It also gates
 * /mancale/scorecard. Set to false to take both down: they then 404 and no
 * navigation links to them.
 */
export const mancaleEnabled = true;

/**
 * Novus Trade Radar, Beta 4 (/radar and /radar/beta-4). Gavin asked for it on
 * 29 December 2026; merging the pull request that adds this is Alex's agreement
 * (DECISIONS.md, "The company site"). It is drawn from the register and the
 * Mancalë data already in this repository, at build time: it has no ship or
 * aircraft feed and calls nothing. Set to false to take both pages down: they
 * then 404 and nothing links to them.
 */
export const radarBetaEnabled = false;

/**
 * My portfolio (/portfolio): a reader's own list of companies, checked in the
 * browser against the register. Gavin asked for it on 30 December 2026; merging
 * the pull request that adds this is Alex's agreement (DECISIONS.md, "My
 * portfolio and the terminal page"). Set to false to take the page down: it
 * then 404s and nothing links to it.
 */
export const portfolioEnabled = true;

/**
 * The page for the desktop app (/download). Same request, same agreement, and
 * its own switch, because the app's name is not settled and no file is hosted.
 * Until src/config/terminal.ts lists a release, the page says the app is not
 * out yet and offers no download.
 */
export const terminalEnabled = true;

/**
 * Where subscribe buttons send a reader. 'beehiiv-link' is the original:
 * Beehiiv's hosted sign-up. 'mailto' is a temporary workaround agreed on
 * 15 October 2026 (DECISIONS.md) while Beehiiv's sign-up was losing test
 * sign-ups: the button opens an email to the contact address and the editor
 * adds the sender to Beehiiv by hand. The site stores nothing either way.
 *
 * Revert to 'beehiiv-link' once a fresh test address completes Beehiiv's own
 * sign-up and appears in Audience. With no contact address configured,
 * 'mailto' falls back to the Beehiiv link rather than a dead button.
 */
export const subscribeVia: 'mailto' | 'beehiiv-link' = 'beehiiv-link';

/**
 * Cookie-free visitor counter (Vercel Web Analytics), agreed by both founders
 * on 26 December 2026 (DECISIONS.md, "A visitor counter"). The script loads only
 * on the production deployment, never on a preview or a local build. /privacy
 * reads this switch, so set it to false to remove the script and the wording
 * together.
 */
export const visitorCounterEnabled = true;
