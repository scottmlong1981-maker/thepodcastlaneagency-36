// ---------------------------------------------------------------------------
// Scheduled function: once a week, checks YouTube for a new episode and only
// then pokes the Netlify build hook. The build itself is what syncs the feed
// (see scripts/sync-episodes.mjs, wired to the "prebuild" npm script).
//
// Each production deploy costs Netlify credits, so this no longer rebuilds
// on a timer. It compares the channel feed with /feed-seen.json, the list of
// video ids the live site was built with, and deploys only when a full-length
// upload from the last 14 days is missing. A check that cannot reach YouTube
// does nothing; next week's check tries again.
//
// Requires one environment variable in Netlify:
//   BUILD_HOOK_URL  - Project configuration > Developer settings > Build hooks
//
// Without it, this logs and does nothing, so a missing variable is harmless.
// ---------------------------------------------------------------------------

import { MARKER_PATH, fetchUploads, unseenUploads } from '../../scripts/feed-check.mjs';

async function seenIds() {
  const site = process.env.URL || 'https://thepodcastlaneagency.com';
  try {
    const response = await fetch(`${site}${MARKER_PATH}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const { ids } = await response.json();
    return Array.isArray(ids) ? ids : null;
  } catch {
    return null;
  }
}

export default async () => {
  const hook = process.env.BUILD_HOOK_URL;

  if (!hook) {
    console.log('No BUILD_HOOK_URL set; skipping the scheduled check.');
    return new Response('skipped', { status: 200 });
  }

  let uploads;
  try {
    uploads = await fetchUploads();
  } catch (error) {
    console.log(`YouTube feed unavailable (${error.message}); no deploy today.`);
    return new Response('feed unavailable', { status: 200 });
  }

  const seen = await seenIds();
  // No marker yet (the first deploy after this change): treat everything
  // recent as new once, so the marker gets published.
  const fresh = unseenUploads(uploads, seen || []);

  if (!fresh.length) {
    console.log('No new episodes on YouTube; no deploy needed.');
    return new Response('up to date', { status: 200 });
  }

  try {
    const response = await fetch(hook, { method: 'POST' });
    if (!response.ok) throw new Error(`Build hook returned ${response.status}`);
    console.log(`New on YouTube: ${fresh.map((u) => u.id).join(', ')}. Rebuild triggered.`);
    return new Response('triggered', { status: 200 });
  } catch (error) {
    console.error(`Could not trigger the rebuild: ${error.message}`);
    return new Response('failed', { status: 500 });
  }
};

// Once a week: Fridays at 13:00 UTC (6 AM Phoenix), the morning after the
// usual Thursday release. At most one deploy a week, and none in a week with
// no new episode. Change the last field (5 = Friday, 0 = Sunday ... 6 =
// Saturday) to move the day.
export const config = { schedule: '0 13 * * 5' };
