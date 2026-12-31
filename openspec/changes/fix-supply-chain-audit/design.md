# Design: fix H-05 supply-chain audit with validated pnpm overrides

> Change: `fix-supply-chain-audit` | Ticket DEPS-AUDIT-002.
> Branch base: `main` at `5fe96a1` (Change ① `5a9ffc3` is not merged yet).
> No application code changes; only dependency overrides, lockfile and one
> contract test.

## 0. Context and baseline

- Initial audit H-05: `pnpm audit --audit-level=high` → exit 1, 28 findings
  (2 critical, 6 high, 17 moderate, 3 low). The `security-audit` CI job runs
  `make audit` → `pnpm audit --audit-level=high`, so it is red and blocks the
  Change ① PR.
- Critical/high advisories and patched floors:
  - `vite` `8.3.5` → critical GHSA-p4f5-76q4-ffq7 (network-exposed dev server
    RCE), patched `>=8.3.7`; existing override `>=8.3.3` was below the floor.
  - `cross-spawn` `7.0.6` → three advisories (Windows command/argument
    injection, one critical + two high), patched `>=7.1.1`.
  - `ws` `8.21.1` → high GHSA-37g9-w4hg-h9qr (unbounded pong DoS), patched
    `>=8.23.0`.
  - `http-cache-semantics` `4.2.0` → high GHSA-f27v-pv5m-c5g6 (Vary wildcard),
    patched `>=4.3.0`.
  - `domutils` `3.2.2` → high GHSA-42h4-gpjh-8xhf and GHSA-67qx-9g9r-35qr,
    patched `>=4.1.0`; transitively reached via
    `astro 7.3.5 → svgo 4.1.0 → css-select 6.x`.
- `auditConfig.ignoreGhsas` currently contains only `GHSA-ch52-4w7c-c8xp`
  (documented risk acceptance from change `fix-deps-audit-high`); this change
  does NOT add any suppression.

### Base branch note (merge hygiene with Change ①)

Change ① (unmerged) rewrites `openspec/specs/dependency-security/spec.md`
(Purpose + requirement splitting). To avoid a guaranteed merge conflict in
that file, this change does NOT add a MODIFIED delta to
`dependency-security`; all new guarantees live in the new capability
`supply-chain-overrides`. `openspec validate fix-supply-chain-audit --strict`
is the validation gate for this change on this branch; `--all --strict` still
shows Change ①'s pending main-spec fixes until its PR merges.

## New advisory during implementation (js-yaml)

- **Advisory:** GHSA-2xrw-5p2q-h55j / CVE-2026-162278, CVSS 7.5 (High) —
  `js-yaml` uncontrolled resource consumption.
- **Affected:** `js-yaml >=4.0.0 <4.3.3` (and the 3.x line up to 3.15.3).
- **Patched in:** `4.3.3` (and 3.15.3); advisory published 2026-12-29.
- **Discovered in T-004** (after the B-test): the B-test showed 16 findings
  with 0 high; the first T-004 run showed 17 findings with 1 high (`js-yaml`
  resolved at `4.3.2` through the pre-existing override `^4.3.2`).
- **Decision:** raise the pre-existing `js-yaml` override from `^4.3.2` to
  `^4.3.3` (decision Option A).
- **Rationale:** SC-005 (`pnpm audit --audit-level=high` exits 0) is an
  acceptance criterion of this change, so the audit gate must be green; the
  advisory database is a moving target and the gate is time-dependent; a high
  advisory with an available patch MUST NOT be suppressed via `ignoreGhsas`.
  `js-yaml` is a same-major patch bump (`4.3.2 → 4.3.3`), compatible with
  `astro` and `@gabrielzavando/specboot` (verified by build/tests/astro check).
- **Note:** SC-005 is a timestamped verification. Findings can change between
  runs if new advisories are published after this change's verification; that
  would be handled by a new change, not by suppression.

## (a) The 5 overrides and why each version/range was chosen

