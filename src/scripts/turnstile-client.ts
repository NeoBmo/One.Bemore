import { TURNSTILE_SCRIPT_URL, TURNSTILE_TIMEOUT_MS, turnstileSize } from '../lib/comments/ui/turnstile-config';

// Carga perezosa de Turnstile y ciclo de vida de un widget. No conoce el hilo:
// solo el script y el contenedor que le pasa el controlador.

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  getResponse(widgetId: string): string | undefined;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileWidgetOptions {
  sitekey: string;
  onToken: (token: string) => void;
  onExpire: () => void;
  onError: () => void;
}

export interface TurnstileHandle {
  getToken(): string | null;
  reset(): void;
  destroy(): void;
}

const api = (): TurnstileApi | undefined => (typeof window === 'undefined' ? undefined : window.turnstile);

let loading: Promise<void> | null = null;

// Promesa singleton. Si falla o tarda, se limpia para que un reintento vuelva a empezar.
export const loadTurnstile = (): Promise<void> => {
  if (api()) return Promise.resolve();
  if (loading) return loading;

  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;

    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
      if (error) {
        script.remove();
        loading = null;
        reject(error);
      } else {
        resolve();
      }
    };
    // El manejador se registra antes de insertar el script: nunca se pierde la carga.
    const timer = window.setTimeout(() => finish(new Error('turnstile-unavailable')), TURNSTILE_TIMEOUT_MS);
    script.onload = () => finish();
    script.onerror = () => finish(new Error('turnstile-unavailable'));
    document.head.appendChild(script);
  });

  return loading;
};

export const renderTurnstile = (container: HTMLElement, options: TurnstileWidgetOptions): TurnstileHandle => {
  const turnstile = api();
  if (!turnstile) throw new Error('turnstile-unavailable');

  let token: string | null = null;
  let widgetId: string | null = turnstile.render(container, {
    sitekey: options.sitekey,
    theme: 'auto',
    language: 'es',
    size: turnstileSize(container.clientWidth),
    'response-field': false,
    'refresh-expired': 'auto',
    callback: (value: string) => {
      token = value;
      options.onToken(value);
    },
    'expired-callback': () => {
      token = null;
      options.onExpire();
    },
    'error-callback': () => {
      token = null;
      options.onError();
    },
    'timeout-callback': () => {
      token = null;
      options.onError();
    },
  });

  return {
    getToken: () => {
      if (widgetId) {
        const response = turnstile.getResponse(widgetId);
        if (response) return response;
      }
      return token;
    },
    reset: () => {
      token = null;
      if (widgetId) turnstile.reset(widgetId);
    },
    destroy: () => {
      token = null;
      if (widgetId) {
        turnstile.remove(widgetId);
        widgetId = null;
      }
      container.replaceChildren();
    },
  };
};
