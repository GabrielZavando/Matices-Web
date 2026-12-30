# openspec-validation-compliance Specification

## Purpose

Ensure every capability spec under `openspec/specs/` satisfies the strict
OpenSpec validation rules: an authored, non-placeholder Purpose and focused
requirements that respect the 500-character budget without losing normative
meaning. This capability governs how the specification corpus itself is kept
valid so the SDD gate stays green.

## ADDED Requirements

### Requirement: Main specs pass strict OpenSpec validation

Every capability spec under `openspec/specs/` MUST pass
`npx openspec validate --all --strict` with exit code 0. Each main spec MUST
declare an authored `## Purpose` section of at least 50 characters that is not
the `TBD - created by archiving change ...` placeholder, and the validation run
MUST report zero failed items.

#### Scenario: strict validation exits clean
- **Given** the repository with all capability specs repaired
- **When** `npx openspec validate --all --strict` is executed
- **Then** the command exits with code 0
- **And** the totals report zero failed items

#### Scenario: placeholder Purpose is rejected by the compliance contract
- **Given** a capability spec whose `## Purpose` still starts with `TBD - created by archiving change`
- **When** the strict compliance contract test runs
- **Then** the test fails naming the offending capability
- **And** the same spec fails `npx openspec validate --all --strict`

### Requirement: Requirement bodies stay within the strict length budget

The text between each `### Requirement:` header and its first `#### Scenario:`
MUST be at most 500 characters and MUST contain an English SHALL or MUST
keyword. Examples and edge cases MUST live in scenarios, not in the requirement
prose; a block stating two independent behaviors MUST be split into separate
requirements.

#### Scenario: overlong requirement is split or trimmed
- **Given** a requirement body longer than 500 characters
- **When** the spec is rewritten under this rule
- **Then** the resulting requirement body is at most 500 characters
- **And** the requirement still contains a SHALL or MUST statement
- **And** the compliance contract test passes for that capability

#### Scenario: contract test mirrors the CLI thresholds
- **Given** a fixture requirement body of 501 characters
- **When** the strict compliance contract test parses it
- **Then** the test reports an overlong requirement for that capability
- **And** the fixture is flagged identically to the CLI `--strict` warning

### Requirement: Strict compliance preserves normative semantics

Normalizing specs for strict validation MUST NOT drop or weaken normative
obligations. Every original scenario MUST be preserved (moved when a
requirement is split), and the total scenario count per capability MUST be
greater than or equal to the count recorded before the repair.

#### Scenario: split requirement keeps every scenario
- **Given** a capability with N scenarios before the repair
- **When** its overlong requirements are split or trimmed
- **Then** the capability still has at least N scenarios
- **And** no scenario name from the pre-repair spec is missing

#### Scenario: no requirement obligation is deleted
- **Given** the pre-repair requirement inventory for a capability
- **When** the repaired specs are reviewed
- **Then** every MUST or SHALL obligation from the original requirement is still stated in the repaired requirement or a scenario
- **And** no requirement was removed to satisfy the length limit
