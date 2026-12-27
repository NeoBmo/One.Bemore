import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { findCommentById } from '../src/lib/comments/ui/find-comment.ts';
import {
  COPY,
  GENERIC_ERROR,
  UNAVAILABLE_TEXT,
  formatCommentDate,
  messageFor,
} from '../src/lib/comments/ui/messages.ts';
import { submitTextFor } from '../src/scripts/comments-view.ts';
import { openOnDemand } from '../src/scripts/comments-toggle.ts';
import { countComments } from '../src/lib/comments/ui/count.ts';
import { POST_TYPES, POST_TYPE_KEYS } from '../src/consts.ts';
import {
  TOKEN_KEY,
  VOTES_KEY,
  createCommentStorage,
} from '../src/lib/comments/ui/storage.ts';
import {
  TEST_SITE_KEY,
  TURNSTILE_SCRIPT_URL,
  resolveTurnstileSiteKey,
  turnstileSize,
} from '../src/lib/comments/ui/turnstile-config.ts';
import { scoreAfterToggle, toggleVoteHint } from '../src/lib/comments/ui/votes.ts';

// --- Mensajes y fechas ---

test('cada código de error tiene su texto exacto en español', () => {
  const expected = {
    'body-too-short': 'El comentario necesita al menos 2 caracteres.',
    'body-too-long': 'El comentario no puede pasar de 2000 caracteres.',
    'alias-too-long': 'El nombre no puede pasar de 40 caracteres.',
    'alias-reserved': 'Ese nombre está reservado.',
    'invalid-input': 'Revisa el comentario antes de enviarlo.',
    BAD_REQUEST: 'Revisa el comentario antes de enviarlo.',
    'invalid-post': 'Los comentarios no están disponibles.',
    'challenge-failed': 'La verificación falló. Inténtalo de nuevo.',
    'rate-limited': 'Demasiados intentos seguidos. Espera unos minutos.',
    'invalid-parent': 'El comentario al que respondes ya no está disponible.',
    'too-deep': 'La conversación alcanzó el máximo de respuestas.',
    'no-token': 'No se pudo verificar tu identidad de lector. Inténtalo de nuevo.',
    'own-comment': 'No puedes votar este comentario.',
    'not-found': 'Ese comentario ya no está disponible.',
    'invalid-vote': 'No se pudo registrar el voto.',
    forbidden: 'No se pudo borrar el comentario.',
    SERVICE_UNAVAILABLE: 'Los comentarios no están disponibles.',
    'missing-challenge': 'Completa la verificación para continuar.',
    'turnstile-unavailable': 'No se pudo cargar la verificación. Recarga la página.',
  };
  for (const [code, text] of Object.entries(expected)) assert.equal(messageFor(code), text, code);
});

test('lo desconocido cae al texto genérico, también claves de prototipo', () => {
  for (const value of [undefined, null, 42, {}, '', 'otro-codigo', 'constructor', '__proto__', 'toString']) {
    assert.equal(messageFor(value), GENERIC_ERROR, String(value));
  }
});

test('un ActionError de infraestructura no filtra su mensaje interno', () => {
  const error = { name: 'ActionError', code: 'SERVICE_UNAVAILABLE', message: 'supabase caído en 10.0.0.1' };
  assert.equal(messageFor(error), UNAVAILABLE_TEXT);
  assert.doesNotMatch(messageFor(error), /supabase|10\.0\.0\.1/);
  assert.equal(messageFor({ code: 'BAD_REQUEST', message: 'Expected string' }), 'Revisa el comentario antes de enviarlo.');
});

test('las fechas se muestran cortas y en UTC; una inválida no se pinta', () => {
  assert.equal(formatCommentDate('2026-11-08T23:30:00Z'), '8 nov 2026');
  assert.equal(formatCommentDate('2026-01-01T00:00:00Z'), '1 ene 2026');
  assert.equal(formatCommentDate('no-es-fecha'), null);
  assert.equal(formatCommentDate(''), null);
  assert.equal(formatCommentDate(null), null);
});

