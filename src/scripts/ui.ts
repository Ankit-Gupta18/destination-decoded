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

/* ---------- card spotlight & 3D tilt ---------- */
document.addEventListener(
  'pointermove',
  (e) => {
    const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.card, .stat, .rs__card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    
    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);

    if (!reduceMotion && card.classList.contains('card')) {
      card.classList.add('is-tilting');
      const xNorm = (x / r.width - 0.5) * 2;
      const yNorm = (y / r.height - 0.5) * 2;
      card.style.transform = `perspective(1000px) rotateX(${-yNorm * 5}deg) rotateY(${xNorm * 5}deg) translateY(-6px) scale(1.02)`;
    }
  },
  { passive: true },
);

document.addEventListener(
  'pointerout',
  (e) => {
    const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.card');
    if (card && !card.contains(e.relatedTarget as Node)) {
      card.classList.remove('is-tilting');
      card.style.transform = '';
    }
  },
  { passive: true }
);

/* ---------- passport stamp easter egg ---------- */
const stamps = ['DECODED', 'APPROVED', 'VISITED', 'ARRIVED', 'DEPARTED', 'EXPLORED'];
let stampCount = 0;

function createStamp(x: number, y: number) {
  stampCount++;
  if (stampCount > 12) return;

  const stamp = document.createElement('div');
  stamp.className = 'passport-stamp';
  stamp.textContent = stamps[Math.floor(Math.random() * stamps.length)];
  
  const hues = [0, 210, 150, 30, 280];
  const hue = hues[Math.floor(Math.random() * hues.length)];
  stamp.style.color = `hsl(${hue}, 80%, 45%)`;
  
  stamp.style.left = `${x}px`;
  stamp.style.top = `${y}px`;
  
  const rot = (Math.random() - 0.5) * 70;
  stamp.style.setProperty('--rot', `${rot}deg`);
  
  document.body.appendChild(stamp);
  
  void stamp.offsetWidth;
  stamp.classList.add('is-stamped');

  setTimeout(() => {
    stamp.classList.add('is-fading');
    setTimeout(() => {
      stamp.remove();
      stampCount--;
    }, 600);
  }, 4000);
}

document.addEventListener('click', (e) => {
  if (reduceMotion) return;
  const target = e.target as HTMLElement;
  if (target.closest('a, button, input, textarea, summary, .card, .leaflet-container')) return;
  
  const text = window.getSelection()?.toString();
  if (text) return;

  createStamp(e.pageX, e.pageY);
});

document.addEventListener('dd:force-stamp', ((e: CustomEvent<{x: number, y: number}>) => {
  if (!reduceMotion) createStamp(e.detail.x, e.detail.y);
}) as EventListener);

  // Text Decode Animation
  const decodeEls = document.querySelectorAll<HTMLElement>('[data-decode]');
  let decodeFinishedTime = 1200; // rough estimate
  decodeEls.forEach(el => {
    const originalText = el.innerText || 'decoded.';
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let iterations = 0;
    
    setTimeout(() => {
      const interval = setInterval(() => {
        el.innerText = originalText.split('')
          .map((letter, index) => {
            if(index < iterations) {
              return originalText[index];
            }
            return letters[Math.floor(Math.random() * 26)]
          })
          .join('');
        
        if(iterations >= originalText.length){ 
          clearInterval(interval);
          el.innerText = originalText;
        }
        
        iterations += 1 / 3;
      }, 30);
    }, 400);
  });

  // Typewriter Animation
  const typewriterEls = document.querySelectorAll<HTMLElement>('[data-typewriter]');
  typewriterEls.forEach(el => {
    const text = el.innerText;
    el.innerText = '';
    
    // We only want the typewriter effect to run once, wait until it's revealed
    const runTypewriter = () => {
      setTimeout(() => {
        el.innerHTML = '<span class="typewriter-text"></span><span class="typewriter-cursor">_</span>';
        const textSpan = el.querySelector('.typewriter-text')!;
        let i = 0;
        
        const type = () => {
          if (i < text.length) {
            textSpan.textContent += text.charAt(i);
            i++;
            setTimeout(type, 20 + Math.random() * 30);
          } else {
            const cursor = el.querySelector('.typewriter-cursor');
            if (cursor) cursor.classList.add('is-done');
          }
        };
        type();
      }, decodeFinishedTime);
    };

    if (el.classList.contains('is-in') || !el.classList.contains('reveal')) {
      runTypewriter();
    } else {
      const observer = new MutationObserver((mutations, obs) => {
        if (el.classList.contains('is-in')) {
          runTypewriter();
          obs.disconnect();
        }
      });
      observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    }
  });

