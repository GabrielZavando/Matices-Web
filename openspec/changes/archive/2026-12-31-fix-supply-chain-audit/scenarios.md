# Scenarios: fix H-05 supply-chain audit

> Change: `fix-supply-chain-audit` | Ticket DEPS-AUDIT-002.
> Scenario IDs are stable and referenced from `tasks.md`, delta specs and the
> contract test names.

### SC-001: vite override reaches the patched floor
- **Given** `package.json` `pnpm.overrides`
- **When** the `vite` entry is inspected
- **Then** its minimum version is at least `8.3.7`
- **And** it is not the outdated `>=8.3.3`

### SC-002: cross-spawn override is patched and capped below major 8
- **Given** `package.json` `pnpm.overrides`
- **When** the `cross-spawn` entry is inspected
- **Then** its minimum version is at least `7.1.1`
- **And** it declares an explicit upper bound below `8`

### SC-003: ws override reaches the patched floor
- **Given** `package.json` `pnpm.overrides`
- **When** the `ws` entry is inspected
- **Then** its minimum version is at least `8.23.0`

### SC-004: http-cache-semantics override reaches the patched floor
- **Given** `package.json` `pnpm.overrides`
- **When** the `http-cache-semantics` entry is inspected
- **Then** its minimum version is at least `4.3.0`

### SC-005: audit gate exits clean after applying the override set
- **Given** dependencies installed with the override set (`pnpm install`)
- **When** `pnpm audit --audit-level=high` is executed
- **Then** the command exits with code 0
- **And** the report contains 0 critical and 0 high findings

### SC-006: css-select@6 override points at major 7
- **Given** `package.json` `pnpm.overrides`
- **When** the `css-select@6` entry is inspected
- **Then** the entry exists with a range at major `7` or higher
- **And** it is not missing

### SC-007: domutils advisories are not suppressed
- **Given** `package.json` `pnpm.auditConfig.ignoreGhsas`
- **When** the list is inspected
- **Then** it does not contain GHSA-42h4-gpjh-8xhf
- **And** it does not contain GHSA-67qx-9g9r-35qr

### SC-008: unrelated overrides keep their values
- **Given** the 13 pre-existing `pnpm.overrides` entries excluding `js-yaml`
- **When** the overrides block is inspected after the change
- **Then** each entry keeps its original value
- **And** no entry was reformatted or removed

### SC-009: audit config and gate remain strict
- **Given** `package.json` `pnpm.auditConfig` and the `Makefile` `audit` target
- **When** they are inspected after the change
- **Then** `ignoreGhsas` is exactly `["GHSA-ch52-4w7c-c8xp"]`
- **And** `make audit` still runs `pnpm audit --audit-level=high` without `|| true`

### SC-010: js-yaml override floor covers GHSA-2xrw-5p2q-h55j
- **Given** `package.json` `pnpm.overrides` and `pnpm.auditConfig.ignoreGhsas`
- **When** the `js-yaml` override and the ignored advisory list are inspected
- **Then** the `js-yaml` override floor is at least `4.3.3`
- **And** `ignoreGhsas` does not contain `GHSA-2xrw-5p2q-h55j`
