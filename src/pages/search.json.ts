import { getImage } from 'astro:assets';
import { getPosts, postUrl, countryLabel, formatDate, visibleTags } from '../lib/posts';
import { getTechPosts, techUrl, SERIES } from '../lib/tech';

/** Static search index consumed by the ⌘K palette. */
export async function GET() {
  const posts = await getPosts();
  const techPosts = await getTechPosts();
  const stories = await Promise.all(
    posts.map(async (p) => ({
      type: 'story' as const,
      title: p.data.title,
      subtitle: p.data.subtitle ?? p.data.description,
      url: postUrl(p),
      meta: p.data.region ? `${p.data.region}, ${countryLabel(p)}` : countryLabel(p),
      tags: visibleTags(p.data.tags),
      places: [...(p.data.region ? [p.data.region] : []), ...p.data.route.map((r) => r.name), ...p.data.places.map((x) => x.name), ...p.data.stays.map((s) => s.name)],
      date: formatDate(p.data.date, 'month'),
      img: (await getImage({ src: p.data.cover, width: 160, height: 120, format: 'webp' })).src,
    })),
  );
  const tech = await Promise.all(
    techPosts.map(async (p) => ({
      type: 'tech' as const,
      title: p.data.title.replace(/^GSoCpedia 2022:\s*/, ''),
      subtitle: p.data.description,
      url: techUrl(p),
      meta: p.data.series ? SERIES[p.data.series]?.title ?? 'Tech journal' : 'Tech journal',
      tags: p.data.tags,
      places: [p.data.series ? SERIES[p.data.series]?.title ?? '' : '', p.data.period ?? ''].filter(Boolean),
      date: formatDate(p.data.date, 'month'),
      img: p.data.cover ? (await getImage({ src: p.data.cover, width: 160, height: 120, format: 'webp' })).src : '',
    })),
  );
  const index = [...stories, ...tech];
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json' } });
}
