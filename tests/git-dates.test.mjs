import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { IGNORE_EDIT_MARKER, lastEditDate } from '../src/lib/git-dates.ts';

test('sin ruta o sin historial no hay fecha y el build no falla', () => {
  assert.equal(lastEditDate(undefined), undefined);
  assert.equal(lastEditDate('src/content/blog/no-existe.md'), undefined);
});

// Un repositorio propio: los artículos de verdad cambian, y con ellos cambiaría el resultado.
test('solo cuentan las ediciones de contenido posteriores al corte', (t) => {
  const home = process.cwd();
  const repo = mkdtempSync(join(tmpdir(), 'git-dates-'));
  t.after(() => {
    process.chdir(home);
    rmSync(repo, { recursive: true, force: true });
  });
  process.chdir(repo);
  const git = (args, env = {}) => execFileSync('git', args, { env: { ...process.env, ...env }, stdio: 'ignore' });
  const commit = (message, date) => {
    writeFileSync('post.md', message);
    git(['add', 'post.md']);
    git(
      ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-m', message],
      { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
    );
  };
  git(['init']);

  commit('cambio masivo', '2026-06-01T12:00:00-05:00');
  assert.equal(lastEditDate('post.md'), undefined, 'antes del corte');

  commit(`marcas ${IGNORE_EDIT_MARKER}`, '2026-12-01T12:00:00-05:00');
  assert.equal(lastEditDate('post.md'), undefined, 'con la marca');

  commit('cita nueva, de noche', '2026-12-02T19:30:00-05:00');
  commit(`otra marca ${IGNORE_EDIT_MARKER}`, '2026-12-03T12:00:00-05:00');
  assert.equal(lastEditDate('post.md'), '2026-12-02', 'edición real, con el día de quien escribe');
});