Empirical B-test was executed on the working tree of the Change ① branch
(local only, not committed, later reverted) and validated with the full
toolchain (Node v26.13.1, pnpm 10.28.2).

| Override | Change | Advisory floor | Resolved in B-test | Rationale |
| --- | --- | --- | --- | --- |
| `vite` | `>=8.3.3` → `>=8.3.7` | `>=8.3.7` (critical GHSA-p4f5-76q4-ffq7) | `8.4.6` | Raise existing override floor to the audited patch; astro 7.3.5 compatible (B-test build/test/check green). |
| `cross-spawn` | new `>=7.1.1 <8` | `>=7.1.1` (3 advisories) | `7.1.2` | Floor closes advisories; explicit `<8` prevents the un-capped `>=7.1.1` from resolving major `8.0.0` (observed in B-test) while still allowing 7.x patches (per decision D3=B: no major). |
| `ws` | new `>=8.23.0` | `>=8.23.0` (GHSA-37g9-w4hg-h9qr) | `8.23.4` | Dev-only via `happy-dom`/`vitest`; patched floor is exact. |
| `http-cache-semantics` | new `>=4.3.0` | `>=4.3.0` (GHSA-f27v-pv5m-c5g6) | `4.3.0` | Transitive of `astro`; patched floor is exact and available. |
| `css-select@6` | new `^7.0.0` | `domutils >=4.1.0` (2 high) | `css-select 7.0.0` → `domutils 4.1.2` | Forces v6 consumers (`svgo`) onto css-select 7, which depends on `domutils >=4.1.0`; see (b). |

Resolved dependency chains confirmed by `pnpm why` in the B-test:

- `domutils`: `astro 7.3.5 → svgo 4.1.0 → css-select 7.0.0 → domutils 4.1.2`
- `vite`: `astro 7.3.5`, `@tailwindcss/vite 4.3.0`, `vitefu 1.1.3`,
  `vitest 4.1.11`/`@vitest/mocker 4.1.11` → `vite 8.4.6`
- `cross-spawn`: `eslint 10.8.1` (and every peer branch via
  `eslint-plugin-astro`/`typescript-eslint`) → `cross-spawn 7.1.2`
- `ws`: `happy-dom 21.0.4` → `ws 8.23.4`
- `http-cache-semantics`: `astro 7.3.5` → `http-cache-semantics 4.3.0`

## (b) Why `css-select@6: ^7.0.0` (indirect domutils resolution)

`domutils` is never a direct dependency; it comes from `svgo` depending on
`css-select`. Without the selector-scoped override, `css-select@6` resolves
`domutils 3.2.2` (both high advisories). Bumping `domutils` alone is not
enough because css-select 6's API expects the 3.x line. The pnpm override
`"css-select@6": "^7.0.0"` redirects only consumers asking for `css-select@6`
(`svgo 4.1.0`) to css-select 7, which pulls `domutils 4.1.2` and fixes both
advisories with a minimal blast radius (B-test: build optimized 65/65 images,
tests green, astro check clean). Removing this override silently re-introduces
the domutils advisories, which is why the contract test pins its presence.
No `domutils` GHSA is suppressed in `auditConfig.ignoreGhsas` (decision
D3=B': the empirical B-test proved the override is safe, so no suppression and
no separate domutils change is needed).

## (c) Why `cross-spawn` is capped at `<8`

In the first B-test step the override `"cross-spawn": ">=7.1.1"` resolved
`cross-spawn 8.0.0` (a major version jump) because the range had no upper
bound. Decision D3=B prefers the patched minor/patch line over a major bump;
the range was narrowed to `>=7.1.1 <8`, resolving `7.1.2` across every
consumer (all through `eslint`). The cap is enforced by a contract test on the
range string so a future edit cannot drop the upper bound silently.

## (d) Audit delta (evidence)

- Before: `pnpm audit --audit-level=high` → exit 1; 28 findings
  (2 critical, 6 high, 17 moderate, 3 low).
