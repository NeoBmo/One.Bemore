import { TURNSTILE_SITE_KEY } from 'astro:env/client';
import { resolveTurnstileSiteKey, type TurnstileResolution } from '../lib/comments/ui/turnstile-config';

// La sitekey llega del entorno público de Astro; la resolución es pura y testeable.
export const resolveSiteKey = (): TurnstileResolution =>
  resolveTurnstileSiteKey({ configured: TURNSTILE_SITE_KEY, isDev: import.meta.env.DEV });
