/* Public view counters in the footer and under each post, read from GoatCounter.
   Elements stay hidden if the counter is unavailable. */

import { loadCounts } from './goatcounter';

const code = document.querySelector<HTMLElement>('[data-goatcounter-code]')?.dataset.goatcounterCode;

if (code) {
  const page = document.querySelector<HTMLElement>('[data-views-page]');
  const total = document.querySelector<HTMLElement>('[data-views-total]');

  if (page) {
    loadCounts(code, location.pathname).then((v) => {
      if (!v) return;
      page.querySelector('b')!.textContent = v.count;
      page.querySelector<HTMLElement>('[data-unique]')!.textContent = v.unique;
      page.hidden = false;
    });
  }
  if (total) {
    loadCounts(code, 'TOTAL').then((v) => {
      if (!v) return;
      total.querySelector('b')!.textContent = v.count;
      total.hidden = false;
    });
  }
}
