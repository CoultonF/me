/** Asks the site's own public API. An answer the server marks as failed throws, because its body is an empty stand-in. */
export async function fetchJson<Data>(path: string): Promise<Data> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return (await response.json()) as Data;
}

export function toMoment(timestamp: string): number {
  return Math.round(Date.parse(timestamp) / 1000);
}
