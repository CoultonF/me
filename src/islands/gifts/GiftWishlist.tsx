import { useLayoutEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { useAuth } from '../shared/useAuth';
import { useHydrated } from '../shared/useHydrated';
import type { Gift, GiftsAPIResponse } from '../../lib/types/gifts';

interface WishlistResult {
  data?: GiftsAPIResponse;
  error?: unknown;
  isLoading?: boolean;
}

interface Column {
  id: 'name' | 'price' | 'store' | 'rating' | 'category' | 'notes' | 'purchased';
  header: string;
  cell: (gift: Gift) => ReactNode;
  sortable?: boolean;
}

type Sorting = { id: Column['id']; desc: boolean }[];

const CACHE_MS = 5 * 60 * 1000;

// Module level so that coming back through client-side navigation shows the last list while it reloads.
const results = new Map<string, WishlistResult>();
const requests = new Map<string, Promise<void>>();
let online = true;

async function requestWishlist(url: string) {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error((err as { error?: string }).error ?? `HTTP ${res.status}`);
    }
    results.set(url, { data: (await res.json()) as GiftsAPIResponse });
  } catch (error) {
    results.set(url, { ...results.get(url), error, isLoading: false });
  }
  requests.delete(url);
}

/** Loads the wishlist, then again whenever the tab becomes visible or the connection returns. */
function useWishlist(url: string, enabled: boolean): WishlistResult {
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  // A layout effect so that an error kept from an earlier visit is replaced by the loading state before paint.
  useLayoutEffect(() => {
    if (!enabled) return;

    const load = () => {
      let request = requests.get(url);
      if (!request) {
        if (!results.get(url)?.data) results.set(url, { isLoading: online });
        rerender();
        if (!online) return;
        request = requestWishlist(url);
        requests.set(url, request);
      }
      void request.then(rerender);
    };
    const onVisible = () => {
      if (document.visibilityState !== 'hidden') load();
    };
    const onOnline = () => {
      online = true;
      load();
    };
    const onOffline = () => {
      online = false;
    };

    load();
    window.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      const last = results.get(url);
      setTimeout(() => {
        if (results.get(url) === last) results.delete(url);
      }, CACHE_MS);
    };
  }, [url, enabled]);

  return results.get(url) ?? { isLoading: enabled };
}

function compareNatural(a: string, b: string): number {
  const as = a.split(/([0-9]+)/).filter(Boolean);
  const bs = b.split(/([0-9]+)/).filter(Boolean);
  for (let i = 0; i < Math.min(as.length, bs.length); i++) {
    const x = as[i]!;
    const y = bs[i]!;
    const xn = parseInt(x, 10);
    const yn = parseInt(y, 10);
    if (isNaN(xn) && isNaN(yn)) {
      if (x !== y) return x > y ? 1 : -1;
    } else if (isNaN(xn) || isNaN(yn)) {
      return isNaN(xn) ? -1 : 1;
    } else if (xn !== yn) {
      return xn > yn ? 1 : -1;
    }
  }
  return as.length - bs.length;
}

// A missing value compares as "less" from both sides, so where it lands depends on the order the gifts arrive in.
function compareRaw(a: Gift[Column['id']], b: Gift[Column['id']]): number {
  return a === b ? 0 : a! > b! ? 1 : -1;
}

/**
 * Same order as the TanStack Table version this replaced. Its automatic choice looks only at the rows after the
 * tenth: any text there makes the column case-insensitive, and any digit in that text makes it number-aware.
 */
function comparatorFor(id: Column['id'], gifts: Gift[]): (a: Gift, b: Gift) => number {
  const texts = gifts
    .slice(10)
    .map((g) => g[id])
    .filter((value) => typeof value === 'string');
  if (texts.length === 0) return (a, b) => compareRaw(a[id], b[id]);
  const compare = texts.some((t) => /[0-9]/.test(t)) ? compareNatural : compareRaw;
  const lower = (gift: Gift) => String(gift[id] ?? '').toLowerCase();
  return (a, b) => compare(lower(a), lower(b));
}

function sortGifts(gifts: Gift[], sorting: Sorting): Gift[] {
  const comparators = sorting.map(({ id, desc }) => ({ compare: comparatorFor(id, gifts), sign: desc ? -1 : 1 }));
  return [...gifts].sort((a, b) => {
    for (const { compare, sign } of comparators) {
      const order = compare(a, b);
      if (order !== 0) return order * sign;
    }
    return gifts.indexOf(a) - gifts.indexOf(b);
  });
}

/** Searches the columns that hold text or a number in the first gift. */
function filterGifts(gifts: Gift[], search: string): Gift[] {
  if (!search) return gifts;
  const ids = COLUMNS.map((c) => c.id).filter((id) => ['string', 'number'].includes(typeof gifts[0]?.[id]));
  const text = search.toLowerCase();
  return gifts.filter((g) => ids.some((id) => String(g[id] ?? '').toLowerCase().includes(text)));
}

