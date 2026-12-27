import { actions, isActionError } from 'astro:actions';
import { TURNSTILE_SITE_KEY } from 'astro:env/client';
import { charLength, cleanText } from '../lib/comments/text.ts';
import { LIMITS, type PublicComment, type VoteValue } from '../lib/comments/types.ts';
import { validateDraft } from '../lib/comments/validate.ts';
import { countComments } from '../lib/comments/ui/count.ts';
import { findCommentById } from '../lib/comments/ui/find-comment.ts';
import { createIdentity } from '../lib/comments/ui/identity.ts';
import { COPY, messageFor, UNAVAILABLE_TEXT } from '../lib/comments/ui/messages.ts';
import { createCommentStorage } from '../lib/comments/ui/storage.ts';
import { resolveTurnstileSiteKey } from '../lib/comments/ui/turnstile-config.ts';
import { nextVote, scoreAfterVote } from '../lib/comments/ui/votes.ts';
import {
  paintSignature,
  renderThread,
  setCommentBusy,
  submitTextFor,
  updateVoteState,
  type CommentNodeView,
  type FormView,
  type ReplyFormView,
  type ThreadView,
} from './comments-view';
import { createVerifier } from './turnstile-client';

// Controlador del hilo. Toda la verdad (comentarios, votos propios y alias) llega del
// servidor; aquí solo se recuerda el token. El HTML de lector nunca se interpreta.

type Outcome = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

const recordOf = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;

// Una sola forma para los tres fallos posibles: la red, la acción y las reglas del dominio.
const run = async (task: () => Promise<{ data: unknown; error: unknown }>): Promise<Outcome> => {
  try {
    const { data, error } = await task();
    if (error !== undefined) return { ok: false, error: isActionError(error) ? error.code : 'SERVICE_UNAVAILABLE' };
    const record = recordOf(data);
    if (record?.ok === true) return { ok: true, data: record };
    return { ok: false, error: typeof record?.error === 'string' ? record.error : 'SERVICE_UNAVAILABLE' };
  } catch {
    return { ok: false, error: 'SERVICE_UNAVAILABLE' };
  }
};

// Caracteres que faltan para el tope cuando aparece el contador.
const COUNTER_MARGIN = 200;

// Adónde va el foco cuando el hilo se vuelve a pintar.
type FocusTarget = { commentId?: string | null };

const clearInvalid = (parts: FormView) => {
  parts.body.removeAttribute('aria-invalid');
  parts.alias.removeAttribute('aria-invalid');
};

export const resolveSiteKey = () =>
  resolveTurnstileSiteKey({ configured: TURNSTILE_SITE_KEY, isDev: import.meta.env.DEV });

