# specboot-manifest Specification

## Purpose
Defines the schema and validation expectations for `.specboot.json`, the project's declaration of framework integration: required fields (`frameworkVersion`, existing `services`, known `stack` values) drive validation, Make tooling and linter selection, while optional metadata (`name`, `description`, `extraStandards`, `layers`) is accepted with type rules.

## Requirements

### Requirement: Required fields in `.specboot.json`

The `.specboot.json` file MUST contain the following required fields:
`frameworkVersion` (SemVer string), `services` (array of strings, each
pointing to an existing path), and `stack` (string or array of strings,
each value from the set `{node, python, framework}`).

This project declares `frameworkVersion: "0.11.1"`, `services: ["."]` and
`stack: ["node"]`.

#### Scenario: minimum valid .specboot.json
- **Given** a project that declares framework integration
- **When** `.specboot.json` declares
  ```json
  {
    "frameworkVersion": "0.11.1",
    "name": "matices-web",
    "services": ["."],
    "stack": ["node"]
  }
  ```
- **Then** `bash validate-specboot.sh` exits 0
- **And** the required fields are all present and non-empty

#### Scenario: missing frameworkVersion is a hard error
- **Given** `.specboot.json` without `frameworkVersion`
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 1
- **And** the output reports "Faltan campos requeridos: frameworkVersion"

#### Scenario: frameworkVersion matches the node_modules package
- **Given** `.specboot.json` declares `frameworkVersion: "0.11.1"` and `node_modules/@gabrielzavando/specboot/package.json` has `version: "0.11.1"`
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 0
- **And** the version comparison reports equality (no shadowing by the root `package.json`)

### Requirement: `services` paths must exist on the filesystem

Every entry in the `services` array MUST be a path that exists relative to
the project root. The string `"."` denotes the project root itself (valid
for single-service projects like Matices Web). Any other path that does not
exist triggers a hard error.

#### Scenario: services = ["."] is valid for a single-service project
- **Given** a project where all code lives at the root
- **When** `.specboot.json` declares `"services": ["."]`
- **Then** `bash validate-specboot.sh` exits 0
- **And** the output reports "Todas las rutas de services existen."

#### Scenario: services with non-existent path is a hard error
- **Given** `.specboot.json` declares `"services": ["backend", "frontend"]`
- **And** only `src/` exists at the project root
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 1
- **And** the output reports "services contiene rutas inexistentes: backend, frontend"

### Requirement: `stack` value determines Make targets and linter selection

The `stack` field (string or array) MUST contain values from the
allowed set. Each value drives a different set of Make targets and
linter configurations:
- `"node"` enables ESLint (`.astro`, backend, frontend), dependency-cruiser,
  madge, and pnpm/npm install/test/build/audit.
- `"python"` enables ruff and import-linter.
- `"framework"` enables only the framework self-check (no application linting).

The Matices Web project declares `["node"]` (Astro 6, TypeScript).

#### Scenario: stack = ["node"] enables Astro ESLint
- **Given** `.specboot.json` declares `"stack": ["node"]`
- **When** `make solid-lint` is run
- **Then** ESLint runs with the Astro config (`templates/ci/eslintrc.astro.js`)
- **And** dependency-cruiser runs (if a config exists)

#### Scenario: stack = "framework" skips application linting
- **Given** `.specboot.json` declares `"stack": "framework"`
- **When** `make solid-lint` is run
- **Then** the Make target exits 0 with a message "stack 'framework' no incluye node/python — saltando análisis de app"

### Requirement: Optional fields `name`, `description`, `extraStandards`, `layers`

`.specboot.json` MUST accept optional fields conforming to their types: `name`
(string, metadata only), `description` (string, free-text metadata only),
`extraStandards` (array of paths under `docs/`), and `layers` (object mapping
service name to array of layer labels, used by `plan-change`).

#### Scenario: extraStandards with non-docs path is silently ignored
- **Given** `.specboot.json` declares `"extraStandards": ["README.md"]` (not under `docs/`)
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 0 (extraStandards paths are not validated by the current version of the script)
- **And** AGENTS.md does NOT load `README.md` as a standard (only `docs/*` paths are routed via the bridge)

#### Scenario: layers is an object (not array) when present
- **Given** `.specboot.json` declares
  ```json
  "layers": { "backend": ["domain", "application", "infrastructure"] }
  ```
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 0
- **And** the output reports "layers es un objeto válido."

### Requirement: Matices Web omits optional framework metadata

The Matices Web `.specboot.json` MUST omit `extraStandards` (the default
`AGENTS.md` bridge already covers the context) and `layers` (single-layer Astro
project; layers follow folder convention). `validate-specboot.sh` MUST only
verify that `layers` is an object when present.

#### Scenario: project omits optional metadata fields
- **Given** the project `.specboot.json` without `extraStandards` or `layers`
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 0
- **And** absent optional fields are accepted without error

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
