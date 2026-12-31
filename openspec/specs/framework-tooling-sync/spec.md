# framework-tooling-sync Specification

## Purpose
Tracks how the project stays synchronized with the Specboot framework: `.specboot.json` declares the framework version matching the installed package, framework-owned files update only through `specboot update` (preserving a custom `ci.yml`), `specboot.sh --ci` is the authoritative audit, and project infrastructure files remain project-owned and are not meant to be edited ad hoc.
## Requirements
### Requirement: Project declares framework version via `.specboot.json`

The project MUST declare the required Specboot framework version in
`.specboot.json` under `frameworkVersion` (SemVer), and the declared version
MUST match the installed framework version, resolved node_modules-first
(`node_modules/@gabrielzavando/specboot/package.json`) since 0.11.0 so the root
`package.json` does not shadow it.

#### Scenario: .specboot.json exists with valid frameworkVersion
- **Given** the project upgraded to Specboot v0.11.1
- **When** `cat .specboot.json` is executed
- **Then** the file contains a `frameworkVersion` field with value `"0.11.1"`
- **And** the file is valid JSON

#### Scenario: validate-specboot.sh passes with matching version
- **Given** `.specboot.json` declares `frameworkVersion: "0.11.1"` and the installed package is `0.11.1`
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 0
- **And** the output reports "frameworkVersion (0.11.1) coincide con la instalada (0.11.1)"

### Requirement: Framework version mismatch severity

This project MUST declare `frameworkVersion: "0.11.1"`. A declared version
lower than the installed is a non-blocking warning; a declared version greater
than the installed is a hard error.

#### Scenario: declared version newer than installed is a hard error
- **Given** `.specboot.json` declares `frameworkVersion: "0.12.0"` but the installed framework is `0.11.1`
- **When** `bash validate-specboot.sh` is run
- **Then** exit code is 1
- **And** the output reports "frameworkVersion (0.12.0) es mayor que la versión instalada (0.11.1)"

### Requirement: Framework-owned files are intocable and updated via `specboot update`

Framework-owned (intocable) files MUST be updated only via `specboot update`
from the installed package: `AGENTS.md`, `specboot.sh`, `check-refs.sh`,
`validate-specboot.sh`, `release-bump.sh`, `Makefile` (local overrides only in
the documented `LOCAL ADAPTATIONS` block), `ai-specs/`, `templates/ci/`,
`templates/github/`, `.opencode/agents/`, `.opencode/commands/`, and
`scripts/read-json-field.mjs`.

#### Scenario: specboot update replaces only intocable files
- **Given** the project has local edits in `src/pages/index.astro` and the framework is upgraded
- **When** `bash node_modules/@gabrielzavando/specboot/specboot.sh update --yes` is run
- **Then** the intocable files are replaced with the v0.11.1 versions
- **And** `src/pages/index.astro` is unchanged

#### Scenario: new intocable files are created by update
- **Given** the project is upgraded from v0.1.2
- **When** `specboot update --yes` runs
- **Then** `release-bump.sh`, `scripts/read-json-field.mjs`,
  `docs/openspec-tasks-mandatory-steps.md` and `docs/tdd-failure-protocol.md` exist
- **And** a backup exists in `.specboot-backup-*/`

### Requirement: Framework-owned docs and PR template are intocable

The framework-owned documentation and PR template MUST be updated only via
`specboot update`: `docs/base-standards.md`, `docs/framework-contract.md`,
`docs/docs-standard.md`, `docs/specboot-json-standard.md`,
`docs/versioning-standard.md`, `docs/openspec-tasks-mandatory-steps.md`,
`docs/tdd-failure-protocol.md`, and `.github/pull_request_template.md`.

#### Scenario: framework-owned docs are restored by update
- **Given** a framework-owned doc under `docs/` was modified locally
- **When** `specboot update --yes` runs
- **Then** the framework-owned docs and PR template are replaced with the installed versions
- **And** project-owned docs under `docs/project/` are untouched

