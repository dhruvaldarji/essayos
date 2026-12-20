import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chooseBase, whitespaceCheck, DEFAULT_BASE } from '../bin/pr-check.mjs';

// A stale local origin/main sits at A. The real target already merged B, which has a whitespace
// error. The contributor branch holds B plus a clean commit C.
function fixture({ cleanCommit }) {
  const dir = mkdtempSync(join(tmpdir(), 'essayos-pr-check-'));
  const git = (...args) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q', '-b', 'main');
  writeFileSync(join(dir, 'a.md'), 'clean\n');
  git('add', '.'); git('commit', '-qm', 'A');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  writeFileSync(join(dir, 'b.md'), 'merged with trailing space \n');
  git('add', '.'); git('commit', '-qm', 'B');
  const target = git('rev-parse', 'HEAD');
  git('checkout', '-q', '-b', 'feat/x');
  writeFileSync(join(dir, 'c.md'), cleanCommit ? 'clean change\n' : 'bad change \n');
  git('add', '.'); git('commit', '-qm', 'C');
  return { dir, target };
}

test('a stale default base blames the contributor for merged whitespace', () => {
  const { dir } = fixture({ cleanCommit: true });
  try {
    const r = whitespaceCheck(DEFAULT_BASE, dir);
    assert.equal(r.ok, false);
    assert.match(r.lines.join('\n'), /b\.md/);
    assert.match(r.lines.join('\n'), /git fetch origin main/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a caller-supplied base passes a clean contribution', () => {
  const { dir, target } = fixture({ cleanCommit: true });
  try {
    assert.equal(whitespaceCheck(target, dir).ok, true);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a caller-supplied base still fails the contributor own whitespace error', () => {
  const { dir, target } = fixture({ cleanCommit: false });
  try {
    const r = whitespaceCheck(target, dir);
    assert.equal(r.ok, false);
    assert.match(r.lines.join('\n'), /c\.md/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a base that is not a commit fails with a refresh hint', () => {
  const { dir } = fixture({ cleanCommit: true });
  try {
    const r = whitespaceCheck('nope/main', dir);
    assert.equal(r.ok, false);
    assert.match(r.lines[0], /not a commit/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('chooseBase prefers the flag, then PR_BASE, then origin/main', () => {
  assert.equal(chooseBase(['--base', 'up/main'], { PR_BASE: 'env/main' }), 'up/main');
  assert.equal(chooseBase(['--base=up/main'], {}), 'up/main');
  assert.equal(chooseBase([], { PR_BASE: 'env/main' }), 'env/main');
  assert.equal(chooseBase([], {}), 'origin/main');
});
