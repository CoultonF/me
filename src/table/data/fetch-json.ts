import { now, setNow } from '../time';

/**
 * Asks the site's own public API. An answer the server marks as failed throws, because its body is an empty stand-in.
 * So does one that never comes.
 */
export async function fetchJson<Data>(path: string): Promise<Data> {
  const response = await fetch(path, { signal: AbortSignal.timeout(30_000) });
  // No answer comes from the future. When one seems to, this device's clock is slow
  const sent = toMoment(response.headers.get('Date') ?? '');
  if (sent > now()) setNow(sent);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return (await response.json()) as Data;
}

export function toMoment(timestamp: string): number {
  return Math.round(Date.parse(timestamp) / 1000);
}
