# Proposal: fix H-05 supply-chain audit with validated pnpm overrides

> **Ticket**: DEPS-AUDIT-002 | **Tag**: dependencies | **Change**: `fix-supply-chain-audit`

## Why

`pnpm audit --audit-level=high` fails on `main` with 28 vulnerabilities
(2 critical, 6 high, 17 moderate, 3 low), so the `security-audit` CI job is red
and blocks the PR of Change ① (`repair-openspec-validation-and-ci-gates`, commit
`5a9ffc3`). H-05 was explicitly out of scope for Change ① (decision D3=B). A
local B-test proved that five `pnpm.overrides` entries close every critical and
high advisory without breaking build, tests or type check, and without adding
any suppression. This change formalizes that validated override set so the
`security-audit` gate turns green and Change ① can be rebased, re-run and
merged cleanly.

## What Changes

- `package.json` `pnpm.overrides` (5 surgical edits, no reformatting):
  - `"vite": ">=8.3.3"` → `"vite": ">=8.3.7"` (replaces existing entry)
  - add `"cross-spawn": ">=7.1.1 <8"`
  - add `"ws": ">=8.23.0"`
  - add `"http-cache-semantics": ">=4.3.0"`
  - add `"css-select@6": "^7.0.0"` (indirect `domutils` resolution)
- `pnpm-lock.yaml` regenerated with `pnpm install` (resolved: `vite 8.4.6`,
  `cross-spawn 7.1.2`, `ws 8.23.4`, `http-cache-semantics 4.3.0`,
  `domutils 4.1.2` via `astro 7.3.5 → svgo 4.1.0 → css-select 7.0.0`).
- New contract test `src/lib/supplyChainOverrides.spec.ts` (TDD, English)
  locking the 5 overrides, the `<8` cap on `cross-spawn`, the absence of
  `domutils` suppressions, and the untouched pre-existing overrides/audit gate.
- New capability delta `supply-chain-overrides`; no modification of
  `dependency-security` (avoids merge conflict with Change ①'s spec
  normalization, which is not merged on this branch).
- `design.md` records the empirical B-test evidence as rationale.

### Out of scope

- `deploy.yml` / Coolify / Hostinger (H-06, decision D1=A → follow-up ②b).
- Docs sync to Astro 7 / Coolify (H-08 → follow-up ②b/②c).
- Any `auditConfig.ignoreGhsas` addition for domutils (B-test proved not needed).
- Any major bump of `cross-spawn` (8.x) — the override caps at `<8`.
- Application source under `src/` beyond the new contract test.
- `openspec/state/manifest.json` / `verify-results.json` (SDD flow owns them).

## Impact

- Modified: `package.json` (only the 5 override entries), `pnpm-lock.yaml`.
- Added: `src/lib/supplyChainOverrides.spec.ts`.
- Audit gate: 28 findings (2 critical, 6 high) → 16 findings (0 critical,
  0 high, 13 moderate, 3 low); `pnpm audit --audit-level=high` exit 0.
- Rollback: `git revert` of the change commit; both `package.json` and
  `pnpm-lock.yaml` are versioned.
