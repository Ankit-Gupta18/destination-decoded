/**
 * Build-time encryption for the passphrase-locked "Trip gallery" sections.
 *
 * The site is static and public, so hiding photos in the UI is not enough: every
 * gallery image is resized, then encrypted with AES-256-GCM and written to the build
 * as an opaque `.bin` file. The key is derived from the passphrase with PBKDF2 and
 * only the visitor's browser (src/scripts/gallery-lock.ts) can decrypt it.
 *
 * The passphrase itself is never stored in the repository. It comes from the
 * GALLERY_PASSPHRASE environment variable (a local `.env`, or a GitHub Actions secret).
 */
import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import sharp from 'sharp';

// Must match src/scripts/gallery-lock.ts. The salt is public by design.
export const GALLERY_SALT = 'destination-decoded/gallery/v1';
export const GALLERY_ITERATIONS = 600_000;

let cachedKey: Buffer | undefined;

function getKey(): Buffer {
  if (cachedKey) return cachedKey;
  const passphrase = process.env.GALLERY_PASSPHRASE ?? import.meta.env.GALLERY_PASSPHRASE;
  if (!passphrase) {
    throw new Error(
      'GALLERY_PASSPHRASE is not set. Add it to a local .env file, or as a GitHub Actions secret, ' +
        'so the trip galleries can be encrypted. Refusing to publish them unprotected.',
    );
  }
  cachedKey = pbkdf2Sync(passphrase, GALLERY_SALT, GALLERY_ITERATIONS, 32, 'sha256');
  return cachedKey;
}

/** Output layout: iv (12 bytes) || ciphertext || auth tag (16 bytes), which is what WebCrypto expects. */
export function encrypt(data: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, body, cipher.getAuthTag()]);
}

export async function encryptImage(path: string): Promise<Buffer> {
  const webp = await sharp(path)
    .rotate() // honour EXIF orientation
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 }) // metadata (GPS etc.) is dropped by default
    .toBuffer();
  return encrypt(webp);
}

export function encryptJson(value: unknown): Buffer {
  return encrypt(Buffer.from(JSON.stringify(value), 'utf8'));
}
