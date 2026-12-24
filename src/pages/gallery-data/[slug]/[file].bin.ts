import type { APIRoute, GetStaticPaths } from 'astro';
import { encryptImage, encryptJson } from '../../../lib/gallery-crypto';
import { galleryOrientations, galleryPath } from '../../../lib/gallery';
import { getPosts } from '../../../lib/posts';

/**
 * Encrypted gallery payloads, one per post:
 *   /gallery-data/<slug>/meta.bin  -> encrypted JSON [{ alt, caption, orientation }]
 *   /gallery-data/<slug>/<n>.bin   -> the n-th photo, resized and encrypted
 * Nothing here is readable without the passphrase.
 */
export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return posts
    .filter((post) => post.data.gallery.length > 0)
    .flatMap((post) => {
      const gallery = post.data.gallery;
      return [
        { params: { slug: post.id, file: 'meta' }, props: { post, index: -1 } },
        ...gallery.map((_, index) => ({ params: { slug: post.id, file: String(index) }, props: { post, index } })),
      ];
    });
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { post, index } = props as { post: Awaited<ReturnType<typeof getPosts>>[number]; index: number };
  const gallery = post.data.gallery;

  const body =
    index < 0
      ? encryptJson(
          (await galleryOrientations(post)).map((orientation, i) => ({
            alt: gallery[i].alt,
            caption: gallery[i].caption ?? gallery[i].alt,
            orientation,
          })),
        )
      : await encryptImage(galleryPath(post, gallery[index].src));

  return new Response(new Uint8Array(body), { headers: { 'Content-Type': 'application/octet-stream' } });
};
