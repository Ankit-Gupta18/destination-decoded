/* Photo lightbox: keyboard, swipe, zoom and neighbour preloading.
   Any element with `data-lb-src` (plus optional data-lb-caption / data-lb-alt / data-lb-group) opens it.
   Images inside `.prose` are upgraded automatically (caption comes from the markdown image title). */

export {}; // makes this file a module so its top-level names stay private

interface Item {
  src: string;
  caption: string;
  alt: string;
}

const root = document.querySelector<HTMLElement>('[data-lightbox-root]');

/* ---- upgrade markdown images into captioned, zoomable figures ---- */
document.querySelectorAll<HTMLImageElement>('.prose img').forEach((img) => {
  if (img.closest('figure')) return;
  const title = img.getAttribute('title') || '';
  const figure = document.createElement('figure');
  const host = img.parentElement;
  img.removeAttribute('title');
  img.dataset.lbSrc = img.currentSrc || img.src;
  img.dataset.lbCaption = title || img.alt;
  img.dataset.lbAlt = img.alt;
  img.dataset.lbGroup = 'post';
  img.tabIndex = 0;
  img.setAttribute('role', 'button');
  img.setAttribute('aria-label', `View photo: ${img.alt}`);
  if (host && host.tagName === 'P' && host.childNodes.length === 1) {
    host.replaceWith(figure);
  } else {
    img.replaceWith(figure);
  }
  figure.append(img);
  if (title) {
    const cap = document.createElement('figcaption');
    cap.textContent = title;
    figure.append(cap);
  }
});

if (root) {
  const img = root.querySelector<HTMLImageElement>('[data-lb-img]')!;
  const caption = root.querySelector<HTMLElement>('[data-lb-caption]')!;
  const counter = root.querySelector<HTMLElement>('[data-lb-counter]')!;
  const stage = root.querySelector<HTMLElement>('[data-lb-stage]')!;
  const prevBtn = root.querySelector<HTMLElement>('[data-lb-prev]')!;
  const nextBtn = root.querySelector<HTMLElement>('[data-lb-next]')!;
  const closeBtn = root.querySelector<HTMLElement>('[data-lb-close]')!;
  const zoomBtn = root.querySelector<HTMLElement>('[data-lb-zoom]')!;

  let items: Item[] = [];
  let index = 0;
  let lastFocus: HTMLElement | null = null;

  const toItem = (el: HTMLElement): Item => ({
    src: el.dataset.lbSrc || '',
    caption: el.dataset.lbCaption || '',
    alt: el.dataset.lbAlt || el.dataset.lbCaption || '',
  });

  function show(i: number) {
    index = (i + items.length) % items.length;
    const it = items[index];
    img.classList.remove('is-ready', 'is-zoomed');
    img.style.transformOrigin = '';
    const loader = new Image();
    loader.onload = () => {
      img.src = it.src;
      img.alt = it.alt;
      requestAnimationFrame(() => img.classList.add('is-ready'));
    };
    loader.src = it.src;
    caption.textContent = it.caption;
    counter.textContent = `${index + 1} / ${items.length}`;
    const single = items.length < 2;
    prevBtn.hidden = single;
    nextBtn.hidden = single;
    // warm the cache for neighbours
    [index + 1, index - 1].forEach((n) => {
      if (items.length > 1) new Image().src = items[(n + items.length) % items.length].src;
    });
  }

  function open(group: string, start: HTMLElement) {
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-lb-src]')].filter(
      (n) => (n.dataset.lbGroup || 'page') === group,
    );
    items = nodes.map(toItem);
    lastFocus = document.activeElement as HTMLElement | null;
    root!.classList.add('is-open');
    root!.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    show(Math.max(0, nodes.indexOf(start)));
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    root!.classList.remove('is-open');
    root!.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    img.classList.remove('is-ready', 'is-zoomed');
    lastFocus?.focus({ preventScroll: true });
  }

  const isOpen = () => root.classList.contains('is-open');

  document.addEventListener('click', (e) => {
    const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-lb-src]');
    if (!trigger) return;
    e.preventDefault();
    open(trigger.dataset.lbGroup || 'page', trigger);
  });
  document.addEventListener('keydown', (e) => {
    if (isOpen()) return;
    const t = e.target as HTMLElement;
    if ((e.key === 'Enter' || e.key === ' ') && t.matches?.('[data-lb-src][role="button"]')) {
      e.preventDefault();
      open(t.dataset.lbGroup || 'page', t);
    }
  });

  prevBtn.addEventListener('click', () => show(index - 1));
  nextBtn.addEventListener('click', () => show(index + 1));
  closeBtn.addEventListener('click', close);
  stage.addEventListener('click', (e) => {
    if (e.target === stage) close();
  });

  const toggleZoom = () => img.classList.toggle('is-zoomed');
  img.addEventListener('click', toggleZoom);
  zoomBtn.addEventListener('click', toggleZoom);
  img.addEventListener('pointermove', (e) => {
    if (!img.classList.contains('is-zoomed')) return;
    const r = img.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    img.style.transformOrigin = `${x}% ${y}%`;
  });

  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'Tab') {
      e.preventDefault(); // keep focus inside the viewer
      closeBtn.focus();
    }
  });

  let startX = 0;
  stage.addEventListener('touchstart', (e) => (startX = e.changedTouches[0].clientX), { passive: true });
  stage.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 55) show(index + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
}
