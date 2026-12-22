import type { VoteHint, VoteValue } from './votes.ts';

// Todo lo que se recuerda entre visitas vive aquí. Si `localStorage` no está
// disponible o lanza (modo privado, bloqueo del sitio), se usa memoria de sesión.
// La lectura es siempre fresca: otra pestaña puede haber escrito su token.

export const TOKEN_KEY = 'onebemore:token:v1';
export const VOTES_KEY = 'onebemore:votes:v1';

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
  getVotes(): Record<string, VoteValue>;
  getVote(commentId: string): VoteHint;
  setVote(commentId: string, value: VoteHint): void;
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

const emptyVotes = (): Record<string, VoteValue> => Object.create(null) as Record<string, VoteValue>;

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

  const readVotes = (): Record<string, VoteValue> => {
    const raw = readRaw(VOTES_KEY);
    if (raw === null) return emptyVotes();

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      removeRaw(VOTES_KEY);
      return emptyVotes();
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      removeRaw(VOTES_KEY);
      return emptyVotes();
    }

    const votes = emptyVotes();
    for (const [commentId, value] of Object.entries(parsed)) {
      if (value === 1 || value === -1) votes[commentId] = value;
    }
    return votes;
  };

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
    getVotes: () => readVotes(),
    getVote: (commentId) => {
      const votes = readVotes();
      return Object.hasOwn(votes, commentId) ? votes[commentId] : null;
    },
    setVote: (commentId, value) => {
      const votes = readVotes();
      if (value === 1 || value === -1) votes[commentId] = value;
      else delete votes[commentId];
      writeRaw(VOTES_KEY, JSON.stringify(votes));
    },
  };
};
