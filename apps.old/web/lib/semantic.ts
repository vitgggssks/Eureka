/* ============================================================
   SEMANTIC LAYER — TF-IDF weighted cosine similarity.
   Runs fully offline (no API keys): builds the term vector space
   over the current catalog and scores org-profile text against
   each grant's text. This is the honest local implementation of
   the semantic fit layer; production scale uses pgvector +
   embedding models via the same interface (apps/api/src/semantic).
   ============================================================ */

const STOP = new Set([
  "the", "and", "for", "with", "that", "this", "from", "will", "are", "was", "were", "been",
  "have", "has", "had", "their", "they", "which", "into", "such", "our", "your", "its",
  "grant", "grants", "funding", "program", "programme", "projects", "project", "support",
  "т Rodb", "ua", "of", "in", "on", "to", "a", "an", "is", "it", "as", "at", "by", "or", "be"
]);

export function tokenizeText(s: string): string[] {
  return s.toLowerCase().split(/[^a-zа-яіїєґ0-9]+/).filter((t) => t.length > 2 && !STOP.has(t));
}

export interface SemanticDoc { id: string; text: string; }

export class TfidfIndex {
  private docs: Array<{ id: string; tf: Map<string, number> }> = [];
  private df = new Map<string, number>();
  private docCount = 0;

  constructor(docs: SemanticDoc[]) {
    this.docCount = docs.length;
    for (const d of docs) {
      const tf = new Map<string, number>();
      const seen = new Set<string>();
      for (const t of tokenizeText(d.text)) {
        tf.set(t, (tf.get(t) || 0) + 1);
        seen.add(t);
      }
      for (const t of seen) this.df.set(t, (this.df.get(t) || 0) + 1);
      this.docs.push({ id: d.id, tf });
    }
  }

  private idf(term: string): number {
    const df = this.df.get(term) || 0;
    return Math.log((this.docCount + 1) / (df + 1)) + 1;
  }

  private vectorize(tf: Map<string, number>): Map<string, number> {
    const vec = new Map<string, number>();
    let norm = 0;
    for (const [t, f] of tf) {
      const w = (1 + Math.log(f)) * this.idf(t);
      vec.set(t, w);
      norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of vec) vec.set(t, w / norm);
    return vec;
  }

  private cos(a: Map<string, number>, b: Map<string, number>): number {
    let dot = 0;
    const [small, large] = a.size <= b.size ? [a, b] : [b, a];
    for (const [t, w] of small) {
      const w2 = large.get(t);
      if (w2) dot += w * w2;
    }
    return dot;
  }

  /** Similarity 0..1 of query text against every doc, sorted desc. */
  search(queryText: string): Array<{ id: string; score: number }> {
    const qtf = new Map<string, number>();
    for (const t of tokenizeText(queryText)) qtf.set(t, (qtf.get(t) || 0) + 1);
    const qv = this.vectorize(qtf);
    return this.docs
      .map((d) => ({ id: d.id, score: this.cos(qv, this.vectorize(d.tf)) }))
      .sort((a, b) => b.score - a.score);
  }
}
