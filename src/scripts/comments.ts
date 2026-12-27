import { actions, isActionError } from 'astro:actions';
import { TURNSTILE_SITE_KEY } from 'astro:env/client';
import { charLength, cleanText } from '../lib/comments/text.ts';
import { LIMITS, type PublicComment } from '../lib/comments/types.ts';
import { validateDraft } from '../lib/comments/validate.ts';
import { countComments } from '../lib/comments/ui/count.ts';
import { findCommentById } from '../lib/comments/ui/find-comment.ts';
import { COPY, messageFor, UNAVAILABLE_TEXT } from '../lib/comments/ui/messages.ts';
import { createCommentStorage } from '../lib/comments/ui/storage.ts';
import { resolveTurnstileSiteKey } from '../lib/comments/ui/turnstile-config.ts';
import { scoreAfterToggle, toggleVoteHint, type VoteValue } from '../lib/comments/ui/votes.ts';
import {
  renderThread,
  setCommentBusy,
  submitTextFor,
  updateVoteState,
  type CommentNodeView,
  type FormView,
  type ReplyFormView,
  type ThreadView,
} from './comments-view';
import { loadTurnstile, renderTurnstile, type TurnstileHandle } from './turnstile-client';

// Controlador del hilo. Toda la verdad del servidor llega por `list`; lo local
// (token y pista de votos) solo ayuda a pintar. El HTML de lector nunca se interpreta.

type OkOutcome = { ok: true; data: unknown };
type ErrOutcome = { ok: false; code: string | null };
type Outcome = OkOutcome | ErrOutcome;

const recordOf = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;

const unwrap = (result: { data: unknown; error: unknown }): Outcome => {
  if (result.error !== undefined) {
    return { ok: false, code: isActionError(result.error) ? result.error.code : 'SERVICE_UNAVAILABLE' };
  }
  return { ok: true, data: result.data };
};

