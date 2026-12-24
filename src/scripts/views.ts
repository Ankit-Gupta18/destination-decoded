/* Public view counters, read from GoatCounter. Needs "Allow adding visitor counts on your website"
   switched on in GoatCounter (Settings > Site). Elements stay hidden if the counter is unavailable. */

export {};

const code = document.querySelector<HTMLElement>('[data-goatcounter-code]')?.dataset.goatcounterCode;

async function load(path: string): Promise<{ count: string; unique: string } | null> {
  try {
    const res = await fetch(`https://${code}.goatcounter.com/counter/${encodeURIComponent(path)}.json`);
    if (!res.ok) return null;
    const j = (await res.json()) as { count?: string; count_unique?: string };
    return j.count ? { count: j.count, unique: j.count_unique ?? '' } : null;
  } catch {
    return null;
  }
}

if (code) {
  const page = document.querySelector<HTMLElement>('[data-views-page]');
  const total = document.querySelector<HTMLElement>('[data-views-total]');

  if (page) {
    load(location.pathname).then((v) => {
      if (!v) return;
      page.querySelector('b')!.textContent = v.count;
      const unique = page.querySelector<HTMLElement>('[data-unique]');
      if (unique) unique.textContent = v.unique || v.count;
      page.hidden = false;
    });
  }
  if (total) {
    load('TOTAL').then((v) => {
      if (!v) return;
      total.querySelector('b')!.textContent = v.count;
      total.hidden = false;
    });
  }
}
