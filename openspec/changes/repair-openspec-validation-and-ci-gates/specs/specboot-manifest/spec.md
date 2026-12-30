# specboot-manifest Specification

## Purpose

Record what the Specboot manifest and archive state guarantee: declared
framework metadata, the archive manifest that traces every archived change,
and the verification and adversarial evidence attached to each manifest entry.

## ADDED Requirements

### Requirement: Archived verification evidence is change-matched and immutable

Each `openspec/state/manifest.json` entry that records `verification` MUST
reference a `verify-results.json` whose `change` field equals the entry's
`change_name`, and whose `status` and `timestamp` equal the values recorded in
the manifest. For the repaired entry `nginx-custom-404-coolify` the evidence
MUST be an immutable snapshot stored under the archived change folder.

#### Scenario: manifest entry references matching evidence
- **Given** the manifest entry with `change_name: nginx-custom-404-coolify`
- **When** its `verification.source` path is resolved and parsed as JSON
- **Then** the JSON `change` field equals `nginx-custom-404-coolify`
- **And** the JSON `status` and `timestamp` equal the manifest `verification` values

#### Scenario: evidence snapshot is not overwritten by later verify runs
- **Given** the snapshot under `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/verify-results.json`
- **When** the verify flow runs for a different change and rewrites `openspec/state/verify-results.json`
- **Then** the archived snapshot keeps `change: nginx-custom-404-coolify`
- **And** the manifest entry still resolves to matching evidence

### Requirement: Archived manifest entries resolve to archived change artifacts

The `nginx-custom-404-coolify` manifest entry MUST have a corresponding
archived change directory under `openspec/changes/archive/` containing
`proposal.md`, `design.md`, `tasks.md` and the spec deltas for
`deployment-config` and `error-page-404`. Its `specs_applied` MUST list the
capabilities actually present in those deltas.

#### Scenario: archived artifacts exist for the repaired change
- **Given** `openspec/state/manifest.json` lists `nginx-custom-404-coolify`
- **When** `openspec/changes/archive/` is searched for that change
- **Then** a dated folder `*-nginx-custom-404-coolify` exists
- **And** it contains `proposal.md`, `design.md`, `tasks.md` and delta specs for `deployment-config` and `error-page-404`

#### Scenario: applied specs match archived deltas
- **Given** the manifest entry for `nginx-custom-404-coolify`
- **When** `specs_applied` is compared with the delta folders in the archived change
- **Then** the lists contain the same capabilities
- **And** the archived `deployment-config` delta states the nginx custom 404 requirement
