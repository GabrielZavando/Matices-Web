# Design: repair OpenSpec validation, CI gates and manifest evidence

> Change: `repair-openspec-validation-and-ci-gates` | Ticket AUDIT-REMEDIATION-001.
> First change of the post-audit remediation program. No application behavior
> changes; only specs, CI wiring, SDD evidence and contract tests.

## 1. Baseline evidence (audit, 2026-12-29)

- `npx openspec list` → no active changes.
- `npx openspec validate --all --strict` → `Totals: 0 passed, 22 failed (22 items)`.
  - 21 specs carry `## Purpose\nTBD - created by archiving change ...` (all except
    `error-page-404`).
  - 22 requirements exceed the validator's 500-character limit (`MAX_REQUIREMENT_TEXT_LENGTH`).
  - No other strict violation was reported at baseline (all scenarios already
    have trigger/outcome steps and requirements contain SHALL/MUST).
- `.github/workflows/ci.yml`: no `openspec validate` anywhere; `build` job has
  `needs: [lint, test]` plus `if: always()` (line 75).
- `openspec/state/manifest.json`: `nginx-custom-404-coolify` entry (archived
  `2026-11-28T13:51:16Z`, ticket `COOLIFY-404-NGINX`) records
  `verification.status: PASS` with `source: openspec/state/verify-results.json`,
  but that file has `"change": "restructure-page-content"` / `"ticket_id": "TICKET-007"`
  and timestamp `2026-11-09T02:46:17Z`. No archive folder exists for the change;
  commit `5fe96a1` only appended the manifest entry.

## 2. Strategy (a): bringing each failing spec to strict compliance

The validator treats these as warnings that `--strict` promotes to failures.
Per the CLI guidance, a `## Purpose` inside a delta only applies when a
capability is created, so existing main-spec `Purpose` sections are edited
**directly** in `openspec/specs/<capability>/spec.md`; the change deltas only
formalize the compliance requirement.

### Violation types and repair patterns

| Type | Detected in | Count | Repair pattern |
| --- | --- | --- | --- |
| A. Placeholder `Purpose` | 21 of 22 capabilities | 21 | Author a capability purpose (≥50 chars, English) describing what the capability guarantees and its scope boundary; replace the `TBD - created by archiving change ...` sentence in the main spec. Keep it 1–3 sentences, no normative detail (behavior stays in requirements). |
| B. Overlong requirement (>500 chars) | 13 capabilities, 22 requirements | 22 reqs | Keep a single normative MUST/SHALL statement ≤500 chars in the requirement body; move examples, rationale and edge cases into the existing scenarios or into new scenarios; when a block states two independent behaviors, split it into two `### Requirement:` blocks with distinct names, each with its own scenarios. Never delete a normative sentence; only relocate it. |
| C. Secondary strict findings surfaced after A/B | any capability | unknown until re-run | Re-run `npx openspec validate --all --strict` after each capability edit; if an edit exposes a missing SHALL/MUST or a scenario without trigger/outcome, fix the requirement text/scenario instead of weakening the check. |

No main spec in scope has a missing `#### Scenario:` block or lacks English
SHALL/MUST after parsing, so types A and B cover the full baseline.

### Per-capability violation inventory

| Capability | Purpose | Overlong requirement indices |
| --- | --- | --- |
| brand-design-system | A | 0, 1 |
| build-config | A | 0, 2 |
| code-correctness | A | — |
| contact-form-a11y | A | — |
| contact-lead-contract | A | 0 |
| dependency-security | A | 0, 1 |
| deployment-config | A | 0, 1 |
| error-page-404 | — | 0 |
| floating-badges | A | 0 |
| footer-cta | A | — |
| framework-tooling-sync | A | 0, 1, 2, 3 |
| hero-team-carousel | A | — |
| home-hero | A | — |
| home-scouthem-section | A | 2 |
| home-section-order | A | — |
| home-team-section | A | — |
| id-page-innovation | A | 0, 2 |
| opencode-layout | A | 0, 2 |
| privacy-policy-page | A | — |
| seo-metadata | A | — |
| specboot-manifest | A | 3 |
| testing-page-structure | A | 0 |

