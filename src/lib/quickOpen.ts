/** Quick Open searches note text too; a note whose title matches comes before one that only mentions the words. */
export function rankByTitle<T extends { title: string }>(items: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const score = (t: string) => {
    const title = t.toLowerCase();
    return title === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : 3;
  };
  return items.map((n, i) => ({ n, i, s: score(n.title) })).sort((a, b) => a.s - b.s || a.i - b.i).map((x) => x.n);
}
