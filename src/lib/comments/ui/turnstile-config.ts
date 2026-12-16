// La sitekey es pública y se incrusta en el build. Este módulo es puro: no lee
// variables de Astro ni globales del navegador; el controlador le pasa el valor.

// Claves de prueba publicadas por Cloudflare: 1x siempre pasa, 2x siempre falla,
// 3x fuerza el desafío interactivo. En local sirven; en producción abren la puerta.
export const TEST_SITE_KEY = '1x00000000000000000000AA';
export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const TURNSTILE_TIMEOUT_MS = 10_000;
export const TURNSTILE_FLEXIBLE_MIN_WIDTH = 300;

export type TurnstileSize = 'flexible' | 'compact';
export type TurnstileReason = 'missing' | 'test-key-in-production';

export interface TurnstileResolution {
  sitekey?: string;
  reason?: TurnstileReason;
}

export const isTestSiteKey = (sitekey: string): boolean => /^[123]x/.test(sitekey);

// El widget mide 300 px como mínimo en flexible y 150 px en compact.
export const turnstileSize = (width: number): TurnstileSize =>
  width >= TURNSTILE_FLEXIBLE_MIN_WIDTH ? 'flexible' : 'compact';

export const resolveTurnstileSiteKey = ({
  configured,
  isDev,
}: {
  configured: string | undefined;
  isDev: boolean;
}): TurnstileResolution => {
  const sitekey = typeof configured === 'string' ? configured.trim() : '';
  if (sitekey === '') {
    return isDev ? { sitekey: TEST_SITE_KEY } : { reason: 'missing' };
  }
  if (!isDev && isTestSiteKey(sitekey)) return { reason: 'test-key-in-production' };
  return { sitekey };
};