/* ---------- dream departure board ---------- */
const poll = document.querySelector<HTMLElement>('[data-poll]');
if (poll) {
  const items = [...poll.querySelectorAll<HTMLElement>('[data-poll-item]')];
  const pass = poll.querySelector<HTMLElement>('[data-pass]');
  const passHint = poll.querySelector<HTMLElement>('[data-pass-hint]');
  const hint = poll.querySelector<HTMLElement>('[data-poll-hint]');
  const thanks = poll.querySelector<HTMLElement>('[data-poll-thanks]');
  const storageKey = 'dd_voted_dream_destination_v2';
  let hasVoted = localStorage.getItem(storageKey);
  let passArmed = false;

  const setHint = (message: string) => {
    if (hint) hint.textContent = message;
    if (passHint) passHint.textContent = message;
  };

  const setArmed = (armed: boolean) => {
    passArmed = armed && !hasVoted;
    pass?.classList.toggle('is-armed', passArmed);
    setHint(passArmed ? 'Choose a gate below' : 'Drop the pass on a gate, or tap a plane button to board.');
  };

  const updateUI = () => {
    const data = items.map((el) => ({
      el,
      votes: parseInt(el.dataset.votes || '0', 10),
      initialOrder: parseInt(el.dataset.initialOrder || '0', 10),
    }));
    const maxVotes = Math.max(...data.map((d) => d.votes), 1);

    data.sort((a, b) => b.votes - a.votes || a.initialOrder - b.initialOrder);

    data.forEach((d, i) => {
      d.el.style.setProperty('--order', String(i));
      d.el.querySelector<HTMLElement>('[data-poll-bg]')?.style.setProperty('--percent', `${(d.votes / maxVotes) * 100}%`);
      const count = d.el.querySelector<HTMLElement>('[data-poll-count]');
      if (count) count.textContent = d.votes.toLocaleString('en-IN');
      const rank = d.el.querySelector<HTMLElement>('[data-poll-rank]');
      if (rank) rank.textContent = String(i + 1).padStart(2, '0');
      const winner = d.el.querySelector<HTMLElement>('[data-winner]');
      if (winner) winner.hidden = !(d.votes > 0 && i === 0);
    });

    poll.classList.toggle('has-voted', Boolean(hasVoted));
    if (thanks) thanks.hidden = !hasVoted;
    if (pass && hasVoted) {
      pass.setAttribute('draggable', 'false');
      pass.setAttribute('aria-label', 'Boarding pass already used');
      setHint('Boarding locked. Thanks for choosing the next route.');
    }
  };

  const clearReadyStates = () => {
    items.forEach((item) => item.classList.remove('is-ready'));
  };

  const voteFor = (item: HTMLElement, x: number, y: number) => {
    if (hasVoted) return;

    hasVoted = item.dataset.pollItem || 'true';
    localStorage.setItem(storageKey, hasVoted);

    const votes = parseInt(item.dataset.votes || '0', 10);
    item.dataset.votes = String(votes + 1);

    clearReadyStates();
    setArmed(false);
    item.classList.add('is-boarding');
    window.setTimeout(() => item.classList.remove('is-boarding'), 520);
    document.dispatchEvent(new CustomEvent('dd:force-stamp', { detail: { x, y } }));
    updateUI();
  };

  updateUI();

  pass?.addEventListener('click', () => {
    if (!hasVoted) setArmed(!passArmed);
  });
  pass?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!hasVoted) setArmed(!passArmed);
    }
  });
  pass?.addEventListener('dragstart', (e) => {
    if (hasVoted) {
      e.preventDefault();
      return;
    }
    e.dataTransfer?.setData('text/plain', 'boarding-pass');
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
    pass.classList.add('is-dragging');
    setHint('Drop on a destination gate');
  });
  pass?.addEventListener('dragend', () => {
    pass.classList.remove('is-dragging');
    clearReadyStates();
    if (!hasVoted) setHint('Drop the pass on a gate, or tap a plane button to board.');
  });

  items.forEach((item) => {
    item.addEventListener('dragover', (e) => {
      if (hasVoted) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      item.classList.add('is-ready');
    });
    item.addEventListener('dragleave', () => item.classList.remove('is-ready'));
    item.addEventListener('drop', (e) => {
      if (hasVoted) return;
      e.preventDefault();
      voteFor(item, e.pageX, e.pageY);
    });
    item.addEventListener('click', (e) => {
      if (!passArmed || hasVoted) return;
      voteFor(item, e.pageX, e.pageY);
    });

    const btn = item.querySelector<HTMLButtonElement>('[data-vote-btn]');
    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      voteFor(item, e.pageX, e.pageY);
    });
  });
}

/* ---------- magnetic buttons ---------- */
const magneticEls = document.querySelectorAll<HTMLElement>('.btn, .icon-btn');
if (!reduceMotion) {
  magneticEls.forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      // Gentle pull towards the cursor
      btn.style.transform = `translate(${x * 0.25}px, ${y * 0.25}px)`;
    });
    btn.addEventListener('pointerout', () => {
      btn.style.transform = '';
    });
  });
}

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
