import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

const ISSUER = 'https://coultonf.cloudflareaccess.com';
// Public: it is part of the login URL. The same for every /private path.
const AUDIENCE = '5922e1093e68a4fb15d21c173765e056efbb4428b1e5033a5e4b07170b8e748d';
// Every deployment also answers on its own pages.dev address. A login never counts there.
const HOSTS = ['coultonf.com', 'www.coultonf.com'];

const teamKeys = createRemoteJWKSet(new URL(`${ISSUER}/cdn-cgi/access/certs`));

function getAccessToken(headers: Headers): string | undefined {
  const header = headers.get('Cf-Access-Jwt-Assertion');
  if (header) return header;

  const name = 'CF_Authorization=';
  return headers
    .get('cookie')
    ?.split(';')
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith(name))
    ?.slice(name.length);
}

/** Whether the request carries a valid Cloudflare Access login. Any failure means no. */
export async function hasAccessLogin(request: Request, keys: JWTVerifyGetKey = teamKeys): Promise<boolean> {
  if (!HOSTS.includes(new URL(request.url).hostname)) return false;
  const token = getAccessToken(request.headers);
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['RS256'],
      requiredClaims: ['exp'],
    });
    // Access signs other kinds of token with the same keys and audience; only `app` is a login.
    return payload['type'] === 'app';
  } catch {
    return false;
  }
}
