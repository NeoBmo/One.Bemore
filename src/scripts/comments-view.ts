import { LIMITS, type PublicComment } from '../lib/comments/types.ts';
import { COPY, formatCommentDate } from '../lib/comments/ui/messages.ts';
import type { VoteHint, VoteValue } from '../lib/comments/ui/votes.ts';

// Construye el DOM del hilo solo con createElement, textContent y atributos.
// El texto del servidor (alias, cuerpo) nunca se interpreta como HTML y nunca
// se usa en selectores: el mapa por id es la única vía para encontrar un nodo.

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const button = (className: string, text: string) => {
  const node = el('button', className, text);
  node.type = 'button';
  return node;
};

export interface FormView {
  kind: 'comment' | 'reply';
  form: HTMLFormElement;
  status: HTMLParagraphElement;
  body: HTMLTextAreaElement;
  alias: HTMLInputElement;
  counter: HTMLParagraphElement;
  turnstile: HTMLDivElement;
  submit: HTMLButtonElement;
  cancel: HTMLButtonElement | null;
}

export interface ReplyFormView extends FormView {
  kind: 'reply';
  cancel: HTMLButtonElement;
}

export interface VotePanelView {
  panel: HTMLDivElement;
  turnstile: HTMLDivElement;
  cancel: HTMLButtonElement;
}

export interface DeleteConfirmView {
  panel: HTMLDivElement;
  cancel: HTMLButtonElement;
  confirm: HTMLButtonElement;
}

export interface CommentNodeView {
  item: HTMLLIElement;
  body: HTMLDivElement;
  actions: HTMLDivElement;
  score: HTMLSpanElement | null;
  up: HTMLButtonElement | null;
  down: HTMLButtonElement | null;
  replyToggle: HTMLButtonElement | null;
  replyForm: ReplyFormView | null;
  votePanel: VotePanelView | null;
  deleteButton: HTMLButtonElement | null;
  deleteConfirm: DeleteConfirmView | null;
  replies: HTMLOListElement;
}

export interface ThreadView {
  nodes: Map<string, CommentNodeView>;
}

// Texto del botón de envío según el estado de busy del formulario. Al quedar
// sin busy el texto vuelve al normal de su tipo ('reply' o 'comment').
export const submitTextFor = (kind: FormView['kind'], busy: boolean): string =>
  busy ? COPY.sending : kind === 'reply' ? COPY.reply : COPY.submit;

export interface ThreadOptions {
  // Primer comentario raíz en el orden renderizado: lleva el rombo si no hay nota.
  openerId: string | null;
  voteOf: (commentId: string) => VoteHint;
}

const field = (labelText: string, control: HTMLElement, id: string) => {
  const wrapper = el('p', 'comments__field');
  const label = el('label', 'comments__label', labelText);
  label.htmlFor = id;
  wrapper.append(label, control);
  return wrapper;
};

const voteButton = (comment: PublicComment, value: VoteValue, hint: VoteHint) => {
  const node = button('comment__vote press', '');
  const arrow = el('span', `icon comment__arrow comment__arrow--${value === 1 ? 'up' : 'down'}`);
  arrow.setAttribute('aria-hidden', 'true');
  node.append(arrow);
  node.dataset.vote = String(value);
  node.dataset.action = 'vote';
  node.setAttribute('aria-label', COPY.voteLabel(comment.alias, value));
  node.setAttribute('aria-pressed', String(hint === value));
  return node;
};

const createReplyForm = (_comment: PublicComment, sequence: number): ReplyFormView => {
  const form = el('form', 'comment__reply');
  form.id = `comment-reply-${sequence}`;
  form.noValidate = true;
  form.hidden = true;

  const bodyId = `${form.id}-body`;
  const aliasId = `${form.id}-alias`;
  const statusId = `${form.id}-status`;

  const body = el('textarea', 'comments__input comments__textarea');
  body.id = bodyId;
  body.name = 'body';
  body.rows = 3;
  body.autocomplete = 'off';
  body.setAttribute('aria-describedby', `${statusId} ${form.id}-counter`);

  const counter = el('p', 'comments__counter', COPY.counter(0, LIMITS.bodyMax));
  counter.id = `${form.id}-counter`;

  const alias = el('input', 'comments__input');
  alias.id = aliasId;
  alias.name = 'alias';
  alias.type = 'text';
  alias.setAttribute('autocomplete', 'nickname');
  alias.setAttribute('aria-describedby', statusId);

  const turnstile = el('div', 'comment__turnstile');
  turnstile.tabIndex = -1;

  const status = el('p', 'comments__form-status', '');
  status.id = statusId;
  status.tabIndex = -1;
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const submit = el('button', 'comments__submit sketch press', COPY.reply);
  submit.type = 'submit';

  const cancel = button('comment__action ink-button press', COPY.cancel);
  cancel.dataset.action = 'reply-cancel';

  const buttons = el('div', 'comments__buttons');
  buttons.append(submit, cancel);

  form.append(
    field(COPY.replyBody, body, bodyId),
    counter,
    field(COPY.alias, alias, aliasId),
    turnstile,
    status,
    buttons,
  );

  return { kind: 'reply', form, status, body, alias, counter, turnstile, submit, cancel };
};

const createVotePanel = (): VotePanelView => {
  const panel = el('div', 'comment__vote-panel');
  panel.hidden = true;
  const label = el('p', 'comment__vote-label', COPY.verifyToVote);
  const turnstile = el('div', 'comment__turnstile');
  turnstile.tabIndex = -1;
  const cancel = button('comment__action ink-button press', COPY.cancel);
  cancel.dataset.action = 'vote-cancel';
  panel.append(label, turnstile, cancel);
  return { panel, turnstile, cancel };
};

