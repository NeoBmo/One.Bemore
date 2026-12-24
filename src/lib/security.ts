// Cabeceras de seguridad y redirección HTTPS del Worker. Módulo puro: sin Astro
// ni Cloudflare, para poder probarlo con Node igual que el dominio de comentarios.

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'X-Frame-Options': 'DENY',
};

const SECURITY_HEADER_NAMES = new Set(Object.keys(SECURITY_HEADERS).map((name) => name.toLowerCase()));

// Hosts donde se trabaja en local: http es normal y no debe redirigir.
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

export const httpsRedirect = (url: URL): string | null => {
  if (url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (LOOPBACK_HOSTS.has(host)) return null;

  const target = new URL(url.href);
  target.protocol = 'https:';
  // El puerto 80 es el de http y no se conserva; cualquier otro puerto explícito sí.
  if (target.port === '80') target.port = '';
  return target.href;
};

export interface SecurityHeaderOptions {
  // En `astro dev` se omite la CSP para no romper la barra de desarrollo ni el HMR.
  csp?: boolean;
}

type HeadersWithCookies = Headers & { getSetCookie?: () => string[] };

// Conserva estado, cuerpo y el resto de cabeceras; las seis de seguridad se
// sobrescriben. Las Set-Cookie se reañaden una a una para no juntarlas.
export const applySecurityHeaders = (response: Response, options: SecurityHeaderOptions = {}): Response => {
  const { csp = true } = options;
  const headers = new Headers();
  const source = response.headers as HeadersWithCookies;
  const hasGetSetCookie = typeof source.getSetCookie === 'function';
  const cookies = hasGetSetCookie ? (source.getSetCookie as () => string[]).call(source) : [];

  source.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (SECURITY_HEADER_NAMES.has(lower)) return;
    if (hasGetSetCookie && lower === 'set-cookie') return;
    headers.append(key, value);
  });

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!csp && name === 'Content-Security-Policy') continue;
    headers.set(name, value);
  }

  for (const cookie of cookies) headers.append('Set-Cookie', cookie);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
