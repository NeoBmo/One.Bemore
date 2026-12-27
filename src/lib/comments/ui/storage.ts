// Lo único que se recuerda entre visitas es el token: con él, el servidor sabe qué alias,
// qué comentarios y qué votos son de este lector. Si `localStorage` no está
// disponible o lanza (modo privado, bloqueo del sitio), se usa memoria de sesión.
// La lectura es siempre fresca: otra pestaña puede haber escrito su token.

export const TOKEN_KEY = 'onebemore:token:v1';
// Copia local de los votos de la primera versión. Ya no se usa: se borra al pasar.
const OLD_VOTES_KEY = 'onebemore:votes:v1';

// El mismo formato que `src/lib/comments/token.ts`, y por debajo del tope de 200 de la acción.
const PART = '[A-Za-z0-9_-]{43}';
const TOKEN_PATTERN = new RegExp(`^${PART}\\.${PART}$`);
const MAX_TOKEN_LENGTH = 200;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CommentStorage {
  getToken(): string | null;
  setToken(token: string): void;
  clearToken(): void;
}

export const isStoredToken = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_TOKEN_LENGTH && TOKEN_PATTERN.test(value);

// Acceder a `localStorage` puede lanzar antes de leer nada: se resuelve una sola vez.
export const browserStorage = (): StorageLike | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export const createCommentStorage = (storage: StorageLike | null = browserStorage()): CommentStorage => {
  const memory = new Map<string, string>();
  let usable = storage !== null;

  const readRaw = (key: string): string | null => {
    if (usable && storage) {
      try {
        return storage.getItem(key);
      } catch {
        usable = false;
      }
    }
    return memory.get(key) ?? null;
  };

  const writeRaw = (key: string, value: string) => {
    // La memoria siempre refleja la última escritura: si el almacén cae después,
    // la sesión sigue funcionando.
    memory.set(key, value);
    if (usable && storage) {
      try {
        storage.setItem(key, value);
      } catch {
        usable = false;
      }
    }
  };

  const removeRaw = (key: string) => {
    memory.delete(key);
    if (usable && storage) {
      try {
        storage.removeItem(key);
      } catch {
        usable = false;
      }
    }
  };

  removeRaw(OLD_VOTES_KEY);

  return {
    getToken: () => {
      const raw = readRaw(TOKEN_KEY);
      if (raw === null) return null;
      if (!isStoredToken(raw)) {
        removeRaw(TOKEN_KEY);
        return null;
      }
      return raw;
    },
    setToken: (token) => {
      if (!isStoredToken(token)) {
        removeRaw(TOKEN_KEY);
        return;
      }
      writeRaw(TOKEN_KEY, token);
    },
    clearToken: () => removeRaw(TOKEN_KEY),
  };
};
