interface Countable {
  removed: boolean;
  replies: readonly Countable[];
}

// Cuenta lo que se puede leer: las respuestas suman, los retirados no.
export const countComments = (comments: readonly Countable[]): number =>
  comments.reduce((total, comment) => total + (comment.removed ? 0 : 1) + countComments(comment.replies), 0);
