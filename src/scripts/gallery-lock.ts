/* Passphrase-locked trip galleries.
   The photos are published encrypted (AES-256-GCM, see src/lib/gallery-crypto.ts).
   Here the typed passphrase is turned into a key (PBKDF2), the encrypted metadata is
   opened as the passphrase check, and the photos are decrypted into blob: URLs.
   Matching is exact and case-sensitive. Nothing is sent anywhere. */

export {};

// Must match src/lib/gallery-crypto.ts
const SALT = 'destination-decoded/gallery/v1';
const ITERATIONS = 600_000;
const STORE_KEY = 'dd-gallery-key';
const CONCURRENCY = 4;

interface Meta {
  alt: string;
  caption: string;
  orientation: string;
}

const enc = new TextEncoder();

const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function deriveKey(passphrase: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(SALT), iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    256,
  );
  sessionStorage.setItem(STORE_KEY, toB64(bits)); // lets other posts open without retyping, until the tab closes
  return importAes(bits);
}

const importAes = (raw: BufferSource) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);

async function fetchDecrypt(url: string, key: CryptoKey): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = new Uint8Array(await res.arrayBuffer());
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
}

async function reveal(section: HTMLElement, key: CryptoKey): Promise<void> {
  const base = section.dataset.galleryBase!;
  // A wrong passphrase makes this throw: GCM refuses to decrypt with the wrong key.
  const meta: Meta[] = JSON.parse(new TextDecoder().decode(await fetchDecrypt(`${base}meta.bin`, key)));

  const wrap = section.querySelector<HTMLElement>('[data-gallery-wrap]')!;
  const items = [...section.querySelectorAll<HTMLElement>('[data-gallery-item]')];

  wrap.classList.remove('is-locked');
  wrap.querySelector<HTMLElement>('[data-gallery-track]')?.removeAttribute('aria-hidden');
  section.querySelector<HTMLElement>('[data-gallery-badge]')?.setAttribute('hidden', '');

  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      const item = items[i];
      const info = meta[i];
      if (!item || !info) continue;
      try {
        const bytes = await fetchDecrypt(`${base}${i}.bin`, key);
        const src = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
        const img = item.querySelector<HTMLImageElement>('img')!;
        const btn = item.querySelector<HTMLButtonElement>('button')!;
        img.alt = info.alt;
        img.onload = () => img.classList.add('is-ready');
        img.src = src;
        btn.disabled = false;
        btn.removeAttribute('tabindex');
        btn.setAttribute('aria-label', `Open photo: ${info.alt}`);
        btn.dataset.lbSrc = src;
        btn.dataset.lbGroup = 'post';
        btn.dataset.lbCaption = info.caption;
        btn.dataset.lbAlt = info.alt;
      } catch {
        /* skip a photo that fails to load; the rest still show */
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
}

const sections = document.querySelectorAll<HTMLElement>('[data-gallery]');

sections.forEach((section) => {
  const form = section.querySelector<HTMLFormElement>('[data-gallery-form]');
  const input = section.querySelector<HTMLInputElement>('[data-gallery-input]');
  const submit = section.querySelector<HTMLButtonElement>('[data-gallery-submit]');
  const error = section.querySelector<HTMLElement>('[data-gallery-error]');
  if (!form || !input || !submit || !error) return;

  const fail = (message: string) => {
    error.textContent = message;
    error.hidden = false;
    form.classList.remove('is-wrong');
    void form.offsetWidth; // restart the shake animation
    form.classList.add('is-wrong');
    input.select();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!input.value) return fail('Type the passphrase first.');
    if (!window.crypto?.subtle) return fail('This browser cannot unlock the gallery (it needs a secure https page).');
    submit.disabled = true;
    submit.textContent = 'Unlocking…';
    error.hidden = true;
    try {
      const key = await deriveKey(input.value);
      await reveal(section, key);
      input.value = '';
    } catch (err) {
      sessionStorage.removeItem(STORE_KEY);
      fail(err instanceof DOMException ? 'That is not the passphrase. Try again.' : 'Could not load the gallery. Please try again.');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Unlock';
    }
  });

  // already unlocked on another post in this tab
  const saved = sessionStorage.getItem(STORE_KEY);
  if (saved && window.crypto?.subtle) {
    importAes(fromB64(saved))
      .then((key) => reveal(section, key))
      .catch(() => sessionStorage.removeItem(STORE_KEY));
  }
});
