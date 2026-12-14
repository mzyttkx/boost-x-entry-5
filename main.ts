// Boost X round 5 entry (boost-x-daily-20261213-2000).
// Validates POSTS.json (1-4 distinct x.com status URLs from one handle,
// placeholder ids rejected at submit time by the house, flagged here as warnings)
// and writes a deterministic summary to the output directory.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const PLACEHOLDER = /^100000000000000000[1-4]$/;
const PLAY_CODE = 'makefun-sundae-banister-cupcake';
const MIN_ID_LENGTH = 18;

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
const data = JSON.parse(raw) as { posts?: unknown };
if (!Array.isArray(data.posts) || data.posts.length < 1 || data.posts.length > 4) {
  console.error('POSTS.json must list 1 to 4 post URLs');
  process.exit(1);
}

const seen = new Set<string>();
let handle: string | null = null;
const posts = data.posts.map((value) => {
  if (typeof value !== 'string') throw new Error('post entry is not a string');
  const m = value.match(/^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/);
  if (!m) throw new Error(`not an x.com status URL: ${value}`);
  const [, who, id] = m;
  if (handle === null) handle = who;
  if (who !== handle) throw new Error('all posts must come from one X account');
  if (PLACEHOLDER.test(id)) throw new Error(`placeholder post id ${id} must be replaced before submission`);
  if (id.length < MIN_ID_LENGTH) throw new Error(`post id ${id} is implausibly short`);
  if (seen.has(id)) throw new Error(`duplicate post id ${id}`);
  seen.add(id);
  return { url: value, handle: who, id, placeholder: PLACEHOLDER.test(id) };
});

for (let i = 1; i < posts.length; i++) {
  if (BigInt(posts[i].id) <= BigInt(posts[i - 1].id)) throw new Error('post ids must be in chronological order');
}

const summary = {
  competition: 'boost-x-daily-20261213-2000',
  handle,
  count: posts.length,
  placeholders: 0,
  playCode: PLAY_CODE,
  posts,
};

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), JSON.stringify({ posts: posts.map((p) => p.url) }, null, 2) + '\n');
writeFileSync(join(OUTPUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(`boost-x round 5: ${posts.length} posts from @${handle}, ${summary.placeholders} placeholder(s)`);