export const initComments = () => {
  const root = document.querySelector<HTMLElement>('[data-comments]');
  if (!root) return;

  const postSlug = root.dataset.postSlug ?? '';
  const list = root.querySelector<HTMLOListElement>('[data-list]');
  const state = root.querySelector<HTMLElement>('[data-state]');
  const retry = root.querySelector<HTMLButtonElement>('[data-retry]');
  const notice = root.querySelector<HTMLElement>('[data-notice]');
  const verifyNote = root.querySelector<HTMLElement>('[data-verify]');
  const formEl = root.querySelector<HTMLFormElement>('[data-form]');
  const alias = formEl?.querySelector<HTMLInputElement>('[data-alias]');
  const aliasField = formEl?.querySelector<HTMLElement>('[data-alias-field]');
  const signature = formEl?.querySelector<HTMLElement>('[data-signature]');
  const body = formEl?.querySelector<HTMLTextAreaElement>('[data-body]');
  const trap = formEl?.querySelector<HTMLInputElement>('[data-trap]');
  const counter = formEl?.querySelector<HTMLElement>('[data-counter]');
  const formStatus = formEl?.querySelector<HTMLElement>('[data-status]');
  const submit = formEl?.querySelector<HTMLButtonElement>('[data-submit]');
  const formMore = formEl?.querySelector<HTMLElement>('[data-form-more]');
  const count = root.querySelector<HTMLElement>('[data-count]');
  if (
    !postSlug ||
    !list ||
    !state ||
    !retry ||
    !notice ||
    !verifyNote ||
    !formEl ||
    !alias ||
    !aliasField ||
    !signature ||
    !body ||
    !trap ||
    !counter ||
    !formStatus ||
    !submit ||
    !formMore ||
    !count
  ) {
    return;
  }

  const resolution = resolveSiteKey();
  if (!resolution.sitekey) {
    if (resolution.reason === 'test-key-in-production') {
      console.warn('[comments] TURNSTILE_SITE_KEY es una clave de prueba en producción; quedan desactivados');
    }
    state.textContent = UNAVAILABLE_TEXT;
    state.hidden = false;
    retry.hidden = true;
    formEl.hidden = true;
    return;
  }

  const verifier = createVerifier(verifyNote, resolution.sitekey);
  const storage = createCommentStorage();
  const identity = createIdentity(storage);
  const mainForm: FormView = {
    kind: 'comment',
    form: formEl,
    status: formStatus,
    body,
    alias,
    aliasField,
    signature,
    counter,
    submit,
  };

  let generation = 0;
  let commentsNow: PublicComment[] = [];
  let myAlias: string | null = null;
  let view: ThreadView | null = null;
  // Id del comentario con la respuesta abierta: solo una a la vez.
  let replyingTo: string | null = null;
  // Comentarios con un voto o un borrado en curso.
  const busy = new Set<string>();

  const token = () => storage.getToken() ?? undefined;
  const nodeOf = (commentId: string | null | undefined) => (commentId ? view?.nodes.get(commentId) : undefined);

  const announce = (text: string) => {
    notice.textContent = text;
    notice.hidden = false;
  };

  // El motivo se escribe junto a lo que falló: arriba del hilo podría quedar fuera de la pantalla.
  const noteOn = (node: CommentNodeView, text: string) => {
    node.note.textContent = text;
  };

  const showStatus = (text: string, retryable: boolean) => {
    state.textContent = text;
    state.hidden = false;
    retry.hidden = !retryable;
  };

  const hideStatus = () => {
    state.hidden = true;
    retry.hidden = true;
  };

  const updateCounter = (parts: FormView) => {
    const length = charLength(cleanText(parts.body.value));
    parts.counter.textContent = COPY.counter(length, LIMITS.bodyMax);
    // Solo importa cerca del tope; antes es ruido.
    parts.counter.hidden = length < LIMITS.bodyMax - COUNTER_MARGIN;
  };

  // Al corregir un campo, su error deja de ser cierto.
  const onFormInput = (parts: FormView, field: EventTarget | null) => {
    updateCounter(parts);
    if (!(field instanceof HTMLElement) || !field.hasAttribute('aria-invalid')) return;
    clearInvalid(parts);
    parts.status.textContent = '';
  };

  const showFormError = (parts: FormView, code: string) => {
    parts.status.textContent = messageFor(code);
    clearInvalid(parts);

    let target: HTMLElement = parts.submit;
    if (code === 'body-too-short' || code === 'body-too-long' || code === 'invalid-input' || code === 'BAD_REQUEST') {
      target = parts.body;
    } else if (code === 'alias-too-long' || code === 'alias-reserved') {
      target = parts.alias;
    }
    if (target !== parts.submit) target.setAttribute('aria-invalid', 'true');
    target.focus();
  };

  const setFormBusy = (parts: FormView, isBusy: boolean) => {
    parts.form.setAttribute('aria-busy', String(isBusy));
    parts.submit.setAttribute('aria-disabled', String(isBusy));
    parts.submit.textContent = submitTextFor(parts.kind, isBusy);
  };

  const resetForm = (parts: FormView) => {
    parts.body.value = '';
    parts.alias.value = '';
    parts.status.textContent = '';
    clearInvalid(parts);
    updateCounter(parts);
  };

  // --- Respuestas ---

  // Cerrar no borra lo escrito; cancelar, sí.
  const closeReply = ({ focusToggle = false, discard = false } = {}) => {
    const node = nodeOf(replyingTo);
    replyingTo = null;
    if (!node?.replyForm) return;
    node.replyForm.form.hidden = true;
    node.replyToggle?.setAttribute('aria-expanded', 'false');
    if (discard) resetForm(node.replyForm);
    if (focusToggle) node.replyToggle?.focus();
  };

  const openReply = (node: CommentNodeView, { focus }: { focus: boolean }) => {
    if (!node.replyForm) return;
    closeReply();
    replyingTo = node.id;
    node.replyForm.form.hidden = false;
    node.replyToggle?.setAttribute('aria-expanded', 'true');
    if (focus) node.replyForm.body.focus();
    verifier.warm();
  };

  // --- Enviar un comentario o una respuesta ---

  const send = async (parts: FormView, parentId: string | null) => {
    if (parts.form.getAttribute('aria-busy') === 'true') return;
    const checked = validateDraft({
      postSlug,
      parentId,
      alias: myAlias ? '' : parts.alias.value,
      body: parts.body.value,
      honeypot: parts.kind === 'comment' ? trap.value : '',
      token: token(),
    });
    if (!checked.ok) return showFormError(parts, checked.error);

    parts.status.textContent = '';
    setFormBusy(parts, true);
    try {
      const outcome = await identity.claim(async (): Promise<Outcome> => {
        const challenge = await verifier.verify();
        if (!challenge.ok) return challenge;
        const posted = await run(() =>
          actions.comments.post({
            postSlug,
            parentId,
            alias: checked.value.alias,
            body: checked.value.body,
            website: checked.value.honeypot,
            token: token(),
            challenge: challenge.token,
          }),
        );
        if (posted.ok && typeof posted.data.token === 'string') storage.setToken(posted.data.token);
        return posted;
      });
      if (!outcome.ok) return showFormError(parts, outcome.error);

      const { data } = outcome;
      resetForm(parts);
      if (parentId === null) trap.value = '';
      else closeReply({ focusToggle: true });

      if (data.status === 'quarantined') {
        announce(parentId === null ? COPY.quarantined : COPY.replyQuarantined);
        return;
      }
      announce(parentId === null ? COPY.published : COPY.replyPublished);
      await reloadThread({ commentId: typeof data.id === 'string' ? data.id : null });
    } finally {
      setFormBusy(parts, false);
    }
  };

  // --- Votar ---

  // El primer voto de un dispositivo pide su token; los siguientes van directos.
  const requestToken = async (): Promise<string | null> => {
    const challenge = await verifier.verify();
    if (!challenge.ok) return challenge.error;
    const outcome = await run(() => actions.comments.readerToken({ challenge: challenge.token }));
    if (!outcome.ok) return outcome.error;
    if (typeof outcome.data.token === 'string') storage.setToken(outcome.data.token);
    return null;
  };

  const sendVote = async (commentId: string, value: VoteValue): Promise<Outcome> => {
    const error = await identity.ensure(requestToken);
    if (error) return { ok: false, error };
    const used = token();
    const outcome = await run(() => actions.comments.vote({ commentId, value, token: used }));
    if (!outcome.ok && outcome.error === 'no-token') identity.discard(used);
    return outcome;
  };

  const release = (node: CommentNodeView) => {
    busy.delete(node.id);
    setCommentBusy(nodeOf(node.id) ?? node, false);
  };

  const castVote = async (node: CommentNodeView, comment: PublicComment, pressed: 1 | -1) => {
    if (busy.has(comment.id)) return;
    busy.add(comment.id);
    setCommentBusy(node, true);

    const before = { score: comment.score, myVote: comment.myVote };
    const value = nextVote(comment.myVote, pressed);
    noteOn(node, '');
    updateVoteState(node, scoreAfterVote(before.score, before.myVote, value), value);

    try {
      let outcome = await sendVote(comment.id, value);
      if (!outcome.ok && outcome.error === 'no-token') {
        // El token guardado ya no vale (por ejemplo, cambió el secreto): se pide otro, una vez.
        outcome = await sendVote(comment.id, value);
      }
      // El hilo pudo pintarse de nuevo mientras tanto: el resultado va a lo que se ve ahora.
      const shown = findCommentById(commentsNow, comment.id) ?? comment;
      const shownNode = nodeOf(comment.id) ?? node;
      if (outcome.ok) {
        shown.myVote = value;
        shown.score = typeof outcome.data.score === 'number' ? outcome.data.score : before.score;
      } else {
        noteOn(shownNode, messageFor(outcome.error));
      }
      updateVoteState(shownNode, shown.score, shown.myVote);
    } finally {
      release(node);
    }
  };

  // --- Borrar ---

  const toggleDeleteConfirm = (node: CommentNodeView, open: boolean) => {
    if (!node.deleteConfirm) return;
    node.deleteConfirm.panel.hidden = !open;
    node.deleteButton?.setAttribute('aria-expanded', String(open));
    (open ? node.deleteConfirm.cancel : node.deleteButton)?.focus();
  };

  const deleteComment = async (node: CommentNodeView) => {
    if (busy.has(node.id)) return;
    busy.add(node.id);
    toggleDeleteConfirm(node, false);
    setCommentBusy(node, true);
    try {
      const outcome = await run(() => actions.comments.remove({ commentId: node.id, token: token() }));
      if (!outcome.ok) return noteOn(nodeOf(node.id) ?? node, messageFor(outcome.error));
      announce(COPY.deleted);
      node.item.classList.add('is-leaving');
      await Promise.allSettled(node.item.getAnimations().map((animation) => animation.finished));
      await reloadThread({ commentId: node.id });
      node.item.classList.remove('is-leaving');
    } finally {
      release(node);
    }
  };

  // --- Pintar el hilo ---

  // Lo escrito en respuestas sin enviar pasa al hilo nuevo, y la abierta sigue abierta.
  const keepDrafts = (old: ThreadView, next: ThreadView) => {
    for (const [commentId, { replyForm }] of old.nodes) {
      const target = next.nodes.get(commentId)?.replyForm;
      if (!replyForm || !target) continue;
      target.body.value = replyForm.body.value;
      target.alias.value = replyForm.alias.value;
      updateCounter(target);
    }
  };

  const applyThread = (data: Record<string, unknown>) => {
    const old = view;
    const open = replyingTo;
    replyingTo = null;
    commentsNow = data.comments as PublicComment[];
    myAlias = typeof data.alias === 'string' ? data.alias : null;

    view = renderThread(list, commentsNow, { alias: myAlias });
    if (old) keepDrafts(old, view);
    for (const id of busy) {
      const node = nodeOf(id);
      if (node) setCommentBusy(node, true);
    }
    paintSignature(mainForm, myAlias);
    const reopened = nodeOf(open);
    if (reopened) openReply(reopened, { focus: false });

    root.removeAttribute('aria-busy');
    if (commentsNow.length === 0) showStatus(COPY.empty, false);
    else hideStatus();
    const total = countComments(commentsNow);
    count.textContent = COPY.count(total);
    count.hidden = total === 0;
    formEl.hidden = false;
  };

  const fetchThread = async (): Promise<Outcome | null> => {
    const current = ++generation;
    const outcome = await run(() => actions.comments.list({ postSlug, token: token() }));
    if (current !== generation) return null;
    if (outcome.ok && !Array.isArray(outcome.data.comments)) return { ok: false, error: 'SERVICE_UNAVAILABLE' };
    return outcome;
  };

  const reloadThread = async ({ commentId }: FocusTarget) => {
    const outcome = await fetchThread();
    if (!outcome) return;
    if (outcome.ok) applyThread(outcome.data);
    const node = nodeOf(commentId);
    if (node) {
      node.item.classList.add('is-new');
      node.item.focus();
    } else if (list.children.length > 0) list.focus();
    else body.focus();
  };

  // Al reintentar, el botón pulsado desaparece y el foco necesita destino; al abrir, se queda donde está.
  const loadInitial = async ({ moveFocus = false } = {}) => {
    showStatus(COPY.loading, false);
    formEl.hidden = true;
    root.setAttribute('aria-busy', 'true');

    const outcome = await fetchThread();
    if (!outcome) return;
    if (!outcome.ok) {
      root.removeAttribute('aria-busy');
      showStatus(UNAVAILABLE_TEXT, outcome.error !== 'invalid-post');
      if (moveFocus) (retry.hidden ? state : retry).focus();
      return;
    }
    applyThread(outcome.data);
    if (moveFocus) body.focus();
  };

  // --- Eventos ---

  const nodeAt = (target: EventTarget | null) =>
    target instanceof Element ? nodeOf(target.closest<HTMLElement>('.comment')?.dataset.commentId) : undefined;

  retry.addEventListener('click', () => void loadInitial({ moveFocus: true }));

  formEl.addEventListener('submit', (event) => {
    event.preventDefault();
    void send(mainForm, null);
  });
  formEl.addEventListener('input', (event) => onFormInput(mainForm, event.target));
  formEl.addEventListener(
    'focusin',
    () => {
      formMore.hidden = false;
      verifier.warm();
    },
    { once: true },
  );

  // Los formularios de respuesta viven dentro del hilo: sus eventos se atienden en la lista.
  list.addEventListener('input', (event) => {
    const form: ReplyFormView | null | undefined = nodeAt(event.target)?.replyForm;
    if (form) onFormInput(form, event.target);
  });
  list.addEventListener('submit', (event) => {
    event.preventDefault();
    const node = nodeAt(event.target);
    if (node?.replyForm) void send(node.replyForm, node.id);
  });

  list.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest<HTMLElement>('[data-action]');
    const node = nodeAt(control);
    if (!control || !node) return;

    switch (control.dataset.action) {
      case 'vote': {
        const comment = findCommentById(commentsNow, node.id);
        const pressed = Number(control.dataset.vote);
        if (comment && (pressed === 1 || pressed === -1)) void castVote(node, comment, pressed);
        return;
      }
      case 'reply':
        if (replyingTo === node.id) closeReply({ focusToggle: true });
        else openReply(node, { focus: true });
        return;
      case 'reply-cancel':
        return closeReply({ focusToggle: true, discard: true });
      case 'delete':
        return toggleDeleteConfirm(node, node.deleteConfirm?.panel.hidden === true);
      case 'delete-cancel':
        return toggleDeleteConfirm(node, false);
      case 'delete-confirm':
        return void deleteComment(node);
    }
  });

  list.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !(event.target instanceof Element)) return;
    const node = nodeAt(event.target);
    if (event.target.closest('.comment__reply')) closeReply({ focusToggle: true });
    else if (node?.deleteConfirm && !node.deleteConfirm.panel.hidden) toggleDeleteConfirm(node, false);
    else return;
    event.preventDefault();
  });

  void loadInitial();
};
