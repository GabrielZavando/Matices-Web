# Requirements: repair OpenSpec validation and CI gates

> Change: `repair-openspec-validation-and-ci-gates` | Ticket AUDIT-REMEDIATION-001.
> Each requirement maps to scenarios in `scenarios.md` and to delta specs under
> `specs/`.

## REQ-001: Main specs pass strict OpenSpec validation
Every capability spec under `openspec/specs/` MUST declare an authored,
non-placeholder `## Purpose` (≥50 chars) and the corpus MUST pass
`npx openspec validate --all --strict` with zero failed items.
- Scenarios: SC-001, SC-002

## REQ-002: Requirement bodies stay within the strict length budget
Requirement text MUST be ≤500 characters with an English SHALL/MUST keyword;
examples and edge cases move to scenarios, independent behaviors split into
separate requirements.
- Scenarios: SC-003, SC-004

## REQ-003: Strict compliance preserves normative semantics
Normalization MUST NOT drop or weaken obligations; every original scenario and
MUST/SHALL statement is preserved.
- Scenarios: SC-005, SC-006

## REQ-004: CI runs strict OpenSpec validation before build
`.github/workflows/ci.yml` MUST run `openspec validate --all --strict` in an
`openspec-validate` job and the `build` job MUST depend on it.
- Scenarios: SC-007, SC-008

## REQ-005: Build artifacts never publish when lint or test fail
The `build` job MUST NOT use `if: always()` or `continue-on-error`; artifacts
upload only after lint, test and spec validation succeed.
- Scenarios: SC-009, SC-010

## REQ-006: Archived verification evidence is change-matched and immutable
The `nginx-custom-404-coolify` manifest entry MUST reference a verify-results
JSON whose `change` equals the entry `change_name` with matching status and
timestamp, stored as an immutable snapshot under the archived change folder.
- Scenarios: SC-011, SC-012

## REQ-007: Archived manifest entries resolve to archived change artifacts
`nginx-custom-404-coolify` MUST have an archived change folder with proposal,
design, tasks and deltas for `deployment-config` and `error-page-404`, matching
`specs_applied`.
- Scenarios: SC-013, SC-014
