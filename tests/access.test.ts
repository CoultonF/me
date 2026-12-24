import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, UnsecuredJWT, type JWTPayload } from 'jose';
import { hasAccessLogin } from '../src/lib/access.ts';

const kid = 'test';
const { privateKey, publicKey } = await generateKeyPair('RS256');
const { privateKey: otherKey } = await generateKeyPair('RS256');
const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid, alg: 'RS256' }] });

const now = Math.floor(Date.now() / 1000);
const login: JWTPayload = {
  iss: 'https://coultonf.cloudflareaccess.com',
  aud: ['5922e1093e68a4fb15d21c173765e056efbb4428b1e5033a5e4b07170b8e748d'],
  type: 'app',
  iat: now,
  exp: now + 60,
};

const sign = (changes: Record<string, unknown> = {}, key = privateKey) =>
  new SignJWT({ ...login, ...changes }).setProtectedHeader({ alg: 'RS256', kid }).sign(key);
const hs256 = new SignJWT(login)
  .setProtectedHeader({ alg: 'HS256', kid })
  .sign(new TextEncoder().encode(JSON.stringify(await exportJWK(publicKey))));

const cookie = (token: string) => ({ cookie: `a=1; CF_Authorization=${token}; b=2` });
const valid = await sign();

const cases: [name: string, headers: Record<string, string>, expected: boolean][] = [
  ['valid token in the cookie', cookie(valid), true],
  ['valid token in the header', { 'Cf-Access-Jwt-Assertion': valid }, true],
  ['no cookie', {}, false],
  ['made-up cookie value', cookie('anything'), false],
  ['cookie name with a prefix', { cookie: `X_CF_Authorization=${valid}` }, false],
  ['cookie name with a suffix', { cookie: `CF_Authorization_X=${valid}` }, false],
  ['wrong audience', cookie(await sign({ aud: ['other'] })), false],
  ['wrong issuer', cookie(await sign({ iss: 'https://other.cloudflareaccess.com' })), false],
  ['missing issuer', cookie(await sign({ iss: undefined })), false],
  ['expired', cookie(await sign({ exp: now - 60 })), false],
  ['no exp', cookie(await sign({ exp: undefined })), false],
  ['type meta', cookie(await sign({ type: 'meta' })), false],
  ['type org', cookie(await sign({ type: 'org' })), false],
  ['another key', cookie(await sign({}, otherKey)), false],
  ['alg none', cookie(new UnsecuredJWT(login).encode()), false],
  ['HS256', cookie(await hs256), false],
];

const hosts: [host: string, expected: boolean][] = [
  ['coultonf.com', true],
  ['www.coultonf.com', true],
  ['me.pages.dev', false],
  ['abc123.me.pages.dev', false],
  ['coultonf.com.example.com', false],
];

for (const [host, expected] of hosts) {
  test(`${expected ? 'accepts' : 'rejects'}: valid token on ${host}`, async () => {
    assert.equal(await hasAccessLogin(new Request(`https://${host}/private`, { headers: cookie(valid) }), keys), expected);
  });
}

for (const [name, headers, expected] of cases) {
  test(`${expected ? 'accepts' : 'rejects'}: ${name}`, async () => {
    assert.equal(await hasAccessLogin(new Request('https://coultonf.com/private', { headers }), keys), expected);
  });
}