- After (B-test, with the 5 overrides + `pnpm install`):
  `pnpm audit --audit-level=high` → **exit 0**; 16 findings
  (0 critical, 0 high, 13 moderate, 3 low). Remaining moderate/low do not
  fail `--audit-level=high`; no suppression was added.
- Re-run after the js-yaml advisory appeared (T-003b/T-004): first T-004
  run showed 17 findings (1 high: js-yaml GHSA-2xrw-5p2q-h55j); after
  raising `js-yaml` to `^4.3.3`, `pnpm audit --audit-level=high` → **exit 0**;
  16 findings (0 critical, 0 high, 13 moderate, 3 low) again.
- Functional regression evidence from the B-test:
  - `pnpm build` → exit 0; 9 pages; 65/65 images optimized; `dist/` 2.2M.
  - `pnpm test` → exit 0 (on Change ① branch: 23 files / 140 tests).
  - `npx astro check` → exit 0; 52 files, 0 errors, 0 warnings, 4 pre-existing
    hints (`templates/ci/eslintrc.*.js` CJS).
- On this branch (Change ① unmerged), the regression baseline is 18 files /
  119 tests; after adding `supplyChainOverrides.spec.ts` the expected suite is
  19 files / 128 tests.

## Contract test (TDD)

`src/lib/supplyChainOverrides.spec.ts` (Vitest, TypeScript strictest, no `any`;
reads `package.json` as JSON, file-reading contract pattern like
`src/lib/dockerfile.spec.ts`). It must NOT run `pnpm audit`/`pnpm install`
(slow/network); the CI `security-audit` job is authoritative.

Scenarios covered by unit assertions (9 tests): SC-001 (vite), SC-002
(cross-spawn floor + `<8` cap), SC-003 (ws), SC-004 (http-cache-semantics),
SC-006 (css-select@6 override), SC-007 (no domutils GHSA in `ignoreGhsas`),
SC-008 (13 untouched pre-existing overrides + js-yaml raised to `^4.3.3`),
SC-009 (auditConfig + audit threshold unchanged), SC-010 (js-yaml floor
covers GHSA-2xrw-5p2q-h55j without suppression). SC-005 (audit exits 0) is
verified by running `pnpm audit --audit-level=high` (task T-004), not by the
unit test.

Exact `package.json` diff targeted by implementation (from the B-test):

```diff
@@ -46,8 +46,12 @@
       "yaml": ">=2.8.3",
       "postcss-selector-parser": ">=7.1.6",
       "undici": ">=8.12.2",
-      "vite": ">=8.3.3",
-      "zod": ">=4.6.6"
+      "vite": ">=8.3.7",
+      "zod": ">=4.6.6",
+      "cross-spawn": ">=7.1.1 <8",
+      "ws": ">=8.23.0",
+      "http-cache-semantics": ">=4.3.0",
+      "css-select@6": "^7.0.0"
     },
     "auditConfig": {
       "ignoreGhsas": [
```

No other override, no `auditConfig` entry, no reformatting.

## (e) Rollback plan

- Ship as one commit; rollback is `git revert <commit>`.
- `package.json` and `pnpm-lock.yaml` are versioned plain files; reverting both
  restores the previous override set and lockfile, and a subsequent
  `pnpm install --frozen-lockfile` re-creates the pre-change `node_modules`.
- No application code, specs history, manifest or CI configuration is changed.
  Reverting returns `security-audit` to its prior red state (H-05) until the
  fix is re-applied.

## Limitations

- Moderate/low advisories remain (16 findings); remediating them is a separate
  decision and out of scope.
- The contract test asserts declared ranges, not resolved versions; resolved
  versions are verified by `pnpm why` (T-003) and the CI `audit` job.
- The audit result is time-dependent (advisory DB updates): SC-005 passed on
  its verification timestamp; a new advisory published later requires a new
  change (never an `ignoreGhsas` suppression for a patchable high/critical).
- Changes ②b/②c (`deploy.yml` deprecation, docs sync) remain pending.
