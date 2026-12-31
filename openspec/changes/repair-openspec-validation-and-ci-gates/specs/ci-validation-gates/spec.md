# ci-validation-gates Specification

## Purpose

Define the continuous-integration gates that protect the SDD workflow: strict
OpenSpec validation runs on every push and pull request before artifacts are
produced, and the static build artifact is published only when lint, tests and
spec validation have all succeeded.

## ADDED Requirements

### Requirement: CI runs strict OpenSpec validation before build

`.github/workflows/ci.yml` MUST provide an `openspec-validate` job that runs
`npx --yes @fission-ai/openspec@2.3.0 validate --all --strict`. The `build`
job MUST include `openspec-validate` in its `needs`, so the static artifact is
never produced while strict validation is failing.

#### Scenario: workflow exposes the strict validation job
- **Given** `.github/workflows/ci.yml`
- **When** the workflow jobs are inspected
- **Then** a job named `openspec-validate` exists
- **And** it has a step whose run command matches `openspec validate --all --strict`

#### Scenario: build is gated by spec validation
- **Given** the parsed CI workflow
- **When** the `build` job dependencies are inspected
- **Then** `needs` includes `openspec-validate`, `lint` and `test`
- **And** a failing validation job prevents `build` from starting

### Requirement: Build artifacts never publish when lint or test fail

The `build` job in `.github/workflows/ci.yml` MUST NOT carry `if: always()` or
any unconditional guard that runs it after a failed dependency, and MUST NOT set
`continue-on-error` on the job or on the artifact upload step. Artifacts are
uploaded only from the `build` job after `lint`, `test` and `openspec-validate`
succeed.

#### Scenario: build job has no unconditional guard
- **Given** `.github/workflows/ci.yml`
- **When** the `build` job definition is parsed
- **Then** it has no `if: always()` expression
- **And** it has no `continue-on-error: true` setting

#### Scenario: artifact upload stays behind successful gates
- **Given** a pull request where `lint` or `test` fails
- **When** the CI workflow runs
- **Then** the `build` job is skipped
- **And** no `dist` artifact is uploaded by the workflow
