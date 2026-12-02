/* Deduplication stage: exact URL match + title token Jaccard similarity. */

export function tokenize(s: string): string[] {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
}

export function jaccard(a: string[], b: string[]): number {
  const A = new Set(a), B = new Set(b);
  if (A.size === 0 && B.size === 0) return 1;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

export interface DedupeItem { key: string; title: string; }

/** Returns indexes of items that duplicate an earlier item. */
export function findDuplicates<T extends DedupeItem>(items: T[], threshold = 0.8): number[] {
  const seen: Array<{ key: string; tokens: string[]; index: number }> = [];
  const dupes: number[] = [];
  items.forEach((it, i) => {
    if (seen.some((s) => s.key === it.key)) { dupes.push(i); return; }
    const tokens = tokenize(it.title);
    if (seen.some((s) => jaccard(s.tokens, tokens) >= threshold)) { dupes.push(i); return; }
    seen.push({ key: it.key, tokens, index: i });
  });
  return dupes;
}
