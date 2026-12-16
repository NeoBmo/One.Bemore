import type { PublicComment } from '../types.ts';

// Busca en todo el árbol por id. Nunca se usa un selector CSS con el id: viene
// del servidor y podría ser cualquier texto.
export const findCommentById = (comments: readonly PublicComment[], id: string): PublicComment | null => {
  for (const comment of comments) {
    if (comment.id === id) return comment;
    const found = findCommentById(comment.replies, id);
    if (found) return found;
  }
  return null;
};
