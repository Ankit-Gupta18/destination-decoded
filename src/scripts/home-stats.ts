/* Homepage "Reader stats": site totals and the most-read trips, live from GoatCounter. */

import { loadCounts } from './goatcounter';

const code = document.querySelector<HTMLElement>('[data-goatcounter-code]')?.dataset.goatcounterCode;
const root = document.querySelector<HTMLElement>('[data-home-stats]');

if (code && root) {
  const views = root.querySelector<HTMLElement>('[data-stat-views]')!;
  const visitors = root.querySelector<HTMLElement>('[data-stat-visitors]')!;
  const list = root.querySelector<HTMLElement>('[data-top-list]')!;
  const items = [...list.querySelectorAll<HTMLElement>('[data-top-item]')];

  const fmt = (n: number) => n.toLocaleString('en-IN');

  loadCounts(code, 'TOTAL').then((t) => {
    if (!t) return;
    views.textContent = fmt(t.views);
    visitors.textContent = fmt(Number(t.unique.replace(/\D/g, '')) || 0);
    root.hidden = false;
  });

  Promise.all(items.map(async (el) => ({ el, c: await loadCounts(code, el.dataset.path!) }))).then((rows) => {
    const ranked = rows
      .filter((r) => r.c && r.c.views > 0)
      .sort((a, b) => b.c!.views - a.c!.views)
      .slice(0, 5);
    if (!ranked.length) return;
    const max = ranked[0].c!.views;
    list.replaceChildren(
      ...ranked.map(({ el, c }) => {
        el.querySelector('[data-top-views]')!.textContent = `${fmt(c!.views)} ${c!.views === 1 ? 'view' : 'views'}`;
        el.style.setProperty('--w', `${Math.max(6, Math.round((c!.views / max) * 100))}%`);
        el.hidden = false;
        return el;
      }),
    );
    root.querySelector<HTMLElement>('[data-top]')!.hidden = false;
  });
}
