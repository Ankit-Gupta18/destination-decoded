/* Tiny reader for GoatCounter's public counter endpoint.
   Needs "Allow adding visitor counts on your website" switched on in GoatCounter (Settings > Site). */

export interface Counts {
  count: string;
  unique: string;
  views: number;
}

export async function loadCounts(code: string, path: string): Promise<Counts | null> {
  // GoatCounter stores paths without a trailing slash (except the bare root "/")
  const clean = path.length > 1 ? path.replace(/\/+$/, '') || '/' : path;
  try {
    const res = await fetch(`https://${code}.goatcounter.com/counter/${encodeURIComponent(clean)}.json`);
    if (!res.ok) return null;
    const j = (await res.json()) as { count?: string; count_unique?: string };
    if (!j.count) return null;
    return { count: j.count, unique: j.count_unique ?? j.count, views: Number(j.count.replace(/\D/g, '')) || 0 };
  } catch {
    return null;
  }
}