Scenario IDs for traceability live in `scenarios.md` (SC-001 to SC-014) and requirements in `requirements.md` (REQ-001 to REQ-007); the delta specs carry the same behavior in OpenSpec delta format. This convention was verified against the repository before keeping the files: 7 archived changes contain both files, e.g. `openspec/changes/archive/2026-10-10-add-dockerfile/requirements.md` and `.../scenarios.md`, and `openspec/changes/archive/2026-11-09-restructure-page-content/scenarios.md`.

### Semantics preservation

- Requirement splitting is additive within a capability: the split parts keep
  all original scenarios; total scenario count per capability must be ≥ the
  baseline captured at propose time (tested by the strict-compliance contract
  test).
- No requirement may be removed or reworded to remove a MUST/SHALL obligation.
  Moving an example into a scenario keeps it as testable behavior.
- The authoritative gate remains the CLI: `npx openspec validate --all --strict`
  must report 0 failures. The Vitest contract test mirrors the same thresholds
  (purpose placeholder/min length, ≤500 requirement body) so the RED phase is
  executable before the spec edits.

## 3. Strategy (b): reconstructing and re-verifying `nginx-custom-404-coolify`

Facts recovered from git and the main specs:

- Commit `4b9292f` (PR #21, `fix(deploy): serve custom 404 page via nginx for
  Coolify`) introduced `nginx/default.conf`, added `COPY nginx/default.conf` and
  `nginx -t` to the `Dockerfile` runner stage, and merged the behavior into
  `openspec/specs/deployment-config/spec.md` and `openspec/specs/error-page-404/spec.md`.
- The behavior is already in the main specs (requirement "Nginx sirve la página
  404 personalizada en rutas inexistentes" in `deployment-config`).
- The adversarial evidence is valid: `openspec/state/adversarial-result.json`
  has `"change": "nginx-custom-404-coolify"`, verdict `SHIP` (2026-11-28).
- The verify evidence is invalid (belongs to TICKET-007) and no archived
  change folder exists.

### Decision: reconstruct + re-verify (user decision D2=A)

1. Reconstruct the archived change artifacts under
   `openspec/changes/nginx-custom-404-coolify/` (proposal, design, tasks, spec
   deltas for `deployment-config` and `error-page-404`) from the `4b9292f` diff
   and the merged main-spec requirements.
2. Add contract tests `src/lib/nginxConfig.spec.ts` covering the documented
   scenarios (`error_page 404 /404.html;`, `try_files $uri $uri/ =404;`,
   `root /usr/share/nginx/html;`, runner copies `nginx/default.conf` to
   `/etc/nginx/conf.d/default.conf`, runner runs `nginx -t`). These tests are
   RED-first evidence for the verify run; no production code changes.
3. Run the verify flow for the active `nginx-custom-404-coolify` change; it
   writes `openspec/state/verify-results.json` with that change name and the
   current timestamp, marking the contract test scenarios PASS.
4. Snapshot that JSON into
   `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/verify-results.json`
   and move the change folder into `openspec/changes/archive/`. Do **not** re-run
   `openspec archive` merge: the delta is already applied to the main specs.
5. Update the manifest entry's `verification` block to point `source` at the
   immutable snapshot and to record the snapshot's `status` and `timestamp`.
   Keep `archived_at`, `ticket_id`, `specs_applied` and the existing
   `adversarial` block. No other manifest entry is rewritten.

### Why the snapshot (alternatives considered)

- **Keep `source: openspec/state/verify-results.json`**: rejected — that file is
  a single mutable slot overwritten by every `/verify` run (including this
  change's own verify), so the entry would become stale again and the contract
  test would fail as soon as another change is verified.
- **Remove the entry**: rejected by decision D2=A and loses history.
- **Snapshot inside the archived change folder**: chosen — evidence is
  immutable, resolvable, and a contract test can assert
  `evidence.change === entry.change_name` plus `status`/`timestamp` equality.

### Grandfathering policy for historical manifest entries (user decision P1=A)

- **Only entry repaired:** the manifest entry `nginx-custom-404-coolify` is the
  ONLY entry re-verified and re-archived in this change.
- **All other historical entries are grandfathered:** they are NOT re-verified
  and NOT modified (`heading-font-migration`, `hero-team-carousel`,
  `add-privacy-page`, `company-logos-controls`, `specboot-upgrade`,
  `upgrade-astro-7`, `add-scouthem-section`, `fix-deps-audit-high`,
  `add-dockerfile`, `update-team-profiles`, `restructure-page-content`). This
  includes earlier entries without `verification` fields and entries whose
  `verification.source` points at the mutable `openspec/state/verify-results.json`
  (now holding TICKET-007 evidence).
- **Explicit cut-off:** entries with `archived_at` earlier than
  `2026-11-28T13:51:16Z` (every entry up to and including ticket `TICKET-007` /
  `restructure-page-content`) are grandfathered. Entries archived from
  `2026-12-29` onward — starting with `repair-openspec-validation-and-ci-gates`
  itself — ARE expected to comply: their `verification.source` must resolve to
  an immutable, change-matched JSON snapshot under the archived change folder.
- **Rationale:** `openspec/state/verify-results.json` is a single mutable slot
  overwritten on every `/verify` run, so the historical entries cannot be made
  compliant simply by re-reading that file; re-running verify and reconstructing
  every old change would be a large, low-value forensic exercise outside this
  change's scope, and rewriting historical records would falsify when the
  evidence was actually captured. Limiting the repair to the entry that the
  audit flagged as invalid (`nginx-custom-404-coolify`, ticket
  `COOLIFY-404-NGINX`) keeps the change auditable, bounded and safe.
- **Auditable policy, not oversight:** grandfathering is a deliberate policy
  decision approved by the user (P1=A) recorded here and in this change's
  proposal history. The `specboot-manifest` delta requirement deliberately
  enforces compliance for the repaired entry; enforcing it on future entries is
  the expected convention from the cut-off date onward, with automated
  enforcement left as a follow-up rather than silently assumed.
- **Cut-off gap check (audit):** all 12 entries in `openspec/state/manifest.json`
  were checked. The only entry in `[2026-11-28T13:51:16Z, 2026-12-29)` is
  `nginx-custom-404-coolify`, which is already handled by D2=A. Excluding it:
  No manifest entries fall in the [2026-11-28T13:51:16Z, 2026-12-29) interval;
  the gap is empty. (Entries checked: 12 — `heading-font-migration`,
  `hero-team-carousel`, `add-privacy-page`, `company-logos-controls`,
  `specboot-upgrade`, `upgrade-astro-7`, `add-scouthem-section`,
  `fix-deps-audit-high`, `add-dockerfile`, `update-team-profiles`,
  `restructure-page-content`, `nginx-custom-404-coolify`.)

### Role of `src/lib/nginxConfig.spec.ts` (clarification)

- **Q2a — Assertions.** Static contract checks over repository files:
  `nginx/default.conf` declares `error_page 404 /404.html;`,
  `try_files $uri $uri/ =404;` and `root /usr/share/nginx/html;` inside the
  `server` block; the `Dockerfile` `runner` stage contains
  `COPY nginx/default.conf /etc/nginx/conf.d/default.conf` and `RUN nginx -t`
  (and still copies `/app/dist` into the nginx html directory). It does not
  start nginx, build a Docker image or make HTTP requests.
- **Q2b — What it validates.** It validates the delivered configuration
  artifacts of the `nginx-custom-404-coolify` change (the nginx config file and
  its Dockerfile wiring) as executable evidence for the reconstructed
  change's documented scenarios. It does NOT validate production runtime
  behavior (no container launch, no HTTP 404 response assertion, no `nginx -t`
  execution at test time). Existence and coherence of the archived change
  folder itself is asserted separately by `src/lib/openspecManifest.spec.ts`.
- **Q2c — Scope.** Production runtime behavior is not being asserted, so there
  is nothing to move out of H-02 scope. The test is kept in this change because
  it is the executable evidence the `/verify` flow needs for the reconstructed
  `nginx-custom-404-coolify` scenarios (D2=A), and it adds tests only — no
  production code or application source under `src/` is modified.

### Scenario-to-assertion mapping (nginxConfig.spec.ts)

The reconstructed change does not exist on disk yet, so it currently has **no
scenario IDs at all**. The evidence is reconstructed from: commit `4b9292f`
(`git show 4b9292f -- nginx/default.conf Dockerfile openspec/specs/`), the
merged main spec `openspec/specs/deployment-config/spec.md:43-65` (requirement
"Nginx sirve la página 404 personalizada en rutas inexistentes" with three
scenarios, no SC IDs), `openspec/specs/error-page-404/spec.md:63-78` (SEO
Metadata requirement, MODIFIED by the same commit), the files
`nginx/default.conf` and `Dockerfile:38-43`, the manifest entry in
`openspec/state/manifest.json`, and `openspec/state/adversarial-result.json`
(change `nginx-custom-404-coolify`, SHIP). Task T-009 will assign the stable
IDs below when it writes the reconstructed artifacts.

| Scenario ID (reconstructed `nginx-custom-404-coolify`) | Assertion(s) in `nginxConfig.spec.ts` |
| --- | --- |
| SC-001 — ruta inexistente devuelve la página 404 personalizada | A1 (`error_page 404 /404.html;`), A2 (`try_files $uri $uri/ =404;`), A3 (`root /usr/share/nginx/html;`), A6 (`COPY --from=builder /app/dist /usr/share/nginx/html`). These assert the declarative preconditions of the Given/When. The runtime clause "nginx responde con estado HTTP 404 y el cuerpo de `/404.html`" cannot be asserted statically: it needs a running nginx container and HTTP request, which is production-runtime behavior explicitly out of this change's scope (Q2b/Q2c). Static coverage is config-contract level and documented as such. |
| SC-002 — configuración de nginx válida en el build | A4 (`COPY nginx/default.conf /etc/nginx/conf.d/default.conf` in the `runner` stage), A5 (`RUN nginx -t` in the `runner` stage). The runtime clause "la validación de configuración nginx -t completa con éxito" cannot be asserted statically (requires `docker build`); the assertion proves the build instruction exists. |
| SC-003 — rutas existentes no afectadas por el 404 personalizado | A2 (`try_files $uri $uri/ =404;` serves existing `$uri`/`$uri/` before falling back to 404) and A3 (`root /usr/share/nginx/html;`). Runtime HTTP 200 responses are not statically assertable (needs a running server), same justification as SC-001. |
| SC-004 — Metadata SEO presente (MODIFIED requirement in `error-page-404`) | **MISSING in `nginxConfig.spec.ts`** — by design, this file covers nginx configuration only. Decision (a): add a dedicated artifact assertion in a new `src/lib/errorPage404.spec.ts` (task T-004) asserting `src/pages/404.astro` contains the approved description copy from commit `4b9292f`. |
| SC-005 — Integración con Layout (included because MODIFIED replaces the whole `SEO Metadata` requirement) | **MISSING in `nginxConfig.spec.ts`** — decision (b): unchanged pre-existing behavior from before `4b9292f`, not modified by this change; no new assertion is added here. It is carried in the reconstructed delta only to satisfy the archive scenario-preservation rule. |

Assertion index used in the table: A1 `error_page 404 /404.html;`, A2
`try_files $uri $uri/ =404;`, A3 `root /usr/share/nginx/html;`, A4 runner copies
`nginx/default.conf` to `/etc/nginx/conf.d/default.conf`, A5 runner contains
`RUN nginx -t`, A6 runner copies `/app/dist` into the nginx html directory.

Orphan check: every assertion A1–A6 maps to at least one scenario above (A6
covers the SC-001 Given "la imagen final contiene `dist/` en
`/usr/share/nginx/html`"); there are no ORPHAN assertions.

## 4. Strategy (c): CI changes and rationale

`.github/workflows/ci.yml` is project-owned (custom file; `framework-tooling-sync`
states `specboot update` preserves custom `ci.yml`), so editing it is safe and
survives framework updates.

- Add a job `openspec-validate` running
  `npx --yes @fission-ai/openspec@2.3.0 validate --all --strict` (pinned to the
  CLI version the project uses locally; no `package.json` dependency change).
- Make the `build` job `needs: [lint, test, openspec-validate]` so a strict
  validation failure prevents artifact production (GitHub Actions runs jobs in
  parallel, so gating through `needs` is the fail-fast mechanism for the build).
- Remove `if: always()` from `build` so the job and its `upload-artifact` step
  only run when every dependency succeeded. No `continue-on-error` is added.
- Keep the existing `specboot-ci` job unchanged (it covers `check-refs.sh` and
  `specboot.sh --ci`).

## 5. Test plan (TDD contract tests)

Following `src/lib/dockerfile.spec.ts` (file-reading contract tests, Vitest,
TypeScript strictest, no `any`):

| Test file | Scenarios | RED expectation before implementation |
| --- | --- | --- |
| `src/lib/openspecSpecsStrict.spec.ts` | SC-001 to SC-006 | Fails on the 21 placeholder purposes and 22 overlong requirements; includes a baseline scenario-count map to detect scenario loss. |
| `src/lib/ciWorkflow.spec.ts` | SC-007 to SC-010 | Fails because no `openspec validate` step/job exists and `build` contains `if: always()`. |
| `src/lib/openspecManifest.spec.ts` | SC-011 to SC-014 | Fails because the nginx entry's evidence has `change: restructure-page-content` and the archive folder is absent. |
| `src/lib/nginxConfig.spec.ts` | `nginx-custom-404-coolify` scenarios (reconstructed archive) | Passes against existing `nginx/default.conf`/`Dockerfile`; recorded as executable evidence for the re-verify step (the artifact-reconstruction scenarios are red until the archive exists). |

### Version-drift risk of the threshold mirror

`src/lib/openspecSpecsStrict.spec.ts` mirrors thresholds of
`@fission-ai/openspec@2.3.0` (`MIN_PURPOSE_LENGTH = 50`,
`MAX_REQUIREMENT_TEXT_LENGTH = 500`, placeholder prefix, SHALL/MUST presence,
scenario trigger/outcome and the per-capability scenario baseline). The
authoritative gate is the CLI (`npx openspec validate --all --strict`), not this
test; the test exists to give an executable RED phase and fast local feedback.
If the pinned CLI version in `.github/workflows/ci.yml` changes, the thresholds
and message formats MUST be reviewed against the new validator before merging
that bump.

The test implements a guarded version check: it asserts the `.github/workflows/ci.yml`
pin matches `EXPECTED_OPENSPEC_VERSION = '2.3.0'`, and when the `openspec` CLI is
resolvable on the machine it runs `openspec --version` and fails with a clear
message if it differs from the expected pinned version. When the CLI is not
installed (the CI `test` job does not install it; only `openspec-validate`
does), the test emits a clear diagnostic message instead of failing — a hard
failure on an absent binary is deferred because the `test` job intentionally has
no OpenSpec CLI dependency.

## 6. Rollback plan

- Ship as one change commit (or a small commit series); rollback is
  `git revert` of the change commit(s).
- `openspec/specs/`, `openspec/state/manifest.json`,
  `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/` and
  `.github/workflows/ci.yml` are plain versioned files, so revert restores the
  exact previous state (including the TICKET-007 `verify-results.json` content
  and the original manifest entry).
- No data migration, external service or dependency change is involved.

## 7. Limitations

- `openspec/state/verify-results.json` remains a mutable working file; only the
  repaired change's snapshot is immutable. Freezing every archive's evidence is
  a framework-level follow-up (archive skill is framework-owned).
- CI validates specs at the CLI version pinned in the workflow
  (`@fission-ai/openspec@2.3.0`); upgrading OpenSpec is a deliberate follow-up
  that must include reviewing the threshold mirror in
  `src/lib/openspecSpecsStrict.spec.ts`.
- Enforcing immutable evidence on every future archive entry (post-cut-off) is a
  policy expectation documented here; automated enforcement across future
  entries is deferred to a follow-up.
- Main specs whose `Purpose` is authored here are written in English; the
  `error-page-404` Purpose already written in Spanish is valid and left as-is.
