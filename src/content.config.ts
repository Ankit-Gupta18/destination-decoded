import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One travel story = one folder in `src/content/posts/<slug>/` containing
 * `index.md` plus the photos for that trip. Run `npm run new "My Trip"` to scaffold one.
 */
const posts = defineCollection({
  loader: glob({
    pattern: ['**/index.md', '!**/_*/**'],
    base: './src/content/posts',
    // folder name becomes the URL slug
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) => {
    const country = z.object({
      name: z.string(),
      /** ISO 3166-1 alpha-2 code, e.g. "JP" – used for the flag */
      code: z.string().length(2),
    });

    const stop = z.object({
      name: z.string(),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      note: z.string().optional(),
    });

    const stay = z.object({
      name: z.string(),
      place: z.string(),
      type: z
        .enum(['hotel', 'hostel', 'guesthouse', 'apartment', 'resort', 'camping', 'homestay', 'other'])
        .default('hotel'),
      nights: z.number().int().positive().optional(),
      /** 1–5 */
      rating: z.number().min(1).max(5).optional(),
      /** free text, e.g. "₹6,500 / night" */
      price: z.string().optional(),
      note: z.string().optional(),
      link: z.string().url().optional(),
      image: image().optional(),
    });

    const place = z.object({
      name: z.string(),
      type: z
        .enum(['sight', 'food', 'hike', 'beach', 'museum', 'market', 'nightlife', 'viewpoint', 'activity', 'other'])
        .default('sight'),
      note: z.string().optional(),
      rating: z.number().min(1).max(5).optional(),
      /** optional label such as "Day 3" */
      day: z.string().optional(),
    });

    // Gallery photos are passphrase-locked, so they are plain file paths (relative to the
    // post folder) rather than image(): image() would publish the originals unprotected.
    // They are encrypted at build time instead (src/pages/gallery-data).
    const photo = z.object({
      src: z.string(),
      alt: z.string(),
      caption: z.string().optional(),
    });

    return z.object({
      title: z.string(),
      /** short, evocative line shown under the title */
      subtitle: z.string().optional(),
      /** used for cards, SEO and social sharing */
      description: z.string(),
      /** trip start date */
      date: z.coerce.date(),
      /** trip end date (optional for day trips) */
      endDate: z.coerce.date().optional(),
      /**
       * Only for places you visited in separate chunks (e.g. Tokyo at the start and end of a trip).
       * When set, these ranges are used for the dates and day counts instead of date/endDate
       * (keep date/endDate as the first start and last end so sorting still works).
       */
      visits: z.array(z.object({ from: z.coerce.date(), to: z.coerce.date().optional() })).default([]),
      cover: image(),
      coverAlt: z.string(),
      /** optional darker photo used behind the homepage hero text (falls back to `cover`) */
      heroImage: image().optional(),
      countries: z.array(country).min(1),
      /** state / prefecture, e.g. "Rajasthan" or "Kyoto": shown on cards and counted in the stats */
      region: z.string().optional(),
      /** true = entry exists (dates, place, map pin) but the story and photos are still to come */
      comingSoon: z.boolean().default(false),
      /** ordered stops: drawn as a route on the map */
      route: z.array(stop).default([]),
      tags: z.array(z.string()).default([]),
      featured: z.boolean().default(false),
      /** drafts are visible in `npm run dev` only */
      draft: z.boolean().default(false),

      // --- "trip at a glance" ---
      rating: z.number().min(1).max(5).optional(),
      budget: z.string().optional(),
      bestTime: z.string().optional(),
      travelStyle: z.string().optional(),
      transport: z.array(z.string()).default([]),

      highlights: z.array(z.string()).default([]),
      tips: z.array(z.string()).default([]),
      stays: z.array(stay).default([]),
      places: z.array(place).default([]),
      gallery: z.array(photo).default([]),
    });
  },
});

/**
 * The tech journal: a separate collection from the travel stories.
 * One write-up = one folder in `src/content/tech/<slug>/` with `index.md` and its images.
 * Series (e.g. "gsoc-2022") are declared in `src/lib/tech.ts`.
 */
const tech = defineCollection({
  loader: glob({
    pattern: ['**/index.md', '!**/_*/**'],
    base: './src/content/tech',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      /** shown as "Updated ..." when you revise an old write-up */
      updated: z.coerce.date().optional(),
      /** optional artwork. Transparent PNG logos work too: they sit on a dark plate, so use light-coloured text/ink */
      cover: image().optional(),
      coverAlt: z.string().default(''),
      /** key of a series declared in src/lib/tech.ts */
      series: z.string().optional(),
      /** position inside the series (0 = prologue) */
      part: z.number().int().min(0).optional(),
      /** free text such as "Weeks 1–2 · 13 – 26 June" */
      period: z.string().optional(),
      tags: z.array(z.string()).default([]),
      featured: z.boolean().default(false),
      /** drafts are visible in `npm run dev` only */
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts, tech };
