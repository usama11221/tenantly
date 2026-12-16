/**
 * Lightweight retrieval (BM25-style keyword scoring). No embeddings or vector DB needed,
 * which keeps the demo free to host. Swap in pgvector embeddings for production scale.
 */
const STOP = new Set('the a an and or of to in on for is are was were be been with what how who when where why which do does can could should would our your you we i it this that these those about from by as at my me any there their them have has'.split(' '));

export const tokenize = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);

function stem(w: string) {
  return w.replace(/(ing|edly|ed|ies|es|s)$/, (m) => (m === 'ies' ? 'y' : '')).slice(0, 12) || w;
}

export interface Doc { id: string; title: string; body: string; }
export interface Hit<T extends Doc> { doc: T; score: number; }

export function rank<T extends Doc>(query: string, docs: T[], k = 3): Hit<T>[] {
  const q = [...new Set(tokenize(query))];
  if (!q.length || !docs.length) return [];
  const toks = docs.map((d) => ({ title: tokenize(d.title), body: tokenize(d.body) }));
  const avg = toks.reduce((s, t) => s + t.body.length, 0) / docs.length || 1;
  const df = (term: string) => toks.filter((t) => t.title.includes(term) || t.body.includes(term)).length;
  const idf = Object.fromEntries(q.map((t) => [t, Math.log(1 + (docs.length - df(t) + 0.5) / (df(t) + 0.5))]));
  return docs
    .map((doc, i) => {
      const { title, body } = toks[i];
      let score = 0;
      let matched = 0;
      for (const term of q) {
        const tf = body.filter((w) => w === term).length + 2 * title.filter((w) => w === term).length;
        if (tf) {
          matched++;
          score += idf[term] * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (body.length / avg))));
        }
      }
      // Require real topical overlap: one generic word (e.g. "policy") is not enough.
      const coverage = matched / q.length;
      return { doc, score: coverage >= (q.length >= 3 ? 0.4 : 0.5) ? score * (0.5 + coverage) : 0 };
    })
    .filter((h) => h.score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Picks the sentences of a document that best match the question. */
export function bestSentences(query: string, body: string, n = 2): string[] {
  const q = new Set(tokenize(query));
  return body
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20)
    .map((s, i) => ({ s, i, score: tokenize(s).filter((w) => q.has(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, n)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);
}