// --- Votos locales ---

test('alternar el mismo voto lo retira y cambiar de signo lo reemplaza', () => {
  assert.equal(toggleVoteHint(null, 1), 1);
  assert.equal(toggleVoteHint(null, -1), -1);
  assert.equal(toggleVoteHint(1, 1), null);
  assert.equal(toggleVoteHint(-1, -1), null);
  assert.equal(toggleVoteHint(1, -1), -1);
  assert.equal(toggleVoteHint(-1, 1), 1);
});

test('la puntuación optimista no se infiere de un delta ajeno', () => {
  assert.equal(scoreAfterToggle(0, null, 1), 1);
  assert.equal(scoreAfterToggle(0, null, -1), -1);
  assert.equal(scoreAfterToggle(7, null, 1), 8);
  assert.equal(scoreAfterToggle(7, 1, 1), 6);
  assert.equal(scoreAfterToggle(7, -1, -1), 8);
  assert.equal(scoreAfterToggle(7, 1, -1), 5);
  assert.equal(scoreAfterToggle(-3, -1, 1), -1);
  assert.equal(scoreAfterToggle(-3, null, -1), -4);
  assert.equal(scoreAfterToggle(-3, -1, -1), -2);
});

// --- Almacenamiento ---

const TOKEN_A = `${'a'.repeat(43)}.${'b'.repeat(43)}`;
const TOKEN_B = `${'c'.repeat(43)}.${'d'.repeat(43)}`;

const fakeStorage = () => {
  const data = new Map();
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
};

const throwingStorage = () => ({
  getItem() {
    throw new Error('bloqueado');
  },
  setItem() {
    throw new Error('bloqueado');
  },
  removeItem() {
    throw new Error('bloqueado');
  },
});

test('token y votos usan claves versionadas y vuelven intactos', () => {
  assert.equal(TOKEN_KEY, 'onebemore:token:v1');
  assert.equal(VOTES_KEY, 'onebemore:votes:v1');

  const backend = fakeStorage();
  const storage = createCommentStorage(backend);
  storage.setToken(TOKEN_A);
  assert.equal(storage.getToken(), TOKEN_A);
  assert.equal(backend.data.get(TOKEN_KEY), TOKEN_A);

  storage.setVote('comentario-1', 1);
  storage.setVote('comentario-2', -1);
  assert.equal(storage.getVote('comentario-1'), 1);
  assert.equal(storage.getVote('comentario-2'), -1);
  storage.setVote('comentario-1', null);
  assert.equal(storage.getVote('comentario-1'), null);
});

test('el token se lee fresco y la última escritura gana entre pestañas', () => {
  const backend = fakeStorage();
  const storage = createCommentStorage(backend);
  storage.setToken(TOKEN_A);
  backend.data.set(TOKEN_KEY, TOKEN_B);
  assert.equal(storage.getToken(), TOKEN_B);
  storage.setToken(TOKEN_A);
  assert.equal(storage.getToken(), TOKEN_A);
});

test('un token con formato inválido o corrupto se borra', () => {
  const backend = fakeStorage();
  const storage = createCommentStorage(backend);
  storage.setToken('no-es-un-token');
  assert.equal(storage.getToken(), null);
  assert.equal(backend.data.has(TOKEN_KEY), false);

  backend.data.set(TOKEN_KEY, `${'a'.repeat(150)}.${'b'.repeat(150)}`);
  assert.equal(storage.getToken(), null);
  assert.equal(backend.data.has(TOKEN_KEY), false);

  backend.data.set(TOKEN_KEY, 'basura');
  assert.equal(storage.getToken(), null);
  assert.equal(backend.data.has(TOKEN_KEY), false);
});