// Una promesa rechazada (red) es infraestructura caída, igual que un ActionError.
const run = async (task: () => Promise<{ data: unknown; error: unknown }>): Promise<Outcome> => {
  try {
    return unwrap(await task());
  } catch {
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
};

const domainError = (outcome: Outcome): string | null => {
  if (!outcome.ok) return outcome.code ?? 'SERVICE_UNAVAILABLE';
  const data = recordOf(outcome.data);
  if (data && data.ok === false) return typeof data.error === 'string' ? data.error : 'SERVICE_UNAVAILABLE';
  return null;
};

const listFrom = (outcome: Outcome): PublicComment[] | null => {
  if (!outcome.ok) return null;
  const data = recordOf(outcome.data);
  return data && data.ok === true && Array.isArray(data.comments) ? (data.comments as PublicComment[]) : null;
};

// Caracteres que faltan para el tope cuando aparece el contador.
const COUNTER_MARGIN = 200;

interface ReplyDraft {
  commentId: string;
  body: string;
  alias: string;
  start: number;
  end: number;
}

interface ReplySession {
  commentId: string;
  handle: TurnstileHandle | null;
}

interface PanelSession {
  commentId: string;
  value: VoteValue;
  retried: boolean;
  generation: number;
  handle: TurnstileHandle | null;
  busy: boolean;
}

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
  const formEl = root.querySelector<HTMLFormElement>('[data-form]');
  const alias = formEl?.querySelector<HTMLInputElement>('[data-alias]');
  const body = formEl?.querySelector<HTMLTextAreaElement>('[data-body]');
  const trap = formEl?.querySelector<HTMLInputElement>('[data-trap]');
  const counter = formEl?.querySelector<HTMLElement>('[data-counter]');
  const formStatus = formEl?.querySelector<HTMLElement>('[data-status]');
  const formTurnstile = formEl?.querySelector<HTMLDivElement>('[data-turnstile]');
  const submit = formEl?.querySelector<HTMLButtonElement>('[data-submit]');
  const formMore = formEl?.querySelector<HTMLElement>('[data-form-more]');
  const count = root.querySelector<HTMLElement>('[data-count]');
  if (
    !postSlug ||
    !list ||
    !state ||
    !retry ||
    !notice ||
    !formEl ||
    !alias ||
    !body ||
    !trap ||
    !counter ||
    !formStatus ||
    !formTurnstile ||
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
  const sitekey: string = resolution.sitekey;

  const storage = createCommentStorage();
  const mainForm: FormView = {
    kind: 'comment',
    form: formEl,
    status: formStatus as HTMLParagraphElement,
    body,
    alias,
    counter: counter as HTMLParagraphElement,
    turnstile: formTurnstile,
    submit,
    cancel: null,
  };

  let generation = 0;
  let commentsNow: PublicComment[] = [];
  let view: ThreadView | null = null;
  let mainWidget: TurnstileHandle | null = null;
  let mainWidgetLoading: Promise<TurnstileHandle | null> | null = null;
  let submitting = false;
  let submitLocked = false;
  let reply: ReplySession | null = null;
  let panel: PanelSession | null = null;
  let panelGeneration = 0;
  const drafts = new Map<string, ReplyDraft>();
  const voteBusy = new Set<string>();
  const deleteBusy = new Set<string>();

  const announce = (text: string) => {
    notice.textContent = text;
    notice.hidden = false;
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

  const saveIssuedToken = (outcome: Outcome) => {
    if (!outcome.ok) return;
    const data = recordOf(outcome.data);
    if (data && typeof data.token === 'string') storage.setToken(data.token);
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

  const showFormError = (parts: FormView, code: string, options: { focus?: boolean } = {}) => {
    parts.status.textContent = messageFor(code);
    clearInvalid(parts);

    let target: HTMLElement = parts.status;
    if (code === 'body-too-short' || code === 'body-too-long' || code === 'invalid-input' || code === 'BAD_REQUEST') {
      parts.body.setAttribute('aria-invalid', 'true');
      target = parts.body;
    } else if (code === 'alias-too-long' || code === 'alias-reserved') {
      parts.alias.setAttribute('aria-invalid', 'true');
      target = parts.alias;
    } else if (code === 'challenge-failed' || code === 'missing-challenge' || code === 'turnstile-unavailable') {
      // Sin widget montado no hay dónde llevar el foco: se usa el botón de envío.
      target = parts.turnstile.childElementCount > 0 ? parts.turnstile : parts.submit;
    }
    if (options.focus !== false) target.focus();
  };

  const setFormBusy = (parts: FormView, busy: boolean) => {
    if (busy) {
      parts.form.setAttribute('aria-busy', 'true');
      parts.submit.setAttribute('aria-disabled', 'true');
    } else {
      parts.form.removeAttribute('aria-busy');
      parts.submit.removeAttribute('aria-disabled');
    }
    parts.submit.textContent = submitTextFor(parts.kind, busy);
  };

  const resetForm = (parts: FormView) => {
    parts.body.value = '';
    parts.alias.value = '';
    parts.status.textContent = '';
    clearInvalid(parts);
    updateCounter(parts);
    if (parts.kind === 'comment') trap.value = '';
  };

  const lockSubmit = () => {
    submitLocked = true;
    setFormBusy(mainForm, false);
    submit.setAttribute('aria-disabled', 'true');
  };

  const destroyOverlays = () => {
    reply?.handle?.destroy();
    reply = null;
    panelGeneration += 1;
    panel?.handle?.destroy();
    panel = null;
  };

  const captureDraft = (): ReplyDraft | null => {
    if (!reply) return null;
    const form = view?.nodes.get(reply.commentId)?.replyForm;
    if (!form || form.form.hidden) return null;
    return {
      commentId: reply.commentId,
      body: form.body.value,
      alias: form.alias.value,
      start: form.body.selectionStart,
      end: form.body.selectionEnd,
    };
  };

  const stashDraft = () => {
    const draft = captureDraft();
    if (reply && draft) drafts.set(reply.commentId, draft);
  };

  const closeReply = ({ focusToggle = false, discard = false } = {}) => {
    if (!reply) return;
    const session = reply;
    const node = view?.nodes.get(session.commentId);
    session.handle?.destroy();
    if (node?.replyForm) {
      node.replyForm.form.hidden = true;
      node.replyForm.status.textContent = '';
      clearInvalid(node.replyForm);
      // El formulario queda oculto, pero su submit debe quedar activo con su
      // texto normal para cuando se reabra.
      setFormBusy(node.replyForm, false);
      if (discard) {
        node.replyForm.body.value = '';
        node.replyForm.alias.value = '';
        updateCounter(node.replyForm);
      }
      node.replyToggle?.setAttribute('aria-expanded', 'false');
    }
    if (discard) drafts.delete(session.commentId);
    reply = null;
    if (focusToggle) node?.replyToggle?.focus();
  };

  const ensureReplyWidget = async (node: CommentNodeView, form: ReplyFormView) => {
    const commentId = node.item.dataset.commentId ?? '';
    try {
      await loadTurnstile();
    } catch {
      if (reply?.commentId === commentId) showFormError(form, 'turnstile-unavailable', { focus: false });
      return;
    }
    if (!reply || reply.commentId !== commentId || form.form.hidden || reply.handle) return;
    try {
      reply.handle = renderTurnstile(form.turnstile, {
        sitekey,
        onToken: () => {},
        onExpire: () => {},
        onError: () => {
          if (reply?.commentId === commentId) showFormError(form, 'turnstile-unavailable', { focus: false });
        },
      });
    } catch {
      showFormError(form, 'turnstile-unavailable', { focus: false });
    }
  };

  const openReply = (node: CommentNodeView, options: { focus: boolean; draft?: ReplyDraft | null }) => {
    const form = node.replyForm;
    const commentId = node.item.dataset.commentId ?? '';
    if (!form || !commentId) return;
    if (reply?.commentId === commentId) return;

    if (panel) closePanel({ focusVote: false });
    if (reply) {
      stashDraft();
      closeReply({ discard: false });
    }

    reply = { commentId, handle: null };
    form.form.hidden = false;
    node.replyToggle?.setAttribute('aria-expanded', 'true');
    form.status.textContent = '';
    clearInvalid(form);

    const draft = options.draft ?? drafts.get(commentId) ?? null;
    if (draft) {
      form.body.value = draft.body;
      form.alias.value = draft.alias;
      updateCounter(form);
    }
    drafts.delete(commentId);

    if (options.focus) {
      form.body.focus();
      if (draft) form.body.setSelectionRange(draft.start, draft.end);
    }
    void ensureReplyWidget(node, form);
  };

  const closePanel = ({ focusVote }: { focusVote: boolean }) => {
    if (!panel) return;
    const session = panel;
    panelGeneration += 1;
    session.handle?.destroy();
    panel = null;
    const node = view?.nodes.get(session.commentId);
    if (node?.votePanel) node.votePanel.panel.hidden = true;
    if (focusVote) (session.value === 1 ? node?.up : node?.down)?.focus();
  };

  const ensurePanelWidget = async (node: CommentNodeView, session: PanelSession) => {
    try {
      await loadTurnstile();
    } catch {
      if (panel === session) announce(messageFor('turnstile-unavailable'));
      return;
    }
    if (panel !== session) return;
    const target = node.votePanel?.turnstile;
    if (!target) return;
    try {
      session.handle = renderTurnstile(target, {
        sitekey,
        onToken: (challenge) => {
          void completePanel(session, challenge);
        },
        onExpire: () => {},
        onError: () => {
          if (panel === session) announce(messageFor('turnstile-unavailable'));
        },
      });
    } catch {
      if (panel === session) announce(messageFor('turnstile-unavailable'));
    }
  };

  const openVotePanel = (node: CommentNodeView, comment: PublicComment, value: VoteValue, retried: boolean) => {
    if (!node.votePanel) return;
    if (reply) {
      stashDraft();
      closeReply({ discard: false });
    }
    if (panel) closePanel({ focusVote: false });

    const session: PanelSession = {
      commentId: comment.id,
      value,
      retried,
      generation: ++panelGeneration,
      handle: null,
      busy: false,
    };
    panel = session;
    node.votePanel.panel.hidden = false;
    node.votePanel.turnstile.focus();
    void ensurePanelWidget(node, session);
  };

  const completePanel = async (session: PanelSession, challenge: string) => {
    if (panel !== session || session.busy) return;
    session.busy = true;
    try {
      const outcome = await run(() => actions.comments.readerToken({ challenge }));
      if (panel !== session) return;
      session.handle?.reset();
      const error = domainError(outcome);
      if (error) {
        session.busy = false;
        announce(messageFor(error));
        return;
      }
      saveIssuedToken(outcome);
      const { commentId, value } = session;
      const node = view?.nodes.get(commentId);
      const comment = findCommentById(commentsNow, commentId);
      closePanel({ focusVote: false });
      if (!node || !comment) return;
      await castVote(node, comment, value, { retried: true });
    } finally {
      if (panel === session) session.busy = false;
    }
  };

  const castVote = async (
    node: CommentNodeView,
    comment: PublicComment,
    value: VoteValue,
    options: { retried: boolean },
  ) => {
    if (voteBusy.has(comment.id)) return;

    const token = storage.getToken();
    if (!token) {
      if (options.retried) {
        announce(messageFor('no-token'));
        return;
      }
      openVotePanel(node, comment, value, options.retried);
      return;
    }

    const current = storage.getVote(comment.id);
    const next = toggleVoteHint(current, value);
    const previousScore = comment.score;
    storage.setVote(comment.id, next);
    updateVoteState(node, scoreAfterToggle(comment.score, current, value), next);
    setCommentBusy(node, true);
    voteBusy.add(comment.id);

    try {
      const outcome = await run(() =>
        actions.comments.vote({ commentId: comment.id, value, token: storage.getToken() ?? undefined }),
      );
      const error = domainError(outcome);
      if (!error) {
        announce(next === null ? COPY.voteRemoved : COPY.voteSaved);
        await reloadThread({ voteId: comment.id, voteValue: value });
        return;
      }

      storage.setVote(comment.id, current);
      updateVoteState(node, previousScore, current);

      if (error === 'no-token') {
        storage.clearToken();
        if (!options.retried) {
          openVotePanel(node, comment, value, true);
          return;
        }
      }

      announce(messageFor(error));
      (value === 1 ? node.up : node.down)?.focus();
      if (error === 'not-found') await reloadThread({ voteId: comment.id, voteValue: value });
    } finally {
      voteBusy.delete(comment.id);
      setCommentBusy(node, false);
    }
  };

  const openDeleteConfirm = (node: CommentNodeView) => {
    if (!node.deleteConfirm) return;
    node.deleteConfirm.panel.hidden = false;
    node.deleteButton?.setAttribute('aria-expanded', 'true');
    node.deleteConfirm.cancel.focus();
  };

  const closeDeleteConfirm = (node: CommentNodeView, focusDelete: boolean) => {
    if (!node.deleteConfirm) return;
    node.deleteConfirm.panel.hidden = true;
    node.deleteButton?.setAttribute('aria-expanded', 'false');
    if (focusDelete) node.deleteButton?.focus();
  };

  const deleteComment = async (node: CommentNodeView, comment: PublicComment) => {
    if (deleteBusy.has(comment.id)) return;
    closeDeleteConfirm(node, false);
    deleteBusy.add(comment.id);
    setCommentBusy(node, true);
    try {
      const outcome = await run(() =>
        actions.comments.remove({ commentId: comment.id, token: storage.getToken() ?? undefined }),
      );
      const error = domainError(outcome);
      if (error) {
        announce(messageFor(error));
        node.deleteButton?.focus();
        return;
      }
      announce(COPY.deleted);
      await reloadThread({ deletedId: comment.id });
    } finally {
      deleteBusy.delete(comment.id);
      setCommentBusy(node, false);
    }
  };

  const applyThread = (next: PublicComment[], restore: ReplyDraft | null) => {
    destroyOverlays();
    commentsNow = next;
    root.removeAttribute('aria-busy');
    hideStatus();

    view = renderThread(list, next, { voteOf: (commentId) => storage.getVote(commentId) });
    if (next.length === 0) showStatus(COPY.empty, false);
    const total = countComments(next);
    count.textContent = COPY.count(total);
    count.hidden = total === 0;
    formEl.hidden = false;

    if (restore) {
      const node = view.nodes.get(restore.commentId);
      if (node?.replyForm) openReply(node, { focus: false, draft: restore });
    }
  };

  const focusFallback = (focus: { focusId?: string | null; voteId?: string; voteValue?: VoteValue; deletedId?: string }) => {
    if (focus.voteId) {
      const node = view?.nodes.get(focus.voteId);
      (focus.voteValue === 1 ? node?.up : node?.down)?.focus();
    } else if (list.children.length > 0) {
      list.focus();
    } else {
      body.focus();
    }
  };

  const reloadThread = async (
    focus: { focusId?: string | null; voteId?: string; voteValue?: VoteValue; deletedId?: string } = {},
  ) => {
    const draft = captureDraft();
    const current = ++generation;
    const outcome = await run(() => actions.comments.list({ postSlug, token: storage.getToken() ?? undefined }));
    if (current !== generation) return;

    const next = listFrom(outcome);
    if (domainError(outcome) !== null || next === null) {
      focusFallback(focus);
      return;
    }

    applyThread(next, draft);
    if (focus.focusId) {
      const node = view?.nodes.get(focus.focusId);
      if (node) node.item.focus();
      else if (list.children.length > 0) list.focus();
      else body.focus();
    } else if (focus.voteId) {
      const node = view?.nodes.get(focus.voteId);
      (focus.voteValue === 1 ? node?.up : node?.down)?.focus();
    } else if (focus.deletedId) {
      const node = view?.nodes.get(focus.deletedId);
      if (node) node.item.focus();
      else list.focus();
    }
  };

  const showFormMore = () => {
    formMore.hidden = false;
    void ensureMainWidget();
  };

  // Al reintentar, el botón pulsado desaparece y el foco necesita destino; al abrir, se queda donde está.
  const loadInitial = async ({ moveFocus = false } = {}) => {
    showStatus(COPY.loading, false);
    formEl.hidden = true;
    root.setAttribute('aria-busy', 'true');

    const current = ++generation;
    const outcome = await run(() => actions.comments.list({ postSlug, token: storage.getToken() ?? undefined }));
    if (current !== generation) return;

    const next = listFrom(outcome);
    if (domainError(outcome) !== null || next === null) {
      destroyOverlays();
      list.replaceChildren();
      commentsNow = [];
      view = null;
      root.removeAttribute('aria-busy');
      count.hidden = true;
      showStatus(UNAVAILABLE_TEXT, domainError(outcome) !== 'invalid-post');
      if (moveFocus) (retry.hidden ? state : retry).focus();
      return;
    }
    applyThread(next, null);
    if (body.value) showFormMore();
    if (moveFocus) body.focus();
  };

  const ensureMainWidget = (): Promise<TurnstileHandle | null> => {
    if (mainWidget) return Promise.resolve(mainWidget);
    if (mainWidgetLoading) return mainWidgetLoading;
    mainWidgetLoading = (async () => {
      try {
        await loadTurnstile();
      } catch {
        return null;
      }
      if (mainWidget) return mainWidget;
      try {
        mainWidget = renderTurnstile(formTurnstile, {
          sitekey,
          onToken: () => {},
          onExpire: () => {},
          onError: () => showFormError(mainForm, 'turnstile-unavailable', { focus: false }),
        });
        return mainWidget;
      } catch {
        return null;
      }
    })().finally(() => {
      mainWidgetLoading = null;
    });
    return mainWidgetLoading;
  };

  const submitMain = async () => {
    if (submitting || submitLocked) return;
    submitting = true;
    let busy = false;
    try {
      const token = storage.getToken() ?? undefined;
      const checked = validateDraft({
        postSlug,
        parentId: null,
        alias: alias.value,
        body: body.value,
        honeypot: trap.value,
        token,
      });
      if (!checked.ok) {
        showFormError(mainForm, checked.error);
        return;
      }

      const widget = await ensureMainWidget();
      if (!widget) {
        showFormError(mainForm, 'turnstile-unavailable');
        return;
      }
      const challenge = widget.getToken();
      if (!challenge) {
        showFormError(mainForm, 'missing-challenge');
        return;
      }

      setFormBusy(mainForm, true);
      busy = true;
      const outcome = await run(() =>
        actions.comments.post({
          postSlug,
          parentId: null,
          alias: checked.value.alias,
          body: checked.value.body,
          website: checked.value.honeypot,
          token,
          challenge,
        }),
      );
      widget.reset();

      const error = domainError(outcome);
      if (error) {
        showFormError(mainForm, error);
        return;
      }

      saveIssuedToken(outcome);
      const data = outcome.ok ? recordOf(outcome.data) : null;
      if (data?.status === 'quarantined') {
        announce(COPY.quarantined);
        resetForm(mainForm);
        lockSubmit();
        return;
      }

      const id = typeof data?.id === 'string' ? data.id : null;
      announce(COPY.published);
      resetForm(mainForm);
      lockSubmit();
      await reloadThread({ focusId: id });
    } finally {
      submitting = false;
      if (busy && !submitLocked) setFormBusy(mainForm, false);
    }
  };

  const submitReply = async (node: CommentNodeView, form: ReplyFormView) => {
    const commentId = node.item.dataset.commentId ?? '';
    if (!reply || reply.commentId !== commentId || form.form.getAttribute('aria-busy') === 'true') return;
    const comment = findCommentById(commentsNow, commentId);
    if (!comment) return;

    const token = storage.getToken() ?? undefined;
    const checked = validateDraft({
      postSlug,
      parentId: commentId,
      alias: form.alias.value,
      body: form.body.value,
      honeypot: '',
      token,
    });
    if (!checked.ok) {
      showFormError(form, checked.error);
      return;
    }

    let widget = reply.handle;
    if (!widget) {
      await ensureReplyWidget(node, form);
      widget = reply?.commentId === commentId ? reply.handle : null;
    }
    if (!widget) {
      showFormError(form, 'turnstile-unavailable');
      return;
    }
    const challenge = widget.getToken();
    if (!challenge) {
      showFormError(form, 'missing-challenge');
      return;
    }

    setFormBusy(form, true);
    try {
      const outcome = await run(() =>
        actions.comments.post({
          postSlug,
          parentId: commentId,
          alias: checked.value.alias,
          body: checked.value.body,
          website: checked.value.honeypot,
          token,
          challenge,
        }),
      );
      widget.reset();

      const error = domainError(outcome);
      if (error) {
        showFormError(form, error);
        return;
      }

      saveIssuedToken(outcome);
      const data = outcome.ok ? recordOf(outcome.data) : null;
      if (data?.status === 'quarantined') {
        announce(COPY.replyQuarantined);
        closeReply({ focusToggle: true, discard: true });
        return;
      }

      const id = typeof data?.id === 'string' ? data.id : null;
      announce(COPY.replyPublished);
      closeReply({ focusToggle: false, discard: true });
      await reloadThread({ focusId: id });
    } finally {
      // Siempre: el formulario puede haberse cerrado ya (closeReply) y el
      // submit debe quedar activo con su texto normal al reabrirlo.
      setFormBusy(form, false);
    }
  };

  // --- Eventos ---

  retry.addEventListener('click', () => void loadInitial({ moveFocus: true }));

  formEl.addEventListener('submit', (event) => {
    event.preventDefault();
    void submitMain();
  });
  formEl.addEventListener('input', (event) => {
    onFormInput(mainForm, event.target);
    if (submitLocked) {
      submitLocked = false;
      submit.removeAttribute('aria-disabled');
    }
  });
  // El contador del formulario de respuesta también se actualiza al teclear:
  // el input se delega en `list` porque el formulario vive dentro del hilo.
  list.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const item = target.closest<HTMLElement>('.comment');
    if (!item) return;
    const commentId = item.dataset.commentId;
    const node = commentId ? view?.nodes.get(commentId) : undefined;
    if (!node?.replyForm) return;
    if (!node.replyForm.form.contains(target)) return;
    onFormInput(node.replyForm, target);
  });
  formEl.addEventListener('focusin', showFormMore, { once: true });

  list.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    const item = form.closest<HTMLElement>('.comment');
    const commentId = item?.dataset.commentId;
    const node = commentId ? view?.nodes.get(commentId) : undefined;
    if (node?.replyForm) void submitReply(node, node.replyForm);
  });

  list.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>('[data-action]');
    if (!control) return;
    const item = control.closest<HTMLElement>('.comment');
    const commentId = item?.dataset.commentId;
    const node = commentId ? view?.nodes.get(commentId) : undefined;
    if (!node) return;

    switch (control.dataset.action) {
      case 'vote': {
        if (!commentId || voteBusy.has(commentId)) return;
        const comment = findCommentById(commentsNow, commentId);
        const value = Number(control.dataset.vote);
        if (comment && (value === 1 || value === -1)) void castVote(node, comment, value, { retried: false });
        return;
      }
      case 'reply':
        if (reply?.commentId === commentId) closeReply({ focusToggle: true, discard: true });
        else openReply(node, { focus: true });
        return;
      case 'reply-cancel':
        closeReply({ focusToggle: true, discard: true });
        return;
      case 'vote-cancel':
        closePanel({ focusVote: true });
        return;
      case 'delete':
        if (node.deleteConfirm?.panel.hidden === false) closeDeleteConfirm(node, true);
        else openDeleteConfirm(node);
        return;
      case 'delete-cancel':
        closeDeleteConfirm(node, true);
        return;
      case 'delete-confirm': {
        if (!commentId) return;
        const comment = findCommentById(commentsNow, commentId);
        if (comment) void deleteComment(node, comment);
        return;
      }
      default:
        return;
    }
  });

  list.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target.closest('.comment__reply')) {
      event.preventDefault();
      closeReply({ focusToggle: true, discard: true });
      return;
    }
    const item = target.closest<HTMLElement>('.comment');
    const commentId = item?.dataset.commentId;
    const node = commentId ? view?.nodes.get(commentId) : undefined;
    if (node?.deleteConfirm && !node.deleteConfirm.panel.hidden) {
      event.preventDefault();
      closeDeleteConfirm(node, true);
    }
  });

  void loadInitial();
};
