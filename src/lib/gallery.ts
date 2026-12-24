import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import type { Post } from './posts';

/** Absolute file path of a gallery photo (paths in the front matter are relative to the post folder). */
export function galleryPath(post: Post, src: string): string {
  return resolve(process.cwd(), dirname(post.filePath ?? ''), src);
}

/** Layout hint for each gallery photo, after EXIF rotation. Reads the file header only. */
export async function galleryOrientations(post: Post): Promise<('landscape' | 'portrait')[]> {
  return Promise.all(
    post.data.gallery.map(async (g) => {
      const m = await sharp(galleryPath(post, g.src)).metadata();
      const rotated = (m.orientation ?? 1) >= 5;
      const w = rotated ? m.height ?? 0 : m.width ?? 0;
      const h = rotated ? m.width ?? 0 : m.height ?? 0;
      return w >= h ? 'landscape' : 'portrait';
    }),
  );
}