### Requirement: Custom ci.yml is preserved by the tri-state policy

Since v0.11.0 the consumer `.github/workflows/ci.yml` follows a tri-state safe
policy: missing → install the template; exact template match → idempotent
no-op; known distributed variant → back up and repair; modified or foreign
content → preserved byte-for-byte with a non-blocking warning. The project's
`ci.yml` is custom and MUST be preserved; `src/`, `docs/project/`, `docs/api/`,
`docs/data-model/` and `openspec/` are never touched.

#### Scenario: custom ci.yml is preserved by the tri-state policy
- **Given** `.github/workflows/ci.yml` is a project-owned workflow (custom, not a known distributed variant)
- **When** `specboot update --yes` runs
- **Then** `ci.yml` remains byte-for-byte intact
- **And** the update emits a non-blocking warning and exits 0

### Requirement: `bash specboot.sh --ci` is the authoritative project audit

`bash specboot.sh --ci` MUST pass with exit 0 on every project state. Since
v0.11.0 it validates the directory it was invoked from (the consumer project
when run from `node_modules`); checks for referential integrity,
`.specboot.json` schema, file structure, placeholders, skills, examples, hooks
and CI/CD remain unchanged.

#### Scenario: specboot --ci passes on a healthy upgraded project
- **Given** a project with all intocable files at v0.11.1 and no placeholders in docs
- **When** `bash specboot.sh --ci` is run
- **Then** exit code is 0
- **And** the output reports 0 errors, including the permission/command contract validators

#### Scenario: --init validates the invocation directory (consumer mode)
- **Given** the project root is the current directory
- **When** `bash node_modules/@gabrielzavando/specboot/specboot.sh --init` is run
- **Then** the REQUIRED_FILES of v0.11.1 are checked against the project root
- **And** exit code is 0 when all required files exist

### Requirement: Specboot contract validators

`specboot.sh --ci` MUST include `validate-agent-permissions.mjs` (permission
semantics of `.opencode/agents/*.md` against `docs/agent-permission-contracts.yml`)
and `validate-command-contracts.mjs` (front-matter command→agent contracts); a
contract mismatch MUST fail with exit 1.

#### Scenario: permission contract mismatch is a hard error
- **Given** `.opencode/agents/build.md` declares a permission not allowed by the agent contracts
- **When** `bash specboot.sh --ci` is run
- **Then** exit code is 1
- **And** the output reports "Descalce de contratos de permisos de agentes"

### Requirement: Project infrastructure files are intocable

The root-level `Dockerfile` and `.dockerignore` MUST be treated as
**project-owned intocable** infrastructure files (capability `deployment-config`):
ad-hoc local edits are a contract violation, and any change MUST follow the
OpenSpec SDD flow (update the OpenSpec artifacts first, then the code).

#### Scenario: Dockerfile y .dockerignore registrados como intocables del proyecto
- **Given** la capability `framework-tooling-sync` está sincronizada con el
  change `add-dockerfile`
- **When** se revisa `openspec/specs/framework-tooling-sync/spec.md`
- **Then** declara `Dockerfile` y `.dockerignore` como archivos intocables del
  proyecto
- **And** los cambios en ellos exigen actualizar los artefactos OpenSpec primero

### Requirement: Project infrastructure files are not framework-owned

`Dockerfile` and `.dockerignore` are **NOT framework-owned**: `specboot update`
MUST never create, replace or delete them (they are not part of the distributed
`@gabrielzavando/specboot` package), unlike the framework-owned intocable files
listed in framework-tooling-sync.

#### Scenario: specboot update never touches project infrastructure files
- **Given** el proyecto tiene `Dockerfile` y `.dockerignore` en la raíz con
  contenido local del proyecto
- **When** `specboot update --yes` se ejecuta
- **Then** `Dockerfile` y `.dockerignore` permanecen intactos
- **And** solo los archivos framework-owned intocables se reemplazan
