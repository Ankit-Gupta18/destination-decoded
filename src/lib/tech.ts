import { getCollection, type CollectionEntry } from 'astro:content';
import { url, readingTime } from './posts';

export type TechPost = CollectionEntry<'tech'>;

/** Series are declared here. A write-up joins one with `series: <key>` in its front matter. */
export const SERIES: Record<
  string,
  {
    title: string;
    tagline: string;
    summary: string[];
    stack: string[];
    links: { label: string; href: string }[];
  }
> = {
  'gsoc-2022': {
    title: 'GSoCpedia 2022',
    tagline: 'Google Summer of Code with the Wikimedia Foundation',
    summary: [
      'My diary of Google Summer of Code 2022, where I built the Edit Request Wizard for Wikipedia: a step-by-step form that helps beginners submit an edit request that follows Wikipedia policy.',
      'It is a user script for the front end plus a Node.js backend on Wikimedia Toolforge that verifies sources and quotes. One chapter every two weeks, from the acceptance email to the final chapter.',
    ],
    stack: ['JavaScript', 'Node.js', 'OOUI', 'MediaWiki API', 'Citoid', 'Toolforge', 'GitHub Actions', 'Mocha & Chai'],
    links: [
      { label: 'GSoC project page', href: 'https://summerofcode.withgoogle.com/programs/2022/projects/u0WNs8PY' },
      { label: 'Phabricator task', href: 'https://phabricator.wikimedia.org/T300454' },
      { label: 'Proposal', href: 'https://phabricator.wikimedia.org/T305288' },
    ],
  },
};

export const techUrl = (post: TechPost) => url(`tech/${post.id}/`);
export const techIndexUrl = () => url('tech/');

/** All publishable write-ups, newest first. Drafts only show up in `npm run dev`. */
export async function getTechPosts(): Promise<TechPost[]> {
  const posts = await getCollection('tech', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Write-ups of one series in reading order (prologue first). */
export function seriesPosts(posts: TechPost[], key: string): TechPost[] {
  return posts
    .filter((p) => p.data.series === key)
    .sort((a, b) => (a.data.part ?? 0) - (b.data.part ?? 0) || a.data.date.valueOf() - b.data.date.valueOf());
}

export function partLabel(post: TechPost): string {
  const part = post.data.part;
  if (part === undefined) return '';
  return part === 0 ? 'Prologue' : `Chapter ${part}`;
}

export function techReadingTime(post: TechPost): number {
  return readingTime(post.body);
}

export function allTechTags(posts: TechPost[]) {
  const map = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) map.set(t, (map.get(t) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
