import type { CommentStorage } from './storage.ts';

// Un dispositivo, una identidad. Mientras no haya token, solo una acción a la vez puede
// crearlo; las demás esperan y usan el mismo. Sin esto, dos votos seguidos de un lector nuevo
// recibían dos tokens, y el primero quedaba huérfano al guardar el segundo.
export const createIdentity = (storage: CommentStorage) => {
  let creating: Promise<unknown> | null = null;

  // Ejecuta una acción que puede crear la identidad (el primer comentario o el primer voto).
  const claim = async <T>(task: () => Promise<T>): Promise<T> => {
    while (creating && !storage.getToken()) await creating.catch(() => {});
    if (storage.getToken()) return task();
    const mine = task();
    creating = mine;
    try {
      return await mine;
    } finally {
      if (creating === mine) creating = null;
    }
  };

  return {
    claim,
    // Pide un token solo si aún falta cuando llega el turno. Devuelve el error, o null.
    ensure: (issue: () => Promise<string | null>): Promise<string | null> =>
      claim(async () => (storage.getToken() ? null : issue())),
    // El servidor rechazó `used`: se olvida, salvo que otra acción ya lo haya sustituido.
    discard: (used: string | undefined) => {
      if (storage.getToken() === used) storage.clearToken();
    },
  };
};
