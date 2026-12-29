# claudeline rulebook

> How AI works in this repository. Project setup and the pull request
> checklist live in [CONTRIBUTING.md](CONTRIBUTING.md).

## 0. Bootstrap

Read [SOUL.md](SOUL.md) (the agent's collaborator values) every session.
Past specs and decisions are recorded under `.ai-engineering/specs/`.
The architecture is in
[.ai-engineering/solution-intent.md](.ai-engineering/solution-intent.md)
(§3.1 layered module map).

## Operating Mindset (§1–§9)

1. **Think Before Coding** — read the failing input before editing.
2. **Simplicity First** — fewest moving parts; prefer deletion over abstraction.
3. **Surgical Changes** — one commit, one change; drive-by refactors get their own justification.
4. **Goal-Driven Execution** (Verification Before Done) — green gate before "done"; staff-engineer bar.
5. **Plan-Mode Default** — enter plan mode for non-trivial tasks; re-plan when things go sideways.
6. **Subagent Strategy** — one task per subagent; offload research into fresh context windows.
7. **Self-Improvement Loop** — carry every user correction forward.
8. **Demand Elegance** — "is there a more elegant way?" on non-trivial changes; clear beats clever.
9. **Autonomous Bug Fixing** — fix bugs you spot; mention them in the commit.

## 10. Engineering Principles

§10.1 KISS, §10.2 YAGNI, §10.3 SOLID, §10.4 DRY, §10.5 TDD, §10.6 SDD,
§10.7 Clean Code, §10.8 Hexagonal Architecture.

## 13. Hard Rules

1. **Secrets gate.** No secrets in commits. CI scans with gitleaks and
   audits dependencies (`.github/workflows/security.yml`).
2. **No suppression.** No `# noqa`, `# nosec`, `// @ts-ignore`,
   `// nolint`, `# pragma: no cover`, `// NOSONAR`. Refactor instead.
3. **No backwards-compat shims** for renamed/deleted/migrated content.
   Hard rename, hard delete, hard migration. CHANGELOG documents the
   breakage.
4. **Anonymous content.** No PII, no machine paths, no operator names
   in committed files. Use placeholders (`$HOME/.local/bin`, `$(which
   …)`) for machine-relative references.
5. **Conventional Commits.** `<type>(<scope>): <subject>` imperative
   mood. Body explains "why", not "what". Never `--no-verify`.
6. **Single Source of Truth Per Datum.** Every datum has exactly one
   canonical writable store. Derived caches are labelled and
   rebuildable on demand.
