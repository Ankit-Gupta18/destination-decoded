/* Command-palette style search (⌘K, Ctrl+K or "/"). Index is fetched lazily from /search.json. */

export {}; // makes this file a module so its top-level names stay private

interface Entry {
  type: 'story' | 'tech';
  title: string;
  subtitle: string;
  url: string;
  meta: string;
  tags: string[];
  places: string[];
  date: string;
  img: string;
}
interface PageLink {
  title: string;
  subtitle: string;
  href: string;
  icon?: string;
}

const root = document.querySelector<HTMLElement>('[data-palette]');

if (root) {
  const input = root.querySelector<HTMLInputElement>('[data-palette-input]')!;
  const list = root.querySelector<HTMLElement>('[data-palette-list]')!;
  const indexUrl = root.dataset.index!;
  const pages: PageLink[] = JSON.parse(root.dataset.pages || '[]');

  let entries: Entry[] | null = null;
  let loading: Promise<void> | null = null;
  let results: { title: string; subtitle: string; href: string; img?: string }[] = [];
  let active = 0;
  let lastFocus: HTMLElement | null = null;

  const loadIndex = () =>
    (loading ??= fetch(indexUrl)
      .then((r) => r.json())
      .then((data: Entry[]) => {
        entries = data;
      })
      .catch(() => {
        entries = [];
      }));

  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const arrow =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

  function score(e: Entry, tokens: string[]): number {
    const fields: [string, number][] = [
      [e.title.toLowerCase(), 6],
      [e.meta.toLowerCase(), 5],
      [e.places.join(' ').toLowerCase(), 3],
      [e.tags.join(' ').toLowerCase(), 3],
      [e.subtitle.toLowerCase(), 1],
    ];
    let total = 0;
    for (const t of tokens) {
      let best = 0;
      for (const [text, w] of fields) if (text.includes(t)) best = Math.max(best, w);
      if (!best) return 0; // every word must match somewhere
      total += best;
    }
    return total;
  }

  function compute() {
    const q = input.value.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    const stories = entries ?? [];
    let storyHits: Entry[];
    let pageHits: PageLink[];
    if (!tokens.length) {
      storyHits = stories.slice(0, 5);
      pageHits = pages;
    } else {
      storyHits = stories
        .map((e) => ({ e, s: score(e, tokens) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 8)
        .map((x) => x.e);
      pageHits = pages.filter((p) => tokens.every((t) => (p.title + ' ' + p.subtitle).toLowerCase().includes(t)));
    }
    results = [
      ...storyHits.map((e) => ({
        title: e.title,
        subtitle: `${e.type === 'tech' ? 'Tech' : 'Travel'} · ${e.meta} · ${e.date}`,
        href: e.url,
        img: e.img,
      })),
      ...pageHits.map((p) => ({ title: p.title, subtitle: p.subtitle, href: p.href })),
    ];
    active = 0;
    render(storyHits.length, tokens.length > 0);
  }

  function render(storyCount: number, searching: boolean) {
    if (!results.length) {
      input.removeAttribute('aria-activedescendant');
      list.innerHTML = `<div class="palette__empty">No matches for “${esc(input.value)}”. Try a place, topic or tag.</div>`;
      return;
    }
    const row = (r: (typeof results)[number], i: number) =>
      `<a class="palette__item" role="option" id="pal-${i}" data-i="${i}" href="${esc(r.href)}" aria-selected="${i === active}">
        ${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" />` : `<span class="palette__ico">${arrow}</span>`}
        <span><strong>${esc(r.title)}</strong><small>${esc(r.subtitle)}</small></span>
      </a>`;
    let html = '';
    if (storyCount) html += `<div class="palette__group">${searching ? 'Entries' : 'Latest entries'}</div>`;
    results.forEach((r, i) => {
      if (i === storyCount && results.length > storyCount) html += `<div class="palette__group">Pages</div>`;
      html += row(r, i);
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', `pal-${active}`);
  }

  function setActive(i: number) {
    if (!results.length) return;
    active = (i + results.length) % results.length;
    list.querySelectorAll<HTMLElement>('.palette__item').forEach((el, n) => el.setAttribute('aria-selected', String(n === active)));
    input.setAttribute('aria-activedescendant', `pal-${active}`);
    list.querySelector<HTMLElement>(`#pal-${active}`)?.scrollIntoView({ block: 'nearest' });
  }

  async function open() {
    lastFocus = document.activeElement as HTMLElement | null;
    root!.classList.add('is-open');
    root!.setAttribute('aria-hidden', 'false');
    input.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    input.value = '';
    compute();
    input.focus();
    // safety net: if the browser ignored the first focus, retry once the dialog has painted
    requestAnimationFrame(() => {
      if (isOpen() && document.activeElement !== input) input.focus();
    });
    await loadIndex();
    compute();
  }
  function close() {
    root!.classList.remove('is-open');
    root!.setAttribute('aria-hidden', 'true');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    document.body.style.overflow = '';
    lastFocus?.focus({ preventScroll: true });
  }
  const isOpen = () => root!.classList.contains('is-open');

  document.querySelectorAll('[data-open-search]').forEach((b) => b.addEventListener('click', open));
  input.addEventListener('input', compute);
  root.addEventListener('mousedown', (e) => {
    if (e.target === root) close();
  });
  list.addEventListener('mousemove', (e) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('.palette__item');
    if (item && Number(item.dataset.i) !== active) setActive(Number(item.dataset.i));
  });
  list.addEventListener('click', () => close());

  window.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      isOpen() ? close() : open();
      return;
    }
    if (e.key === '/' && !typing && !isOpen()) {
      e.preventDefault();
      open();
      return;
    }
    if (!isOpen()) return;
    if (e.key === 'Tab') {
      const focusable = [input, ...list.querySelectorAll<HTMLElement>('.palette__item')].filter((el) => !el.hasAttribute('hidden'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    } else if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') (e.preventDefault(), setActive(active + 1));
    else if (e.key === 'ArrowUp') (e.preventDefault(), setActive(active - 1));
    else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      window.location.href = results[active].href;
    }
  });
}