/** Each click: first direction, then the other, then unsorted. With Shift, the other sorted columns are kept. */
function toggleSorting(sorting: Sorting, id: Column['id'], first: Gift | undefined, multi: boolean): Sorting {
  const firstDesc = typeof first?.[id] !== 'string';
  const current = sorting.find((s) => s.id === id);
  const next = !current ? { id, desc: firstDesc } : current.desc === firstDesc ? { id, desc: !firstDesc } : null;

  if (current && (multi || sorting.at(-1) === current)) {
    return sorting.flatMap((s) => (s === current ? (next ?? []) : s));
  }
  return [...(multi ? sorting : []), next ?? { id, desc: false }];
}

function Stars({ rating }: { rating: number | null }) {
  if (rating == null) return <span className="text-dim">-</span>;
  return (
    <span className="text-amber-400">
      {'★'.repeat(rating)}
      <span className="text-dim">{'☆'.repeat(5 - rating)}</span>
    </span>
  );
}

const COLUMNS: Column[] = [
  {
    id: 'name',
    header: 'Gift',
    cell: (gift) =>
      gift.url
        ? <a href={gift.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{gift.name}</a>
        : <span>{gift.name}</span>,
  },
  { id: 'price', header: 'Price', cell: (gift) => (gift.price != null ? `$${gift.price.toFixed(2)}` : '-') },
  { id: 'store', header: 'Store', cell: (gift) => gift.store ?? '-' },
  { id: 'rating', header: 'Rating', cell: (gift) => <Stars rating={gift.rating} /> },
  {
    id: 'category',
    header: 'Category',
    cell: (gift) => (
      <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-500">
        {gift.category}
      </span>
    ),
  },
  { id: 'notes', header: 'Notes', cell: (gift) => gift.notes ?? '-', sortable: false },
];

const ADMIN_COLUMNS: Column[] = [
  ...COLUMNS,
  {
    id: 'purchased',
    header: 'Status',
    cell: (gift) => (
      gift.purchased
        ? <span className="text-xs px-1.5 py-0.5 rounded bg-green-500/10 text-green-500">purchased</span>
        : <span className="text-xs text-dim">available</span>
    ),
  },
];

export default function GiftWishlist() {
  const isAdmin = useAuth();
  const hydrated = useHydrated();
  const code = useMemo(
    () => (hydrated ? new URLSearchParams(window.location.search).get('code') : null),
    [hydrated],
  );

  // Admin status starts false and may become true, which changes the URL and loads the full list.
  const params = new URLSearchParams(code && !isAdmin ? { code } : {});
  const { data, isLoading, error } = useWishlist(`/api/wishlist?${params}`, isAdmin || !!code);

  const [sorting, setSorting] = useState<Sorting>([{ id: 'rating', desc: true }]);
  const [search, setSearch] = useState('');

  const columns = data?.isAdmin ? ADMIN_COLUMNS : COLUMNS;
  const filtered = useMemo(() => filterGifts(data?.gifts ?? [], search), [data, search]);
  const rows = useMemo(() => {
    // The status column goes away if a reload no longer returns the admin list, and its sort with it.
    const visible = sorting.filter((s) => columns.some((c) => c.id === s.id));
    return sortGifts(filtered, visible);
  }, [filtered, sorting, columns]);

  // Not admin and no code
  if (!isAdmin && !code) {
    return (
      <div className="bg-tile border border-stroke rounded-lg p-8 text-center">
        <p className="text-body font-medium mb-2">Access Required</p>
        <p className="text-dim text-sm">You need an access link to view this wishlist.</p>
      </div>
    );
  }

  if (isLoading) {
    return <div className="text-dim text-sm">Loading wishlist...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-500/10 text-red-500 rounded-md px-4 py-3 text-sm">
        {error instanceof Error ? error.message : 'Failed to load wishlist'}
      </div>
    );
  }

  if (!data || data.gifts.length === 0) {
    return (
      <div className="bg-tile border border-stroke rounded-lg p-8 text-center">
        <p className="text-dim text-sm">No gifts on the wishlist yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-heading">Wishlist</h2>
        <input
          type="text"
          placeholder="Search gifts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-page border border-stroke rounded-md px-3 py-1.5 text-sm text-body focus:outline-none focus:border-accent w-48 md:w-64"
        />
      </div>

      {data.categories.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {data.categories.map((c) => (
            <span key={c} className="text-xs px-2 py-1 rounded bg-blue-500/10 text-blue-500">{c}</span>
          ))}
          {data.isAdmin && <span className="text-xs px-2 py-1 rounded bg-amber-500/10 text-amber-500">admin view</span>}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-stroke">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stroke bg-tile">
              {columns.map(({ id, header, sortable = true }) => {
                const sorted = sorting.find((s) => s.id === id);
                return (
                  <th
                    key={id}
                    className="px-4 py-2.5 text-left text-xs font-medium text-dim uppercase tracking-wide cursor-pointer select-none hover:text-body"
                    onClick={(e) => sortable && setSorting(toggleSorting(sorting, id, filtered[0], e.shiftKey))}
                  >
                    <div className="flex items-center gap-1">
                      {header}
                      {sorted && (sorted.desc ? ' ↓' : ' ↑')}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((gift) => (
              <tr key={gift.id} className="border-b border-stroke last:border-0 hover:bg-tile/50">
                {columns.map(({ id, cell }) => (
                  <td key={id} className="px-4 py-2.5 text-body">
                    {cell(gift)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-dim">
        {rows.length} gift{rows.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}
