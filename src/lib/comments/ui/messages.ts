// Lo que ve la persona. Los códigos del servidor nunca llegan a pantalla: se traducen aquí.
// Un código desconocido (o una clave del prototipo) cae siempre al texto genérico.

export const UNAVAILABLE_TEXT = 'Los comentarios no están disponibles.';
export const GENERIC_ERROR = 'No se pudo completar la acción. Inténtalo de nuevo.';

const MESSAGES: Readonly<Record<string, string>> = {
  'body-too-short': 'El comentario necesita al menos 2 caracteres.',
  'body-too-long': 'El comentario no puede pasar de 2000 caracteres.',
  'alias-too-long': 'El nombre no puede pasar de 40 caracteres.',
  'alias-reserved': 'Ese nombre está reservado.',
  'invalid-input': 'Revisa el comentario antes de enviarlo.',
  BAD_REQUEST: 'Revisa el comentario antes de enviarlo.',
  'invalid-post': UNAVAILABLE_TEXT,
  'challenge-failed': 'La verificación falló. Inténtalo de nuevo.',
  'rate-limited': 'Demasiados intentos seguidos. Espera unos minutos.',
  'invalid-parent': 'El comentario al que respondes ya no está disponible.',
  'too-deep': 'La conversación alcanzó el máximo de respuestas.',
  'no-token': 'No se pudo verificar tu identidad de lector. Inténtalo de nuevo.',
  'own-comment': 'No puedes votar tu propio comentario.',
  'not-found': 'Ese comentario ya no está disponible.',
  'invalid-vote': 'No se pudo registrar el voto.',
  forbidden: 'No se pudo borrar el comentario.',
  SERVICE_UNAVAILABLE: UNAVAILABLE_TEXT,
  'turnstile-unavailable': 'No se pudo hacer la verificación. Inténtalo de nuevo.',
  cancelled: 'Verificación cancelada. No se envió nada.',
};

const codeOf = (input: unknown): string | null => {
  if (typeof input === 'string') return input;
  if (input !== null && typeof input === 'object' && 'code' in input) {
    const code = (input as { code?: unknown }).code;
    return typeof code === 'string' ? code : null;
  }
  return null;
};

// Acepta un código o un error con `code` (ActionError), nunca su `message`.
export const messageFor = (input: unknown): string => {
  const code = codeOf(input);
  return code !== null && Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : GENERIC_ERROR;
};

const DATE_FORMAT = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

// Devuelve null si la fecha no se puede pintar: la interfaz omite el <time>.
export const formatCommentDate = (iso: unknown): string | null => {
  if (typeof iso !== 'string' || iso === '') return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : DATE_FORMAT.format(date);
};

// Textos visibles del componente. Los nombres accesibles incluyen el alias cuando existe.
export const COPY = {
  title: 'Comentarios',
  lastNote: 'Última anotación',
  loading: 'Cargando comentarios…',
  empty: 'Todavía no hay comentarios.',
  notLoaded: 'No se pudieron cargar los comentarios. Cierra y abre la sección, o recarga la página.',
  noAccount: 'Sin cuenta ni correo',
  unavailable: UNAVAILABLE_TEXT,
  retry: 'Reintentar',
  noscript: 'Los comentarios necesitan JavaScript para cargarse.',
  removed: 'Comentario retirado.',
  published: 'Comentario publicado.',
  replyPublished: 'Respuesta publicada.',
  quarantined: 'Tu comentario quedó en revisión.',
  replyQuarantined: 'Tu respuesta quedó en revisión.',
  deleted: 'Comentario borrado.',
  sending: 'Enviando…',
  submit: 'Comentar',
  reply: 'Responder',
  cancel: 'Cancelar',
  delete: 'Borrar',
  confirmDelete: '¿Borrar este comentario?',
  confirmDeleteYes: 'Sí, borrar',
  verifyTitle: 'Un momento',
  verifyText: 'Comprobamos que no seas una máquina.',
  alias: 'Tu nombre (opcional)',
  aliasHelp: 'Se elige una vez y queda en este dispositivo.',
  signedAs: 'Firmas como ',
  body: 'Tu comentario',
  replyBody: 'Respuesta',
  replyLabel: (alias: string | null) => (alias ? `Responder a ${alias}` : 'Responder a este comentario'),
  voteLabel: (alias: string | null, value: 1 | -1) =>
    `Votar ${value === 1 ? 'a favor' : 'en contra'} ${alias ? `del comentario de ${alias}` : 'de este comentario'}`,
  deleteLabel: 'Borrar tu comentario',
  scoreLabel: (score: number) => `Puntuación: ${score}`,
  count: (total: number) => (total === 1 ? '1 comentario' : `${total} comentarios`),
  counter: (length: number, max: number) => `${length} / ${max}`,
} as const;