test('los votos corruptos se ignoran y un JSON roto no rompe la interfaz', () => {
  const backend = fakeStorage();
  const storage = createCommentStorage(backend);
  backend.data.set(VOTES_KEY, '{no es json');
  assert.deepEqual({ ...storage.getVotes() }, {});
  assert.equal(backend.data.has(VOTES_KEY), false);

  backend.data.set(VOTES_KEY, JSON.stringify({ bien: 1, mal: 2, texto: '1', negativo: -1 }));
  assert.deepEqual({ ...storage.getVotes() }, { bien: 1, negativo: -1 });

  backend.data.set(VOTES_KEY, JSON.stringify([1, -1]));
  assert.deepEqual({ ...storage.getVotes() }, {});
});

test('un id __proto__ queda aislado del prototipo', () => {
  const backend = fakeStorage();
  const storage = createCommentStorage(backend);
  storage.setVote('__proto__', 1);
  storage.setVote('constructor', -1);
  assert.equal(storage.getVote('__proto__'), 1);
  assert.equal(storage.getVote('constructor'), -1);
  assert.equal(Object.getPrototypeOf(storage.getVotes()), null);
  assert.equal({}.polluted, undefined);
});

test('si el almacenamiento lanza, se sigue con la memoria de la sesión', () => {
  const storage = createCommentStorage(throwingStorage());
  assert.doesNotThrow(() => storage.setToken(TOKEN_A));
  assert.equal(storage.getToken(), TOKEN_A);
  storage.setVote('comentario-1', 1);
  assert.equal(storage.getVote('comentario-1'), 1);
  storage.setToken('invalido');
  assert.equal(storage.getToken(), null);
  storage.setVote('comentario-1', null);
  assert.equal(storage.getVote('comentario-1'), null);
});

// --- Sitekey de Turnstile ---

test('en desarrollo sin variable se usa la sitekey de prueba', () => {
  const result = resolveTurnstileSiteKey({ configured: undefined, isDev: true });
  assert.equal(result.sitekey, TEST_SITE_KEY);
});

test('en producción no hay valor por defecto ni se aceptan claves de prueba', () => {
  const missing = resolveTurnstileSiteKey({ configured: '', isDev: false });
  assert.equal(missing.sitekey, undefined);
  assert.equal(missing.reason, 'missing');

  for (const key of ['1x00000000000000000000AA', '2x00000000000000000000AB', '3x00000000000000000000FF']) {
    const result = resolveTurnstileSiteKey({ configured: key, isDev: false });
    assert.equal(result.sitekey, undefined, key);
    assert.equal(result.reason, 'test-key-in-production', key);
  }
});

test('una sitekey configurada se recorta y la de prueba vale en desarrollo', () => {
  assert.equal(resolveTurnstileSiteKey({ configured: '  0x4AAAAAAA  ', isDev: false }).sitekey, '0x4AAAAAAA');
  assert.equal(resolveTurnstileSiteKey({ configured: '1x00000000000000000000AA', isDev: true }).sitekey, '1x00000000000000000000AA');
  assert.equal(resolveTurnstileSiteKey({ configured: '   ', isDev: true }).sitekey, TEST_SITE_KEY);
});

test('el script se carga en modo explícito y el tamaño depende del hueco', () => {
  assert.match(TURNSTILE_SCRIPT_URL, /render=explicit/);
  assert.equal(turnstileSize(300), 'flexible');
  assert.equal(turnstileSize(299), 'compact');
});

test('la configuración de Turnstile no lee globales de Astro', async () => {
  const source = await readFile('src/lib/comments/ui/turnstile-config.ts', 'utf8');
  assert.doesNotMatch(source, /astro:env|import\.meta/);
});

// --- Búsqueda de comentarios ---

const comment = (id, replies = [], extra = {}) => ({
  id,
  alias: 'Ana',
  body: `Cuerpo de ${id}`,
  removed: false,
  locked: false,
  canReply: true,
  score: 0,
  createdAt: '2026-11-08T12:00:00Z',
  mine: false,
  depth: 0,
  indent: 0,
  replies,
  ...extra,
});

