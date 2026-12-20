# Contributing to EssayOS

Thanks for your interest in improving EssayOS. It is a portable Markdown + YAML package. There is no
build step and no runtime dependency, so contributing is mostly editing Markdown and keeping the
contracts consistent.

## Ground rules

EssayOS has one universal contract: [`CONVENTIONS.md`](CONVENTIONS.md). Every skill
obeys it. Before changing anything, read that file and the [`ISA.md`](ISA.md) (the package's own
spec and test harness).

The invariants that must never be broken:

- **Elicit, never fabricate.** Skills work from the applicant's real experiences only.
- **One question at a time.** Interview skills use the `ask_question()` protocol. Never batch.
- **One unit of work per run.** Write one section at a time. Never generate a whole essay in one
  pass.
- **Idempotent, quality-aware state.** Upsert by id. Scored artifacts merge max-by-quality. The
  ratchet is monotonic within an input epoch.
- **The applicant decides.** In ingest mode, a change is applied only after an explicit accept or
  edit, and the original text is never touched.
- **Human, not scientific, prose.** Science shapes the process. The essay must read like a person
  wrote it, and not like a model.

## Before you open a PR

1. Run the self-test: `npm test` (Node ≥ 18). It must report `PASS`.
2. If you added or changed an artifact, update its `schemas/` file and `templates/` starter
   together.
3. If you added a skill, register it in [`SKILLS.md`](SKILLS.md). Make sure its
   `reads` and `writes` reference artifacts that have schemas. Make sure its assertions exist in
   `kernel/AssertionEngine.md`. The linter checks all of this.
4. If you changed behavior the applicant can see, add or update an eval case under `evals/`. See
   [`tests/README.md`](tests/README.md).
5. Keep skill files lean and high-signal. Every `## Gotchas` entry must capture a real failure mode.
6. Keep the user-facing docs in plain English. The linter rejects em-dashes, semicolons, and
   sentences over 25 words in README, AGENTS.md, this file, and the entry skills in `skills/`.

## Adding a skill

A *pipeline* skill lives in `kernel/`, `system/`, `discovery/`, `architecture/`, `writing/`,
`review/`, `verification/`, or `meta/`. An *entry* skill (a command) lives in `skills/<name>/SKILL.md`
in the Agent Skills format and serves Claude Code and Codex alike.

For a pipeline skill, copy the front-matter and body shape from any existing skill. See `kernel/Orchestrator.md` for the
kernel shape, or `discovery/GrillMe.md` for a pipeline skill. Run the linter. It will tell you what
is missing.

## Testing a checkout in Claude Code

```bash
claude --plugin-dir .
```

The plugin declares no dependencies. The two third-party skills it uses are bundled in `skills/`.

## Updating the pinned third-party skills

`humanizer` and `simple-english` are pinned by version and commit in `skills/VENDORED.json`, and
the optional standalone entries in `.claude-plugin/marketplace.json` pin the same commit. Run `node bin/essayos.mjs skills-sync` to compare the
vendored copies with upstream. Run it with `--update` to pull the newest upstream version into both
places. Review the diff, run `npm test`, and mention the new version in `CHANGELOG.md`.

## Style

Plain Markdown, no HTML. Terse and concrete over verbose. Match the tone of the surrounding files.

Run `npm run pr:check` before opening a pull request. It checks the package and whitespace. It works offline and never fetches.

The whitespace check compares your branch with a base. The default base is `origin/main`. A stale local `origin/main` can blame you for changes that are already merged. Refresh it first with `git fetch origin main`. Or choose the base yourself with `npm run pr:check -- --base <ref>` or `PR_BASE=<ref> npm run pr:check`.
