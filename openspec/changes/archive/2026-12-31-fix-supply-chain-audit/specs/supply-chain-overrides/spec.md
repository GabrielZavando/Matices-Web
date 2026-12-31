# supply-chain-overrides Specification

## Purpose

Locks the pnpm override set that remediates the H-05 critical and high supply-chain advisories without suppressing findings. It defines the patched version floors, the upper bound that prevents a future major jump in `cross-spawn`, the indirect `css-select@6` → `domutils` resolution, and the invariants that keep unrelated overrides and the audit gate untouched.

## ADDED Requirements

### Requirement: High and critical advisories are remediated through pnpm.overrides

`package.json` `pnpm.overrides` MUST pin `vite` at `>=8.3.7`, `cross-spawn` at `>=7.1.1 <8`, `ws` at `>=8.23.0` and `http-cache-semantics` at `>=4.3.0`. The lockfile MUST resolve `vite >=8.3.7`, `cross-spawn 7.x >=7.1.1`, `ws >=8.23.0` and `http-cache-semantics >=4.3.0`, and `pnpm audit --audit-level=high` MUST exit 0.

#### Scenario: vite override reaches the patched floor
- **Given** `package.json` `pnpm.overrides`
- **When** the `vite` entry is inspected
- **Then** its minimum version is at least `8.3.7`
- **And** it is not the outdated `>=8.3.3`

#### Scenario: cross-spawn override is patched and capped below major 8
- **Given** `package.json` `pnpm.overrides`
- **When** the `cross-spawn` entry is inspected
- **Then** its minimum version is at least `7.1.1`
- **And** it declares an explicit upper bound below `8`

#### Scenario: ws override reaches the patched floor
- **Given** `package.json` `pnpm.overrides`
- **When** the `ws` entry is inspected
- **Then** its minimum version is at least `8.23.0`

#### Scenario: http-cache-semantics override reaches the patched floor
- **Given** `package.json` `pnpm.overrides`
- **When** the `http-cache-semantics` entry is inspected
- **Then** its minimum version is at least `4.3.0`

#### Scenario: audit gate exits clean after applying the override set
- **Given** dependencies installed with the override set (`pnpm install`)
- **When** `pnpm audit --audit-level=high` is executed
- **Then** the command exits with code 0
- **And** the report contains 0 critical and 0 high findings

### Requirement: domutils is resolved transitively through the css-select@6 override

`pnpm.overrides` MUST contain `"css-select@6": "^7.0.0"` so consumers of
`css-select@6` (astro → svgo) resolve `css-select 7` and `domutils >=4.1.0`.
No `domutils` advisory GHSA MUST be suppressed in
`pnpm.auditConfig.ignoreGhsas`.

#### Scenario: css-select@6 override points at major 7
- **Given** `package.json` `pnpm.overrides`
- **When** the `css-select@6` entry is inspected
- **Then** the entry exists with a range at major `7` or higher
- **And** it is not missing

#### Scenario: domutils advisories are not suppressed
- **Given** `package.json` `pnpm.auditConfig.ignoreGhsas`
- **When** the list is inspected
- **Then** it does not contain GHSA-42h4-gpjh-8xhf
- **And** it does not contain GHSA-67qx-9g9r-35qr

### Requirement: Pre-existing overrides and audit gates remain untouched

Thirteen unrelated `pnpm.overrides` entries MUST keep their exact values
(`svgo`, `fast-uri`, `postcss`, `nanoid`, `sharp`, `smol-toml`,
`brace-expansion`, `devalue`, `source-map-js`, `yaml`,
`postcss-selector-parser`, `undici`, `zod`). `pnpm.auditConfig.ignoreGhsas`
MUST keep only `GHSA-ch52-4w7c-c8xp`, and the `Makefile` `audit` target and
`--audit-level=high` threshold MUST NOT be weakened.

#### Scenario: unrelated overrides keep their values
- **Given** the 13 pre-existing `pnpm.overrides` entries excluding `js-yaml`
- **When** the overrides block is inspected after the change
- **Then** each entry keeps its original value
- **And** no entry was reformatted or removed

#### Scenario: audit config and gate remain strict
- **Given** `package.json` `pnpm.auditConfig` and the `Makefile` `audit` target
- **When** they are inspected after the change
- **Then** `ignoreGhsas` is exactly `["GHSA-ch52-4w7c-c8xp"]`
- **And** `make audit` still runs `pnpm audit --audit-level=high` without `|| true`

### Requirement: js-yaml override covers GHSA-2xrw-5p2q-h55j without suppression

`pnpm.overrides["js-yaml"]` MUST be `^4.3.3` (floor `>=4.3.3`) so `js-yaml`
resolves to a patched release for GHSA-2xrw-5p2q-h55j (CVE-2026-162278), and
`pnpm.auditConfig.ignoreGhsas` MUST NOT contain `GHSA-2xrw-5p2q-h55j`.

#### Scenario: js-yaml override floor covers GHSA-2xrw-5p2q-h55j
- **Given** `package.json` `pnpm.overrides` and `pnpm.auditConfig.ignoreGhsas`
- **When** the `js-yaml` override and the ignored advisory list are inspected
- **Then** the `js-yaml` override floor is at least `4.3.3`
- **And** `ignoreGhsas` does not contain `GHSA-2xrw-5p2q-h55j`
