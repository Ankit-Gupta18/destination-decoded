import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** All publishable posts, newest first. Drafts only show up in `npm run dev`. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/* ---------- urls ---------- */

/** Prefix a site-relative path with the configured base (needed for GitHub project pages). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const clean = path.replace(/^\/+/, '');
  return `${base}/${clean}`;
}

export const postUrl = (post: Post) => url(`journal/${post.id}/`);
export const countryUrl = (name: string) => url(`destinations/${slugify(name)}/`);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ---------- formatting ---------- */

export function flag(code: string): string {
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(127397 + c.charCodeAt(0))).join('');
}

const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts });

export function formatDate(d: Date, style: 'long' | 'short' | 'month' = 'long'): string {
  if (style === 'month') return fmt(d, { month: 'long', year: 'numeric' });
  if (style === 'short') return fmt(d, { day: 'numeric', month: 'short', year: 'numeric' });
  return fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function dateRange(start: Date, end?: Date): string {
  if (!end || start.valueOf() === end.valueOf()) return formatDate(start, 'short');
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();
  if (sameMonth) return `${fmt(start, { day: 'numeric' })} – ${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  if (sameYear) return `${fmt(start, { day: 'numeric', month: 'short' })} – ${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return `${formatDate(start, 'short')} – ${formatDate(end, 'short')}`;
}

const DAY = 86_400_000;

/** The date ranges of a post: `visits` when given (split trips), otherwise date → endDate. */
export function postRanges(post: Post): { from: Date; to: Date }[] {
  const { date, endDate, visits } = post.data;
  if (visits.length) return visits.map((v) => ({ from: v.from, to: v.to ?? v.from }));
  return [{ from: date, to: endDate ?? date }];
}

/** Human readable dates, e.g. "23 – 26 Dec 2023" or "11 – 14 Oct & 22 – 24 Oct 2026". */
export function postDates(post: Post): string {
  const ranges = postRanges(post);
  if (ranges.length === 1) return dateRange(ranges[0].from, ranges[0].to);
  const years = new Set(ranges.map((r) => r.to.getUTCFullYear()));
  return ranges
    .map((r, i) => {
      const last = i === ranges.length - 1;
      if (years.size === 1 && !last) {
        const sameMonth = r.from.getUTCMonth() === r.to.getUTCMonth();
        const sameDay = r.from.valueOf() === r.to.valueOf();
        if (sameDay) return fmt(r.from, { day: 'numeric', month: 'short' });
        return sameMonth
          ? `${fmt(r.from, { day: 'numeric' })} – ${fmt(r.to, { day: 'numeric', month: 'short' })}`
          : `${fmt(r.from, { day: 'numeric', month: 'short' })} – ${fmt(r.to, { day: 'numeric', month: 'short' })}`;
      }
      return dateRange(r.from, r.to);
    })
    .join(' & ');
}

/** Days spent at this place (all visits added up). */
export function tripDays(post: Post): number {
  return postRanges(post).reduce((n, r) => n + Math.max(1, Math.round((r.to.valueOf() - r.from.valueOf()) / DAY) + 1), 0);
}

export function readingTime(body = ''): number {
  const words = body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/* ---------- aggregates ---------- */

const HIDDEN_UI_TAGS = new Set(['coast', 'temples', 'day-trip']);

export function visibleTags(tags: string[]) {
  return tags.filter((tag) => !HIDDEN_UI_TAGS.has(tag.toLowerCase()));
}

export function allCountries(posts: Post[]) {
  const map = new Map<string, { name: string; code: string; posts: Post[] }>();
  for (const post of posts) {
    for (const c of post.data.countries) {
      const entry = map.get(c.code) ?? { name: c.name, code: c.code, posts: [] };
      entry.posts.push(post);
      map.set(c.code, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name));
}

export function allTags(posts: Post[]) {
  const map = new Map<string, number>();
  for (const post of posts) for (const t of visibleTags(post.data.tags)) map.set(t, (map.get(t) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/**
 * Which post's cover represents a country on the Destinations tiles (country code → post folder name).
 * Countries not listed here fall back to their newest post.
 */
export const tileCoverPost: Record<string, string> = {
  JP: 'kyoto', // Yasaka Pagoda at dusk
  IN: 'coorg', // green hills of Coorg
};

/** The post whose cover should be shown on a country's destination tile. */
export function tileCover(code: string, posts: Post[]): Post {
  return posts.find((p) => p.id === tileCoverPost[code.toUpperCase()]) ?? posts[0];
}

/** Great-circle distance between two coordinates, in kilometres. */
function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Straight-line distance between every city-level stop and the next one, in the order I visited them
 * (each visit of every post counts, so a city visited twice is passed through twice).
 * It is a lower bound: it ignores the winding roads and the trip home.
 */
export function travelKm(posts: Post[]): number {
  const legs = posts.flatMap((p) => postRanges(p).map((r) => ({ from: r.from.valueOf(), to: r.to.valueOf(), stops: postCityStops(p) })));
  legs.sort((a, b) => a.from - b.from || a.to - b.to);
  const path = legs.flatMap((l) => l.stops);
  let km = 0;
  for (let i = 0; i < path.length - 1; i++) km += haversineKm(path[i], path[i + 1]);
  return km;
}

/** Unique calendar days spent travelling (overlapping posts are not double counted). */
export function uniqueDays(posts: Post[]): number {
  const days = new Set<number>();
  for (const p of posts) {
    for (const r of postRanges(p)) {
      for (let t = r.from.valueOf(); t <= r.to.valueOf(); t += DAY) days.add(Math.round(t / DAY));
    }
  }
  return days.size;
}

export function siteStats(posts: Post[]) {
  const countries = new Set<string>();
  const cities = new Set<string>();
  const places = new Set<string>();
  const regions = new Set<string>();
  for (const p of posts) {
    p.data.countries.forEach((c) => countries.add(c.code));
    cityNames(p).forEach((c) => cities.add(slugify(c)));
    p.data.route.forEach((r) => places.add(r.name.toLowerCase()));
    if (p.data.region) regions.add(p.data.region.toLowerCase());
  }
  return {
    trips: posts.length,
    countries: countries.size,
    cities: cities.size,
    places: places.size,
    regions: regions.size,
    days: uniqueDays(posts),
    km: Math.round(travelKm(posts)),
  };
}

const CITY_OVERRIDES: Record<string, string[]> = {
  'south-india-family-journey': [],
  udaipur: ['Mount Abu', 'Udaipur'],
};

function cityNames(post: Post): string[] {
  const override = CITY_OVERRIDES[post.id];
  if (override) return override;
  return post.data.title
    .split(/\s*(?:&|\/|\+|\band\b)\s*/i)
    .map((name) => name.trim())
    .filter(Boolean);
}

/** City-level coordinates for overview maps. Falls back to the closest named route stop when a city is represented by a landmark. */
export function postCityStops(post: Post): { name: string; lat: number; lng: number }[] {
  return cityNames(post)
    .map((name) => {
      const citySlug = slugify(name);
      const stop =
        post.data.route.find((r) => slugify(r.name) === citySlug) ??
        post.data.route.find((r) => {
          const routeSlug = slugify(r.name);
          return routeSlug.includes(citySlug) || citySlug.includes(routeSlug);
        }) ??
        post.data.route[0];

      return stop ? { name, lat: stop.lat, lng: stop.lng } : null;
    })
    .filter((stop): stop is { name: string; lat: number; lng: number } => Boolean(stop));
}

/** States / prefectures covered by a set of posts, most visited first. */
export function regionsOf(posts: Post[]) {
  const map = new Map<string, number>();
  for (const p of posts) if (p.data.region) map.set(p.data.region, (map.get(p.data.region) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function relatedPosts(post: Post, posts: Post[], limit = 3): Post[] {
  const codes = new Set(post.data.countries.map((c) => c.code));
  const tags = new Set(post.data.tags);
  return posts
    .filter((p) => p.id !== post.id)
    .map((p) => {
      let score = 0;
      p.data.countries.forEach((c) => codes.has(c.code) && (score += 3));
      p.data.tags.forEach((t) => tags.has(t) && (score += 1));
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || b.p.data.date.valueOf() - a.p.data.date.valueOf())
    .slice(0, limit)
    .map((x) => x.p);
}

/** Pretty label for a post's countries, e.g. "Peru & Chile". */
export function countryLabel(post: Post): string {
  const names = post.data.countries.map((c) => c.name);
  if (names.length <= 2) return names.join(' & ');
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

export function placeLabel(post: Post): string {
  const first = post.data.route[0]?.name;
  if (!first) return countryLabel(post);
  const { region } = post.data;
  const where = region && region.toLowerCase() !== first.toLowerCase() ? region : post.data.countries[0].name;
  return `${first}, ${where}`;
}