const createDeleteConfirm = (sequence: number) => {
  const panel = el('div', 'comment__confirm');
  panel.id = `comment-delete-${sequence}`;
  panel.hidden = true;
  const text = el('p', 'comment__confirm-text', COPY.confirmDelete);
  const confirm = button('comment__confirm-yes ink-button press', COPY.confirmDeleteYes);
  confirm.dataset.action = 'delete-confirm';
  const cancel = button('comment__action ink-button press', COPY.cancel);
  cancel.dataset.action = 'delete-cancel';
  const buttons = el('div', 'comments__buttons');
  buttons.append(confirm, cancel);
  panel.append(text, buttons);
  return { panel, confirm, cancel };
};

export const renderThread = (
  list: HTMLOListElement,
  comments: readonly PublicComment[],
  options: ThreadOptions,
): ThreadView => {
  const nodes = new Map<string, CommentNodeView>();
  let sequence = 0;

  const build = (comment: PublicComment): CommentNodeView => {
    sequence += 1;
    const item = el('li', 'comment');
    item.dataset.commentId = comment.id;
    item.dataset.indent = String(comment.indent);
    item.tabIndex = -1;
    if (comment.id === options.openerId) item.classList.add('comment--opener');

    const body = el('div', 'comment__body');
    if (comment.removed) {
      // Solo el sustituto: ni alias, ni fecha, ni acciones. La rama sigue visible.
      body.append(el('p', 'comment__text comment__text--removed', COPY.removed));
    } else {
      const head = el('header', 'comment__head');
      head.append(el('strong', 'comment__alias', comment.alias ?? ''));
      const date = formatCommentDate(comment.createdAt);
      if (date) {
        const time = el('time', 'comment__date', date);
        time.dateTime = comment.createdAt;
        head.append(time);
      }
      body.append(head, el('p', 'comment__text', comment.body ?? ''));
    }
    item.append(body);

    const actions = el('div', 'comment__actions');
    let score: HTMLSpanElement | null = null;
    let up: HTMLButtonElement | null = null;
    let down: HTMLButtonElement | null = null;
    if (!comment.removed && !comment.locked && !comment.mine) {
      const hint = options.voteOf(comment.id);
      down = voteButton(comment, -1, hint);
      score = el('span', 'comment__score', String(comment.score));
      score.setAttribute('aria-label', COPY.scoreLabel(comment.score));
      up = voteButton(comment, 1, hint);
      actions.append(down, score, up);
    }

    let replyToggle: HTMLButtonElement | null = null;
    let replyForm: ReplyFormView | null = null;
    if (comment.canReply) {
      replyForm = createReplyForm(comment, sequence);
      replyToggle = button('comment__action comment__reply-toggle ink-button press', COPY.reply);
      replyToggle.setAttribute('aria-label', COPY.replyLabel(comment.alias));
      replyToggle.setAttribute('aria-expanded', 'false');
      replyToggle.setAttribute('aria-controls', replyForm.form.id);
      replyToggle.dataset.action = 'reply';
      actions.append(replyToggle);
    }

    let deleteButton: HTMLButtonElement | null = null;
    let deleteConfirm: DeleteConfirmView | null = null;
    if (comment.mine && !comment.removed) {
      deleteConfirm = createDeleteConfirm(sequence);
      deleteButton = button('comment__action comment__delete ink-button press', COPY.delete);
      deleteButton.setAttribute('aria-label', COPY.deleteLabel);
      deleteButton.setAttribute('aria-expanded', 'false');
      deleteButton.setAttribute('aria-controls', deleteConfirm.panel.id);
      deleteButton.dataset.action = 'delete';
      actions.append(deleteButton);
    }
    item.append(actions);

    const votePanel = !comment.removed && !comment.locked && !comment.mine ? createVotePanel() : null;
    if (votePanel) item.append(votePanel.panel);
    if (replyForm) item.append(replyForm.form);
    if (deleteConfirm) item.append(deleteConfirm.panel);

    const replyNodes = comment.replies.map(build);
    const replies = el('ol', 'comment__replies');
    replies.append(...replyNodes.map((node) => node.item));
    item.append(replies);

    const node: CommentNodeView = {
      item,
      body,
      actions,
      score,
      up,
      down,
      replyToggle,
      replyForm,
      votePanel,
      deleteButton,
      deleteConfirm,
      replies,
    };
    if (!nodes.has(comment.id)) nodes.set(comment.id, node);
    return node;
  };

  const roots = comments.map(build);
  list.replaceChildren(...roots.map((node) => node.item));
  return { nodes };
};

export const updateVoteState = (node: CommentNodeView, score: number, hint: VoteHint) => {
  if (node.score) {
    node.score.textContent = String(score);
    node.score.setAttribute('aria-label', COPY.scoreLabel(score));
  }
  node.up?.setAttribute('aria-pressed', String(hint === 1));
  node.down?.setAttribute('aria-pressed', String(hint === -1));
};

const controlsOf = (node: CommentNodeView) => [
  node.up,
  node.down,
  node.replyToggle,
  node.deleteButton,
  node.replyForm?.submit,
  node.replyForm?.cancel,
  node.votePanel?.cancel,
  node.deleteConfirm?.confirm,
  node.deleteConfirm?.cancel,
];

export const setCommentBusy = (node: CommentNodeView, busy: boolean) => {
  if (busy) node.item.setAttribute('aria-busy', 'true');
  else node.item.removeAttribute('aria-busy');

  for (const control of controlsOf(node)) {
    if (!control) continue;
    if (busy) control.setAttribute('aria-disabled', 'true');
    else control.removeAttribute('aria-disabled');
  }
};
