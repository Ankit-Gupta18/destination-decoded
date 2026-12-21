import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../../config';
import { getTechPosts, techUrl } from '../../lib/tech';

export async function GET(context: APIContext) {
  const posts = await getTechPosts();
  return rss({
    title: `${SITE.title} · Tech journal`,
    description: 'Write-ups on open source, web development and engineering notes.',
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: techUrl(p),
      categories: p.data.tags,
    })),
    customData: `<language>${SITE.language}</language>`,
  });
}
