import type { VoteValue } from '../types.ts';

// Tocar la flecha ya marcada retira el voto; tocar la otra lo cambia.
export const nextVote = (current: VoteValue, pressed: 1 | -1): VoteValue => (current === pressed ? 0 : pressed);

// Puntuación optimista mientras el servidor responde; después se pinta la suya.
export const scoreAfterVote = (score: number, current: VoteValue, next: VoteValue): number => score - current + next;
