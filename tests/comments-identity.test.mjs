import assert from 'node:assert/strict';
import test from 'node:test';
import { createIdentity } from '../src/lib/comments/ui/identity.ts';
import { createCommentStorage } from '../src/lib/comments/ui/storage.ts';

const tokenOf = (letter) => `${letter.repeat(43)}.${letter.repeat(43)}`;
const later = () => new Promise((resolve) => setTimeout(resolve, 5));

// Servidor de mentira: cada identidad nueva es distinta, como en el real.
const setup = () => {
  const storage = createCommentStorage(null);
  let issued = 0;
  const issue = async () => {
    await later();
    issued += 1;
    storage.setToken(tokenOf(String.fromCharCode(64 + issued)));
    return null;
  };
  return { storage, identity: createIdentity(storage), issue, count: () => issued };
};

test('dos votos seguidos de un lector nuevo comparten una sola identidad', async () => {
  const { storage, identity, issue, count } = setup();
  const used = await Promise.all([1, 2].map(async () => {
    await identity.ensure(issue);
    return storage.getToken();
  }));
  assert.equal(count(), 1);
  assert.deepEqual(used, [tokenOf('A'), tokenOf('A')]);
});

test('un voto espera al primer comentario en curso y usa su identidad', async () => {
  const { storage, identity, issue, count } = setup();
  const post = identity.claim(issue);
  await identity.ensure(issue);
  await post;
  assert.equal(count(), 1);
  assert.equal(storage.getToken(), tokenOf('A'));
});

test('si quien iba a crearla falla o cancela, la siguiente acción lo intenta', async () => {
  const { identity, issue, count } = setup();
  const results = await Promise.all([identity.ensure(async () => 'cancelled'), identity.ensure(issue)]);
  assert.deepEqual(results, ['cancelled', null]);
  assert.equal(count(), 1);
  await assert.rejects(createIdentity(createCommentStorage(null)).claim(async () => { throw new Error('red'); }));
});

test('con identidad, las acciones no se esperan entre sí', async () => {
  const { storage, identity } = setup();
  storage.setToken(tokenOf('Z'));
  let release;
  const slow = identity.claim(() => new Promise((resolve) => { release = resolve; }));
  assert.equal(await identity.claim(async () => 'listo'), 'listo');
  release();
  await slow;
});

test('un rechazo tardío no borra la identidad que ya la sustituyó', () => {
  const { storage, identity } = setup();
  storage.setToken(tokenOf('B'));
  identity.discard(tokenOf('A'));
  assert.equal(storage.getToken(), tokenOf('B'));
  identity.discard(tokenOf('B'));
  assert.equal(storage.getToken(), null);
});
