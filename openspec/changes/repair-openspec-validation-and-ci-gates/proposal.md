# Proposal: Repair OpenSpec strict validation, CI gates and manifest evidence

> **Ticket**: AUDIT-REMEDIATION-001 | **Tag**: docs | **Change**: `repair-openspec-validation-and-ci-gates`

## Why

An audit of the repository showed that the SDD pipeline cannot close a change:
`npx openspec validate --all --strict` fails on all 22 specs (21 placeholder
`Purpose` sections and 22 requirements longer than the 500-character limit),
`.github/workflows/ci.yml` never runs that validation, and its `build` job uses
`if: always()` so artifacts publish even when lint or tests fail. In addition,
the manifest entry for archived change `nginx-custom-404-coolify` claims a
verify PASS backed by another ticket's `verify-results.json` while its archived
artifacts are missing. Without clean strict validation, an enforced CI gate and
change-matched evidence, every follow-up remediation change inherits the same
breakage.

## What Changes

- Bring all 22 specs under `openspec/specs/` to strict compliance so
  `npx openspec validate --all --strict` exits 0: author a real `Purpose` for
  the 21 placeholder specs and split/normalize the 22 overlong requirements
  without dropping normative statements or scenarios.
- Repair the `nginx-custom-404-coolify` record: reconstruct its archived change
  artifacts, add contract tests for the nginx custom-404 configuration, re-run
  the verify flow and update `openspec/state/manifest.json` so its verification
  evidence is an immutable, change-matched snapshot.
- Update `.github/workflows/ci.yml`: add a strict OpenSpec validation job that
  gates the build, and remove `if: always()` from the `build` job.
- Add contract tests (TDD, English names) for spec strict compliance, CI gate
  wiring, manifest evidence integrity and the nginx 404 configuration.

### Out of scope

- `pnpm` override bumps (vite, cross-spawn, ws, domutils, http-cache-semantics).
- Deprecating `deploy.yml` or changing deployment workflows (Coolify webhook
  decision is recorded; implementation is a follow-up change).
- Syncing docs / `.specboot.json` to Astro 7 and Coolify.
- Test-suite decoupling from `dist/`, vitest coverage config, ESLint warnings.

## Impact

- Modified: `openspec/specs/*/spec.md` (all 22 specs), `openspec/state/manifest.json`,
  `.github/workflows/ci.yml`.
- Added: `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/`
  (reconstructed archive + evidence snapshot) and four contract test files under
  `src/lib/`.
- No application source under `src/` changes (tests only) and no dependency in
  `package.json` changes.
- Rollback: `git revert` of the change commit. Specs, manifest and workflow are
  versioned files; the reconstructed archive and evidence snapshot are plain
  files under `openspec/`.
