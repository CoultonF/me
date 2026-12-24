/** Adds like SQLite's `sum()`, error compensation included: a plain loop can round the second decimal differently. */
export function sum(values: (number | null)[]): number {
  let total = 0;
  let lost = 0;
  for (const value of values) {
    if (value === null) continue;
    const next = total + value;
    lost += Math.abs(total) > Math.abs(value) ? total - next + value : value - next + total;
    total = next;
  }
  return total + lost;
}
