import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../shared/useAuth';
import { useHydrated } from '../shared/useHydrated';
import type { Gift, GiftsAPIResponse } from '../../lib/types/gifts';

type WishlistResult = { data: GiftsAPIResponse } | { error: string };

interface Column {
  id: 'name' | 'price' | 'store' | 'rating' | 'category' | 'notes' | 'purchased';
  header: string;
  cell: (gift: Gift) => ReactNode;
  /** Text sorts ascending on the first click, anything else descending. */
  text?: boolean;
  sortable?: boolean;
}

type Sorting = { id: Column['id']; desc: boolean }[];

async function requestWishlist(url: string, signal: AbortSignal): Promise<WishlistResult> {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      return { error: (err as { error?: string }).error ?? `HTTP ${res.status}` };
    }
    return { data: (await res.json()) as GiftsAPIResponse };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to load wishlist' };
  }
}

/** Loads the wishlist, and again each time the tab becomes visible. Null until the first answer. */
function useWishlist(url: string | null): WishlistResult | null {
  const [result, setResult] = useState<WishlistResult | null>(null);

  useEffect(() => {
    if (!url) return;
    let controller = new AbortController();

    const load = async () => {
      // Only the latest request counts, so a slow older answer can't replace a newer one.
      controller.abort();
      controller = new AbortController();
      const { signal } = controller;
      const answer = await requestWishlist(url, signal);
      if (!signal.aborted) setResult(answer);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void load();
    };

    void load();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      controller.abort();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [url]);

  return result;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Text ignores case and reads digits as numbers. A missing value is the lowest. */
function compareValues(a: Gift[Column['id']], b: Gift[Column['id']]): number {
  if (a == null || b == null) return Number(a != null) - Number(b != null);
  if (typeof a === 'string' && typeof b === 'string') return collator.compare(a, b);
  return Number(a) - Number(b);
}

function sortGifts(gifts: Gift[], sorting: Sorting): Gift[] {
  return [...gifts].sort((a, b) => {
    for (const { id, desc } of sorting) {
      const order = compareValues(a[id], b[id]);
      if (order !== 0) return desc ? -order : order;
    }
    return 0;
  });
}

function filterGifts(gifts: Gift[], search: string): Gift[] {
  const text = search.toLowerCase();
  return gifts.filter(gift => COLUMNS.some(({ id }) => `${gift[id] ?? ''}`.toLowerCase().includes(text)));
}

/** Each click: first direction, then the other, then unsorted. With Shift, the other sorted columns are kept. */
function toggleSorting(sorting: Sorting, { id, text }: Column, keepOthers: boolean): Sorting {
  const firstDesc = !text;
  const current = sorting.find(s => s.id === id);
  const next = !current ? [{ id, desc: firstDesc }] : current.desc === firstDesc ? [{ id, desc: !firstDesc }] : [];

  if (!keepOthers) return next;
  return current ? sorting.flatMap(s => (s === current ? next : [s])) : [...sorting, ...next];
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
    text: true,
    cell: (gift) =>
      gift.url
        ? <a href={gift.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{gift.name}</a>
        : <span>{gift.name}</span>,
  },
  { id: 'price', header: 'Price', cell: (gift) => (gift.price != null ? `$${gift.price.toFixed(2)}` : '-') },
  { id: 'store', header: 'Store', cell: gift => gift.store ?? '-', text: true },
  { id: 'rating', header: 'Rating', cell: (gift) => <Stars rating={gift.rating} /> },
  {
    id: 'category',
    header: 'Category',
    text: true,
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
  const url = isAdmin ? '/api/wishlist' : code ? `/api/wishlist?${new URLSearchParams({ code })}` : null;
  const result = useWishlist(url);

  const [sorting, setSorting] = useState<Sorting>([{ id: 'rating', desc: true }]);
  const [search, setSearch] = useState('');

  // Not admin and no code
  if (!url) {
    return (
      <div className="bg-tile border border-stroke rounded-lg p-8 text-center">
        <p className="text-body font-medium mb-2">Access Required</p>
        <p className="text-dim text-sm">You need an access link to view this wishlist.</p>
      </div>
    );
  }

  if (!result) {
    return <div className="text-dim text-sm">Loading wishlist...</div>;
  }

  if ('error' in result) {
    return <div className="bg-red-500/10 text-red-500 rounded-md px-4 py-3 text-sm">{result.error}</div>;
  }

  const { data } = result;
  if (data.gifts.length === 0) {
    return (
      <div className="bg-tile border border-stroke rounded-lg p-8 text-center">
        <p className="text-dim text-sm">No gifts on the wishlist yet.</p>
      </div>
    );
  }

  const columns = data.isAdmin ? ADMIN_COLUMNS : COLUMNS;
  const rows = sortGifts(filterGifts(data.gifts, search), sorting);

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
              {columns.map(column => {
                const { id, header, sortable = true } = column;
                const sorted = sorting.find((s) => s.id === id);
                return (
                  <th
                    key={id}
                    className="px-4 py-2.5 text-left text-xs font-medium text-dim uppercase tracking-wide cursor-pointer select-none hover:text-body"
                    onClick={e => sortable && setSorting(toggleSorting(sorting, column, e.shiftKey))}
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