test('encuentra un comentario en la raíz y en ramas profundas', () => {
  const deep = comment('nieto', [comment('bisnieto')]);
  const tree = [comment('raiz', [comment('hijo', [deep])]), comment('otra-raiz')];
  assert.equal(findCommentById(tree, 'raiz')?.id, 'raiz');
  assert.equal(findCommentById(tree, 'hijo')?.id, 'hijo');
  assert.equal(findCommentById(tree, 'nieto')?.id, 'nieto');
  assert.equal(findCommentById(tree, 'bisnieto')?.id, 'bisnieto');
  assert.equal(findCommentById(tree, 'otra-raiz')?.id, 'otra-raiz');
});

test('no se inventa un comentario inexistente ni se deja engañar por repetidos', () => {
  const first = comment('repetido', [], { body: 'primero' });
  const second = comment('repetido', [], { body: 'segundo' });
  const tree = [comment('raiz', [first, second])];
  assert.equal(findCommentById(tree, 'no-existe'), null);
  assert.equal(findCommentById([], 'repetido'), null);
  assert.equal(findCommentById(tree, 'repetido')?.body, 'primero');
});

// --- Guarda estática: HTML de lector nunca interpretado ---

test('los scripts de la interfaz no interpretan HTML', async () => {
  const files = [
    'src/scripts/comments.ts',
    'src/scripts/comments-view.ts',
    'src/scripts/turnstile-client.ts',
    'src/components/Comments.astro',
  ];
  const forbidden = ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'set:html'];
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    for (const piece of forbidden) assert.equal(source.includes(piece), false, `${file} contiene ${piece}`);
  }
});

// --- Guardas de la corrección de respuestas, sangría y alias ---

test('la sangría se aplica solo a hijos de padres data-indent 0-2', async () => {
  const css = await readFile('src/styles/comments.css', 'utf8');
  const start = css.indexOf('.comment[data-indent=');
  const end = css.indexOf('/* Formularios */', start);
  assert.ok(start !== -1 && end !== -1, 'no hay bloque de sangría');
  const block = css.slice(start, end);
  assert.match(block, /\.comment\[data-indent='0'\] > \.comment__replies/);
  assert.match(block, /\.comment\[data-indent='1'\] > \.comment__replies/);
  assert.match(block, /\.comment\[data-indent='2'\] > \.comment__replies/);
  assert.doesNotMatch(block, /data-indent='3'/, 'el selector de sangría no puede usar data-indent=\'3\' como padre');
});

test('ningún campo lleva maxlength: los topes los valida el servidor y se avisa con el contador', async () => {
  for (const file of ['src/components/Comments.astro', 'src/scripts/comments-view.ts']) {
    assert.doesNotMatch(await readFile(file, 'utf8'), /maxlength/i, `${file} no debe limitar los campos`);
  }
  assert.match(await readFile('src/scripts/comments.ts', 'utf8'), /COPY\.counter\(length, LIMITS\.bodyMax\)/);
});

test('el finally de submitReply limpia el busy del formulario sin condición', async () => {
  const source = await readFile('src/scripts/comments.ts', 'utf8');
  const start = source.indexOf('const submitReply');
  const end = source.indexOf('\n  // --- Eventos ---', start);
  assert.ok(start !== -1 && end !== -1, 'no hay submitReply');
  const body = source.slice(start, end);
  assert.match(body, /setFormBusy\(form, false\);/, 'el finally debe limpiar el busy del formulario capturado');
  assert.doesNotMatch(body, /if \(reply\?\.commentId === commentId\) setFormBusy/, 'el finally no puede ser condicional');
});

test('closeReply deja el submit del formulario de respuesta en su estado normal', async () => {
  const source = await readFile('src/scripts/comments.ts', 'utf8');
  const start = source.indexOf('const closeReply');
  const end = source.indexOf('\n  const ensureReplyWidget', start);
  assert.ok(start !== -1 && end !== -1, 'no hay closeReply');
  const body = source.slice(start, end);
  assert.match(body, /setFormBusy\(node\.replyForm, false\);/, 'closeReply debe limpiar el busy del formulario de respuesta');
});

