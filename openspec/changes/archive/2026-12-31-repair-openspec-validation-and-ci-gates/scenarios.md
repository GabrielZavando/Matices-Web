# Scenarios: repair OpenSpec validation and CI gates

> Change: `repair-openspec-validation-and-ci-gates` | Ticket AUDIT-REMEDIATION-001.
> Scenario IDs are stable and referenced from `tasks.md`, delta specs and the
> contract test names.

### SC-001: strict validation exits clean
- **Given** the repository with all 22 capability specs repaired
- **When** `npx openspec validate --all --strict` is executed
- **Then** the command exits with code 0
- **And** the totals report zero failed items

### SC-002: placeholder Purpose is rejected by the compliance contract
- **Given** a capability spec whose `## Purpose` still starts with `TBD - created by archiving change`
- **When** the strict compliance contract test runs
- **Then** the test fails naming the offending capability
- **And** the same spec fails `npx openspec validate --all --strict`

### SC-003: overlong requirement is split or trimmed
- **Given** a requirement body longer than 500 characters
- **When** the spec is rewritten under the length rule
- **Then** the resulting requirement body is at most 500 characters
- **And** the requirement still contains a SHALL or MUST statement
- **And** the compliance contract test passes for that capability

### SC-004: contract test mirrors the CLI thresholds
- **Given** a fixture requirement body of 501 characters
- **When** the strict compliance contract test parses it
- **Then** the test reports an overlong requirement for that capability
- **And** the fixture is flagged identically to the CLI `--strict` warning

### SC-005: split requirement keeps every scenario
- **Given** a capability with N scenarios before the repair
- **When** its overlong requirements are split or trimmed
- **Then** the capability still has at least N scenarios
- **And** no scenario name from the pre-repair spec is missing

### SC-006: no requirement obligation is deleted
- **Given** the pre-repair requirement inventory for a capability
- **When** the repaired specs are reviewed
- **Then** every MUST or SHALL obligation from the original requirement is still stated in a repaired requirement or scenario
- **And** no requirement was removed to satisfy the length limit

### SC-007: workflow exposes the strict validation job
- **Given** `.github/workflows/ci.yml`
- **When** the workflow jobs are inspected
- **Then** a job named `openspec-validate` exists
- **And** it has a step whose run command matches `openspec validate --all --strict`

### SC-008: build is gated by spec validation
- **Given** the parsed CI workflow
- **When** the `build` job dependencies are inspected
- **Then** `needs` includes `openspec-validate`, `lint` and `test`
- **And** a failing validation job prevents `build` from starting

### SC-009: build job has no unconditional guard
- **Given** `.github/workflows/ci.yml`
- **When** the `build` job definition is parsed
- **Then** it has no `if: always()` expression
- **And** it has no `continue-on-error: true` setting

### SC-010: artifact upload stays behind successful gates
- **Given** a pull request where `lint` or `test` fails
- **When** the CI workflow runs
- **Then** the `build` job is skipped
- **And** no `dist` artifact is uploaded by the workflow

### SC-011: manifest entry references matching evidence
- **Given** the manifest entry with `change_name: nginx-custom-404-coolify`
- **When** its `verification.source` path is resolved and parsed as JSON
- **Then** the JSON `change` field equals `nginx-custom-404-coolify`
- **And** the JSON `status` and `timestamp` equal the manifest `verification` values

### SC-012: evidence snapshot is not overwritten by later verify runs
- **Given** the snapshot under `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/verify-results.json`
- **When** the verify flow runs for a different change and rewrites `openspec/state/verify-results.json`
- **Then** the archived snapshot keeps `change: nginx-custom-404-coolify`
- **And** the manifest entry still resolves to matching evidence

### SC-013: archived artifacts exist for the repaired change
- **Given** `openspec/state/manifest.json` lists `nginx-custom-404-coolify`
- **When** `openspec/changes/archive/` is searched for that change
- **Then** a dated folder `*-nginx-custom-404-coolify` exists
- **And** it contains `proposal.md`, `design.md`, `tasks.md` and delta specs for `deployment-config` and `error-page-404`

### SC-014: applied specs match archived deltas
- **Given** the manifest entry for `nginx-custom-404-coolify`
- **When** `specs_applied` is compared with the delta folders in the archived change
- **Then** the lists contain the same capabilities
- **And** the archived `deployment-config` delta states the nginx custom 404 requirement
