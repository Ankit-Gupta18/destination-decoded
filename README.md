# Destination Decoded

A black-themed, fully static travel diary. No database, no backend: every story is a Markdown file plus its photos, and the whole site deploys as one bundle (GitHub Pages workflow included).

Built with [Astro](https://astro.build), vanilla TypeScript and Leaflet.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in ./dist
npm run preview    # serve the production build
```

## Add a new post (about 2 minutes)

```bash
npm run new "Three Days in Lisbon"
```

This creates `src/content/posts/three-days-in-lisbon/` containing `index.md` and a placeholder `cover.jpg`.

1. Drop your photos into that folder and replace `cover.jpg`.
2. Fill in `index.md` (set `region`, and use `visits` if you went to the same place twice). The top block (front matter) holds the trip facts: dates, countries, route coordinates, stays, places and gallery. Below it you write the diary in Markdown.
3. Set `draft: false` when you are ready. Drafts only show in `npm run dev`.
4. `git add . && git commit -m "New post" && git push`. GitHub rebuilds and publishes automatically.

Everything else is generated for you: the home page, journal filters, country pages (with a state-by-state list), map, timeline, search (press `⌘K` or `/`), RSS feed and sitemap.

Full reference of the front matter fields: `src/content.config.ts` (every field is typed and validated, and the build tells you exactly what is missing). `templates/post.md` is a commented example.

## Tech journal (separate from the travel diary)

The **Tech** tab has its own content collection in `src/content/tech/` (one folder per write-up: `index.md` plus its images) and its own pages under `src/pages/tech/`. It does not touch the travel stories, map, stats or search.

- Add a write-up: copy any folder in `src/content/tech/`, rename it (the folder name is the URL) and edit the front matter (`title`, `description`, `date`, `tags`, optional `cover`).
- Group write-ups into a series with `series: gsoc-2022` and `part: 0, 1, 2…`. New series are declared in `src/lib/tech.ts`.
- `draft: true` hides a write-up from the published site (it still shows in `npm run dev`).
- Separate RSS feed at `/tech/rss.xml`.

## Make it yours

Edit `src/config.ts`: site name, tagline, your bio, social links, FAQ, optional newsletter form endpoint and optional comments (giscus). Replace `public/og-default.jpg` (1200x630) with your own share image and `public/favicon.svg` with your logo.

## Your places so far

`src/content/posts/` already has one folder per place I was told about (26 of them, India and Japan, 2022 to 2026). Each has the dates, state/prefecture, map pin and tags filled in, a generated placeholder cover, and `comingSoon: true`. The site (stats, map, timeline, destinations, search) is driven by this data.

To fill one in later: open `src/content/posts/<place>/index.md`, write the story under the front matter, drop your photos in the same folder, replace `cover.jpg`, optionally add `stays`, `places`, `tips`, `highlights` and `gallery`, and delete the `comingSoon: true` line.

How the stats are worked out:

- **Days on the road**: unique calendar days across all places (overlaps are counted once).
- **Kilometres travelled**: straight-line distance from each place to the next one in date order (a lower bound; it ignores winding roads and the trip home).
- **States & prefectures**: the distinct `region` values.

## Locked trip galleries

The "Trip gallery" sections are behind a passphrase. At build time every gallery photo is resized and encrypted (AES-256-GCM, key from PBKDF2) into `dist/gallery-data/`; the browser decrypts it after the visitor types the passphrase. The passphrase is exact and case-sensitive, and it is **not** stored in the repo:

- Locally: put `GALLERY_PASSPHRASE=...` in a `.env` file (gitignored, see `.env.example`).
- On GitHub: **Settings → Secrets and variables → Actions → New repository secret**, name `GALLERY_PASSPHRASE`.

The build fails if it is missing, so the photos can never be published unprotected. Gallery `src` paths in a post's front matter are plain strings (`./trip-gallery/photo-01.jpg`), not `image()`, so the originals are never copied into the site. Photos used elsewhere (covers, stays, inline story images) stay public.

## Deploy on GitHub Pages

1. Create a GitHub repo and push this project to the `main` branch.
2. Add the `GALLERY_PASSPHRASE` secret (see above).
3. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Push. `.github/workflows/deploy.yml` builds the site and publishes it.

The workflow detects the right URL automatically:

| Setup | URL |
| --- | --- |
| Repo named `<you>.github.io` | `https://<you>.github.io/` |
| Any other repo name | `https://<you>.github.io/<repo>/` |
| Custom domain: add a `public/CNAME` file containing your domain | `https://your-domain/` |

It also works unchanged on Netlify, Vercel or Cloudflare Pages: build command `npm run build`, output directory `dist`.

## Project layout

```
src/
  config.ts            site settings (name, bio, socials...)
  content.config.ts    post schema (front matter fields)
  content/posts/       one folder per story: index.md + photos
  pages/               home, journal, destinations, map, about, rss, search index
  components/          cards, map, lightbox, search palette, ...
  scripts/             client-side behaviour (filters, map, lightbox, palette)
  styles/global.css    design tokens and shared styles
templates/post.md      starter for new posts
```
