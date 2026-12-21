/* Site-wide UI behaviour: theme, header, reveal-on-scroll, counters, toasts. */

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- toast ---------- */
const toastEl = document.querySelector<HTMLElement>('[data-toast]');
let toastTimer = 0;
export function toast(message: string) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('is-show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-show'), 2200);
}
window.addEventListener('dd:toast', ((e: CustomEvent<string>) => toast(e.detail)) as EventListener);

/* ---------- theme ---------- */
document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* storage can be blocked, theme just won't persist */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', next === 'light' ? '#e9e2d3' : '#050505');
    window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
  });
});

/* ---------- header: blur on scroll, hide on scroll-down ---------- */
const header = document.querySelector<HTMLElement>('[data-header]');
const toTop = document.querySelector<HTMLElement>('[data-to-top]');
let lastY = window.scrollY;
let ticking = false;

function onScroll() {
  const y = window.scrollY;
  header?.classList.toggle('is-scrolled', y > 24);
  if (header && !document.body.classList.contains('menu-open')) {
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > 700) header.classList.add('is-hidden');
    else if (goingUp || y < 700) header.classList.remove('is-hidden');
  }
  toTop?.classList.toggle('is-visible', y > 900);
  lastY = y;
  ticking = false;
}
window.addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);
onScroll();
toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

/* ---------- mobile menu ---------- */
const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
function setMenu(open: boolean) {
  document.body.classList.toggle('menu-open', open);
  menuBtn?.setAttribute('aria-expanded', String(open));
  menuBtn?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
document.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
window.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

/* ---------- reveal on scroll ---------- */
const revealEls = document.querySelectorAll<HTMLElement>('.reveal');
if ('IntersectionObserver' in window && !reduceMotion) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-in'));
}

/* ---------- card spotlight ---------- */
document.addEventListener(
  'pointermove',
  (e) => {
    const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  },
  { passive: true },
);

/* ---------- count-up numbers ---------- */
const counters = document.querySelectorAll<HTMLElement>('[data-count]');
function runCounter(el: HTMLElement) {
  const target = Number(el.dataset.count || 0);
  if (reduceMotion || target === 0) {
    el.textContent = target.toLocaleString('en-IN');
    return;
  }
  const dur = 1600;
  const t0 = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 4);
    el.textContent = Math.round(target * eased).toLocaleString('en-IN');
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
if (counters.length) {
  const cio = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          runCounter(entry.target as HTMLElement);
          cio.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.6 },
  );
  counters.forEach((el) => cio.observe(el));
}

/* ---------- parallax ---------- */
const parallaxEls = document.querySelectorAll<HTMLElement>('[data-parallax]');
if (parallaxEls.length && !reduceMotion) {
  let pTick = false;
  const run = () => {
    const vh = window.innerHeight;
    parallaxEls.forEach((el) => {
      const rect = el.parentElement!.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > vh + 100) return;
      const speed = Number(el.dataset.parallax || 0.15);
      el.style.transform = `translate3d(0, ${(-rect.top * speed).toFixed(1)}px, 0) scale(1.12)`;
    });
    pTick = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!pTick) {
        pTick = true;
        requestAnimationFrame(run);
      }
    },
    { passive: true },
  );
  run();
}

/* ---------- copy / share ---------- */
document.addEventListener('click', async (e) => {
  const copyBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-copy]');
  if (copyBtn) {
    const text = copyBtn.dataset.copy || window.location.href;
    try {
      await navigator.clipboard.writeText(text);
      toast('Link copied');
    } catch {
      toast('Copy failed, select the link manually');
    }
    return;
  }
  const shareBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-share]');
  if (shareBtn) {
    const data = { title: document.title, url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* user cancelled */
      }
    } else {
      await navigator.clipboard?.writeText(data.url);
      toast('Link copied');
    }
  }
});
