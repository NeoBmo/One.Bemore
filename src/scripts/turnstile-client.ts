import { TURNSTILE_SCRIPT_URL, TURNSTILE_TIMEOUT_MS, turnstileSize } from '../lib/comments/ui/turnstile-config';

// Un solo verificador para comentar, responder y votar. Casi siempre Cloudflare decide sin
// preguntar y la nota ni se ve; si exige un gesto, baja desde arriba y se va al terminar.
// No conoce el hilo: recibe la nota y entrega un token.

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  execute(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export type VerifyError = 'turnstile-unavailable' | 'cancelled';
export type VerifyResult = { ok: true; token: string } | { ok: false; error: VerifyError };

export interface Verifier {
  // Descarga el script antes de que haga falta. Si falla, `verify` lo intenta de nuevo.
  warm(): void;
  verify(): Promise<VerifyResult>;
}

let loading: Promise<void> | null = null;

// Promesa única. Si falla o tarda, se limpia para que un reintento vuelva a empezar.
const loadTurnstile = (): Promise<void> => {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;

    const fail = () => {
      window.clearTimeout(timer);
      script.remove();
      loading = null;
      reject(new Error('turnstile-unavailable'));
    };
    // Los manejadores se registran antes de insertar el script: nunca se pierde la carga.
    const timer = window.setTimeout(fail, TURNSTILE_TIMEOUT_MS);
    script.onerror = fail;
    script.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    document.head.appendChild(script);
  });
  return loading;
};

export const createVerifier = (note: HTMLElement, sitekey: string): Verifier => {
  const slot = note.querySelector<HTMLElement>('[data-verify-slot]');
  const cancel = note.querySelector<HTMLButtonElement>('[data-verify-cancel]');
  let current: Promise<VerifyResult> | null = null;
  let stop: (() => void) | null = null;
  let opener: HTMLElement | null = null;

  // Mientras la nota está abierta, Escape cancela desde cualquier punto de la página.
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    stop?.();
  };

  const show = () => {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    note.inert = false;
    document.addEventListener('keydown', onKeydown, true);
    note.focus({ preventScroll: true });
  };

  const hide = () => {
    if (note.inert) return;
    const hadFocus = note.contains(document.activeElement);
    note.inert = true;
    document.removeEventListener('keydown', onKeydown, true);
    if (hadFocus) opener?.focus({ preventScroll: true });
  };

  cancel?.addEventListener('click', () => stop?.());

  const run = async (): Promise<VerifyResult> => {
    try {
      await loadTurnstile();
    } catch {
      return { ok: false, error: 'turnstile-unavailable' };
    }
    const turnstile = window.turnstile;
    if (!turnstile || !slot) return { ok: false, error: 'turnstile-unavailable' };

    return new Promise<VerifyResult>((resolve) => {
      let widget: string | null = null;
      let timer = 0;
      // Cada token sirve una vez, así que el widget también: se crea al pedirlo y se retira al acabar.
      // Un aviso tardío de un widget ya retirado no debe tocar la verificación siguiente.
      let done = false;
      const finish = (result: VerifyResult) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        stop = null;
        hide();
        if (widget) turnstile.remove(widget);
        widget = null;
        resolve(result);
      };
      const fail = () => finish({ ok: false, error: 'turnstile-unavailable' });
      stop = () => finish({ ok: false, error: 'cancelled' });
      // Sin respuesta y sin nada que hacer en pantalla, no se deja a nadie esperando.
      const watch = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(fail, TURNSTILE_TIMEOUT_MS * 2);
      };
      watch();

      try {
        widget = turnstile.render(slot, {
          sitekey,
          theme: 'auto',
          language: 'es',
          size: turnstileSize(slot.clientWidth),
          appearance: 'interaction-only',
          execution: 'execute',
          retry: 'never',
          'response-field': false,
          callback: (token: string) => finish({ ok: true, token }),
          'error-callback': () => {
            fail();
            return true; // ya se avisa en la página
          },
          'timeout-callback': fail,
          'unsupported-callback': fail,
          'before-interactive-callback': () => {
            if (done) return;
            window.clearTimeout(timer);
            show();
          },
          'after-interactive-callback': () => {
            if (done) return;
            hide();
            watch();
          },
        });
        turnstile.execute(widget);
      } catch {
        fail();
      }
    });
  };

  return {
    warm: () => void loadTurnstile().catch(() => {}),
    // Dos acciones a la vez comparten espera, pero nunca token: la segunda verifica después.
    verify: async () => {
      while (current) await current;
      current = run();
      try {
        return await current;
      } finally {
        current = null;
      }
    },
  };
};
