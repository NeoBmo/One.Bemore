// El servidor no devuelve qué votó cada lector. La interfaz guarda una pista local
// solo para `aria-pressed`; la puntuación y el orden autoritativos salen de `list`.

export type VoteValue = 1 | -1;
export type VoteHint = VoteValue | null;

export const toggleVoteHint = (current: VoteHint, value: VoteValue): VoteHint => (current === value ? null : value);

// Puntuación optimista mientras el servidor responde. Se calcula desde la pista local,
// nunca comparando la puntuación de antes y después: con votos concurrentes ese delta
// puede ser de otros lectores.
export const scoreAfterToggle = (score: number, current: VoteHint, value: VoteValue): number => {
  const next = toggleVoteHint(current, value);
  return score - (current ?? 0) + (next ?? 0);
};
