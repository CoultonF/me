import { defineMiddleware } from 'astro:middleware';
import { hasAccessLogin } from '@/lib/access';

const LOGIN_HOST = 'coultonf.com';

function refuse(routePattern: string, url: URL): Response {
  if (routePattern.startsWith('/private/api/')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  // Access shows its login on this host only. Never redirect from the host itself, or it could loop.
  if (url.hostname !== LOGIN_HOST) {
    return new Response(null, {
      status: 302,
      headers: { Location: `https://${LOGIN_HOST}${url.pathname}${url.search}` },
    });
  }
  return new Response('Forbidden', { status: 403 });
}

export const onRequest = defineMiddleware(async ({ request, routePattern, url }, next) => {
  // Use the matched route, not the URL: an encoded path can match a private route too.
  if (routePattern !== '/private' && !routePattern.startsWith('/private/')) return next();

  const allowed = import.meta.env.DEV || (await hasAccessLogin(request));
  const response = allowed ? await next() : refuse(routePattern, url);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
});
