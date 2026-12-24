import type { APIRoute } from 'astro';
import { getCloudflareEnv } from '@/lib/env';
import { createDb } from '@/lib/db/client';
import { getGifts, getGiftsByCategories } from '@/lib/db/queries';
import { hasAccessLogin } from '@/lib/access';
import { decodeAccessToken } from '@/lib/wishlist-access';
import type { GiftsAPIResponse } from '@/lib/types/gifts';

const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' };

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const cfEnv = await getCloudflareEnv();
    if (!cfEnv) {
      return new Response(JSON.stringify({ error: 'DB not available' }), {
        status: 503,
        headers,
      });
    }

    const db = createDb(cfEnv.DB);

    // Check for CF Access authentication (admin)
    if (await hasAccessLogin(request)) {
      const all = await getGifts(db);
      const categories = [...new Set(all.map((g) => g.category))].sort();
      const body: GiftsAPIResponse = { gifts: all, categories, isAdmin: true };
      return new Response(JSON.stringify(body), {
        headers,
      });
    }

    // Check for access code
    const code = url.searchParams.get('code');
    if (!code) {
      return new Response(JSON.stringify({ error: 'Access code required' }), {
        status: 401,
        headers,
      });
    }

    const token = decodeAccessToken(code);
    if (!token || token.categories.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid access code' }), {
        status: 401,
        headers,
      });
    }

    const filtered = await getGiftsByCategories(db, token.categories);
    const body: GiftsAPIResponse = {
      gifts: filtered,
      categories: token.categories,
      isAdmin: false,
    };
    return new Response(JSON.stringify(body), {
      headers,
    });
  } catch (e) {
    console.error('[api/wishlist]', e);
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500,
      headers,
    });
  }
};
