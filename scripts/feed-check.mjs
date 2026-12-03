// ---------------------------------------------------------------------------
// Shared by the daily check (netlify/functions/rebuild.mjs) and the build
// (scripts/write-feed-marker.mjs).
//
// Every production deploy costs Netlify credits, so the site is rebuilt only
// when YouTube has a video the live site was not built with. The build writes
// the ids it saw to /feed-seen.json; the daily check compares the channel feed
// against that file.
// ---------------------------------------------------------------------------

export const CHANNEL_ID = 'UCRsTfV9FElPpALM4fpY8JrQ';
export const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
export const MARKER_PATH = '/feed-seen.json';

/** Uploads in the channel feed, newest first, as { id, published, short }. */
export function parseUploads(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, block]) => {
    const id = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    const published = block.match(/<published>([^<]+)<\/published>/)?.[1];
    const link = block.match(/<link[^>]*href="([^"]+)"/)?.[1] || '';
    return { id, published, short: link.includes('/shorts/') };
  }).filter((entry) => entry.id);
}

export async function fetchUploads(fetcher = fetch) {
  const response = await fetcher(FEED_URL);
  if (!response.ok) throw new Error(`YouTube feed returned ${response.status}`);
  return parseUploads(await response.text());
}

/**
 * Full-length uploads from the last `days` days that the live site has not
 * seen. Limiting to recent uploads means a video the build cannot pick up for
 * some reason causes at most a few retries, never a deploy every day forever.
 */
export function unseenUploads(uploads, seenIds, { now = Date.now(), days = 14 } = {}) {
  const seen = new Set(seenIds);
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  return uploads.filter(
    (upload) =>
      !upload.short &&
      !seen.has(upload.id) &&
      Date.parse(upload.published || 0) >= cutoff,
  );
}
