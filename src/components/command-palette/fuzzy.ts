/**
 * Small fuzzy matcher: every query character must appear in order.
 * Rewards matches at word starts, consecutive runs and prefixes; returns the matched indexes for highlighting.
 */
export type Match = { score: number; idx: number[] };

const BOUNDARY = /[\s\-_/.›:]/;

export function fuzzy(query: string, text: string): Match | null {
  const q = query.trim().toLowerCase();
  if (!q) return { score: 0, idx: [] };
  const t = text.toLowerCase();

  // Exact substring gets a strong, contiguous match.
  const sub = t.indexOf(q);
  if (sub >= 0) {
    const atWord = sub === 0 || BOUNDARY.test(t[sub - 1]);
    return { score: 100 + (sub === 0 ? 30 : 0) + (atWord ? 15 : 0) - sub * 0.5, idx: Array.from({ length: q.length }, (_, i) => sub + i) };
  }

  let score = 0;
  let ti = 0;
  let prev = -2;
  const idx: number[] = [];
  for (const ch of q) {
    if (ch === " ") continue;
    let found = -1;
    // Prefer the next occurrence that starts a word.
    for (let j = ti; j < t.length; j++) {
      if (t[j] === ch && (j === 0 || BOUNDARY.test(t[j - 1]))) {
        found = j;
        break;
      }
    }
    if (found < 0) found = t.indexOf(ch, ti);
    if (found < 0) return null;
    score += 1;
    if (found === 0 || BOUNDARY.test(t[found - 1])) score += 6;
    if (found === prev + 1) score += 4;
    score -= (found - ti) * 0.08;
    idx.push(found);
    prev = found;
    ti = found + 1;
  }
  return { score, idx };
}
