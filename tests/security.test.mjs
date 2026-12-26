import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { SECURITY_HEADERS, applySecurityHeaders, httpsRedirect } from '../src/lib/security.ts';

const CSP =
  "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const parseCsp = (value) =>
  Object.fromEntries(
    value.split('; ').map((directive) => {
      const [name, ...sources] = directive.split(' ');
      return [name, sources];
    }),
  );

test('las seis cabeceras de seguridad tienen los valores exactos', () => {
  assert.deepEqual(SECURITY_HEADERS, {
    'Content-Security-Policy': CSP,
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'X-Frame-Options': 'DENY',
  });
});

test('la CSP permite solo los orígenes necesarios y mantiene los scripts estrictos', () => {
  const directives = parseCsp(SECURITY_HEADERS['Content-Security-Policy']);

  assert.deepEqual(directives['script-src'], ['\'self\'', 'https://challenges.cloudflare.com']);
  assert.deepEqual(directives['frame-src'], ['https://challenges.cloudflare.com']);
  assert.deepEqual(directives['connect-src'], ['\'self\'', 'https://challenges.cloudflare.com']);
  assert.deepEqual(directives['style-src'], ['\'self\'', '\'unsafe-inline\'']);
  assert.deepEqual(directives['img-src'], ['\'self\'', 'data:']);
  assert.deepEqual(directives['font-src'], ['\'self\'']);
  assert.deepEqual(directives['object-src'], ['\'none\'']);
  assert.deepEqual(directives['base-uri'], ['\'self\'']);
  assert.deepEqual(directives['form-action'], ['\'self\'']);
  assert.deepEqual(directives['frame-ancestors'], ['\'none\'']);

  for (const [name, sources] of Object.entries(directives)) {
    assert.ok(!sources.includes("'unsafe-eval'"), `${name} no admite unsafe-eval`);
    if (name !== 'style-src') assert.ok(!sources.includes("'unsafe-inline'"), `${name} no admite unsafe-inline`);
  }
});

test('httpsRedirect no redirige en https ni en hosts de loopback', () => {
  assert.equal(httpsRedirect(new URL('https://one-bemore.neobmo.workers.dev/blog/')), null);
  assert.equal(httpsRedirect(new URL('ftp://example.com/a')), null);

  for (const origin of ['http://localhost:4321', 'http://127.0.0.1:4321', 'http://[::1]:4321', 'http://0.0.0.0:4321']) {
    assert.equal(httpsRedirect(new URL(`${origin}/blog/?tipo=reflexion`)), null, origin);
  }
});

test('httpsRedirect pasa un host público a https conservando ruta y consulta', () => {
  assert.equal(
    httpsRedirect(new URL('http://one-bemore.neobmo.workers.dev/blog/?tipo=reflexion')),
    'https://one-bemore.neobmo.workers.dev/blog/?tipo=reflexion',
  );
  assert.equal(httpsRedirect(new URL('http://example.com')), 'https://example.com/');
  assert.equal(
    httpsRedirect(new URL('http://example.com:80/sobre-mi/?a=1#parte')),
    'https://example.com/sobre-mi/?a=1#parte',
  );
});

test('applySecurityHeaders conserva estado, cabeceras y cuerpo, y sobrescribe las de seguridad', async () => {
  const original = new Response('hola', {
    status: 200,
    statusText: 'OK',
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'Content-Security-Policy': 'default-src *',
      'X-Frame-Options': 'SAMEORIGIN',
    },
  });

  const secured = applySecurityHeaders(original);

  assert.equal(secured.status, 200);
  assert.equal(secured.statusText, 'OK');
  assert.equal(await secured.text(), 'hola');
  assert.equal(secured.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(secured.headers.get('cache-control'), 'public, max-age=60');
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(secured.headers.get(name), value, name);
  }
});

test('applySecurityHeaders funciona con respuestas sin cuerpo (204, 304, HEAD y redirecciones)', async () => {
  for (const status of [204, 304, 404]) {
    const response = applySecurityHeaders(new Response(null, { status }));
    assert.equal(response.status, status);
    assert.equal(response.body, null);
    assert.equal(response.headers.get('content-security-policy'), CSP);
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
  }

  const head = applySecurityHeaders(new Response(null, { status: 200, headers: { 'Content-Type': 'text/html' } }));
  assert.equal(head.status, 200);
  assert.equal(head.body, null);
  assert.equal(head.headers.get('content-type'), 'text/html');
  assert.equal(head.headers.get('strict-transport-security'), 'max-age=31536000');

  const redirect = applySecurityHeaders(new Response(null, { status: 308, headers: { Location: '/blog/' } }));
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), '/blog/');
  assert.equal(redirect.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
});

test('applySecurityHeaders conserva dos Set-Cookie sin juntarlas ni duplicarlas', () => {
  const original = new Response('ok', {
    headers: [
      ['Content-Type', 'text/plain'],
      ['Set-Cookie', 'a=1; Path=/; HttpOnly'],
      ['Set-Cookie', 'b=2; Path=/; Secure'],
    ],
  });

  const secured = applySecurityHeaders(original);

  assert.deepEqual(secured.headers.getSetCookie(), ['a=1; Path=/; HttpOnly', 'b=2; Path=/; Secure']);
  assert.equal(secured.headers.get('content-type'), 'text/plain');
});

test('applySecurityHeaders con csp: false omite solo la CSP', () => {
  const secured = applySecurityHeaders(new Response('ok', { headers: { 'Content-Security-Policy': 'default-src *' } }), {
    csp: false,
  });

  assert.equal(secured.headers.get('content-security-policy'), null);
  assert.equal(secured.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(secured.headers.get('strict-transport-security'), 'max-age=31536000');
  assert.equal(secured.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  assert.equal(secured.headers.get('x-frame-options'), 'DENY');
  assert.equal(secured.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
});

test('applySecurityHeaders es idempotente y no duplica cabeceras ni cookies', () => {
  const original = new Response('ok', {
    headers: [
      ['Content-Type', 'text/plain'],
      ['Set-Cookie', 'a=1; Path=/'],
      ['Set-Cookie', 'b=2; Path=/'],
    ],
  });

  const once = applySecurityHeaders(original);
  const twice = applySecurityHeaders(once);

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(twice.headers.get(name), value, name);
  }
  const withoutCookies = (response) =>
    Object.fromEntries([...response.headers].filter(([name]) => name.toLowerCase() !== 'set-cookie'));
  assert.deepEqual(withoutCookies(twice), withoutCookies(once));
  assert.deepEqual(twice.headers.getSetCookie(), ['a=1; Path=/', 'b=2; Path=/']);
  assert.equal(twice.headers.get('content-type'), 'text/plain');
});

test('src/lib/security.ts es puro: no importa Astro ni Cloudflare', async () => {
  const source = await readFile('src/lib/security.ts', 'utf8');
  assert.doesNotMatch(source, /from\s+['"](astro|@astrojs|cloudflare)/);
  assert.doesNotMatch(source, /import\s*\(/);
});