// --- Lógica pura de busy del formulario (sin DOM) ---

test('el texto del submit del formulario depende del estado de busy y el tipo', () => {
  assert.equal(submitTextFor('comment', false), COPY.submit);
  assert.equal(submitTextFor('comment', true), COPY.sending);
  assert.equal(submitTextFor('reply', false), COPY.reply);
  assert.equal(submitTextFor('reply', true), COPY.sending);
});

test('cada tipo de artículo invita a comentar con su propia pregunta', () => {
  const prompts = POST_TYPE_KEYS.map((key) => POST_TYPES[key].prompt);
  assert.equal(new Set(prompts).size, POST_TYPE_KEYS.length);
  for (const key of POST_TYPE_KEYS) {
    assert.match(POST_TYPES[key].prompt, /^¿.+\?$/);
    assert.ok(POST_TYPES[key].hint.length > 0);
  }
});

test('la sección va plegada y sin JavaScript se puede abrir', async () => {
  const source = await readFile('src/components/Comments.astro', 'utf8');
  assert.match(source, /<details class="talk" data-talk>/);
  // Un import estático descargaría el hilo con cada artículo.
  assert.doesNotMatch(source, /from '\.\.\/scripts\/comments'/);
  assert.match(source, /await import\('\.\.\/scripts\/comments'\)/);
  assert.match(source, /<summary[\s\S]*\{prompt\}[\s\S]*<\/summary>/);
  assert.match(source, /<noscript>[\s\S]*<\/noscript>\s*<\/div>\s*<\/details>/);
});

// Doble mínimo de un <details>: abrirlo por código también lanza «toggle».
const fakeDetails = (open = false) => {
  const listeners = [];
  return {
    get open() {
      return open;
    },
    set open(value) {
      if (value === open) return;
      open = value;
      for (const listener of listeners) listener();
    },
    addEventListener: (type, listener) => type === 'toggle' && listeners.push(listener),
  };
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test('los comentarios no se cargan hasta abrir la sección, y solo una vez', async () => {
  const details = fakeDetails();
  let loads = 0;
  openOnDemand(details, { hash: '', load: async () => void (loads += 1), onError: () => assert.fail() });
  await flush();
  assert.equal(loads, 0);
  details.open = true;
  details.open = false;
  details.open = true;
  await flush();
  assert.equal(loads, 1);
});

test('un enlace a #comentarios abre la sección', async () => {
  const details = fakeDetails();
  let loads = 0;
  openOnDemand(details, { hash: '#comentarios', load: async () => void (loads += 1), onError: () => assert.fail() });
  await flush();
  assert.equal(details.open, true);
  assert.equal(loads, 1);
});

test('una sección que ya estaba abierta carga sin esperar otro clic', async () => {
  let loads = 0;
  openOnDemand(fakeDetails(true), { hash: '', load: async () => void (loads += 1), onError: () => assert.fail() });
  await flush();
  assert.equal(loads, 1);
});

test('si la carga falla, avisa y al volver a abrir lo intenta de nuevo', async () => {
  const details = fakeDetails();
  let loads = 0;
  let errors = 0;
  const load = async () => {
    loads += 1;
    if (loads === 1) throw new Error('red');
  };
  openOnDemand(details, { hash: '', load, onError: () => (errors += 1) });
  details.open = true;
  await flush();
  assert.equal(errors, 1);
  details.open = false;
  details.open = true;
  await flush();
  assert.equal(loads, 2);
  assert.equal(errors, 1);
});

test('el recuento incluye respuestas y deja fuera los retirados', () => {
  const comment = (removed, replies = []) => ({ removed, replies });
  assert.equal(countComments([]), 0);
  assert.equal(countComments([comment(false, [comment(true, [comment(false)])]), comment(false)]), 3);
});
