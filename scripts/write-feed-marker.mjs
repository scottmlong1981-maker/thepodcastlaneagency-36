// ---------------------------------------------------------------------------
// Runs during the build, after the episode sync. Records every video id this
// build knows about in public/feed-seen.json, so the daily check can tell
// whether YouTube has anything new before spending credits on a deploy.
// ---------------------------------------------------------------------------

import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fetchUploads } from './feed-check.mjs';

const OUT = fileURLToPath(new URL('../public/feed-seen.json', import.meta.url));

const ids = new Set();

try {
  const { episodes, trailer } = await import('../src/data/episodes.js');
  for (const episode of [trailer, ...episodes]) if (episode?.id) ids.add(episode.id);
} catch (error) {
  console.warn(`Feed marker: could not read episodes (${error.message})`);
}

try {
  for (const upload of await fetchUploads()) ids.add(upload.id);
} catch (error) {
  console.warn(`Feed marker: YouTube feed unavailable (${error.message}); using episode data only`);
}

await fs.writeFile(
  OUT,
  JSON.stringify({ builtAt: new Date().toISOString(), ids: [...ids] }) + '\n',
  'utf8',
);
console.log(`Feed marker: recorded ${ids.size} video ids`);
