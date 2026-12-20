#!/usr/bin/env node
// Offline pull request check. It never fetches. The whitespace check compares your branch with a
// base ref, so a stale local base would blame you for changes that are already merged. Choose the
// base with `--base <ref>` or the PR_BASE variable. The default is origin/main.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_BASE = 'origin/main';

export function chooseBase(argv, env) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') return argv[i + 1] || '';
    if (argv[i].startsWith('--base=')) return argv[i].slice('--base='.length);
  }
  return env.PR_BASE || DEFAULT_BASE;
}

const git = (cwd, args) => spawnSync('git', args, { cwd, encoding: 'utf8' });

// Returns { ok, lines } so tests can read the result without a process exit.
export function whitespaceCheck(base, cwd = process.cwd()) {
  if (!base) return { ok: false, lines: ['pr-check: --base needs a ref.'] };
  const resolved = git(cwd, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  if (resolved.status !== 0) {
    return { ok: false, lines: [`pr-check: base "${base}" is not a commit here. Pass a ref that exists, or refresh it first: git fetch origin main`] };
  }
  const lines = [`pr-check: whitespace base ${base} (${resolved.stdout.trim().slice(0, 12)})`];
  let ok = true;
  for (const args of [['diff', '--check', `${base}...HEAD`], ['diff', '--check'], ['diff', '--cached', '--check']]) {
    const r = git(cwd, args);
    if (r.status !== 0) {
      ok = false;
      lines.push(`pr-check: git ${args.join(' ')} failed`, (r.stdout + r.stderr).trimEnd());
    }
  }
  if (!ok) lines.push(`pr-check: if the errors are in files you did not change, ${base} may be behind the real target. Refresh it with "git fetch origin main", or pass --base <ref> for the branch you are targeting.`);
  return { ok, lines };
}

function main() {
  const steps = [['bin/essayos.mjs', 'test'], ['--test', 'tests/pr-check.test.mjs']];
  for (const [first, ...rest] of steps) {
    const args = first === '--test' ? [first, join(ROOT, rest[0])] : [join(ROOT, first), ...rest];
    const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
    if (r.status !== 0) process.exit(r.status || 1);
  }
  const { ok, lines } = whitespaceCheck(chooseBase(process.argv.slice(2), process.env));
  console.log(lines.join('\n'));
  if (ok) console.log('pr-check: PASS');
  process.exit(ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
