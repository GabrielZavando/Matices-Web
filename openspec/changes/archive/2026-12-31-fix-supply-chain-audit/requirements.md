# Requirements: fix H-05 supply-chain audit

> Change: `fix-supply-chain-audit` | Ticket DEPS-AUDIT-002.
> Each requirement maps to scenarios in `scenarios.md` and to the delta spec
> under `specs/supply-chain-overrides/spec.md`.

## REQ-001: High and critical advisories are remediated through pnpm.overrides
`package.json` `pnpm.overrides` MUST pin `vite >=8.3.7`,
`cross-spawn >=7.1.1 <8`, `ws >=8.23.0` and `http-cache-semantics >=4.3.0`;
the lockfile MUST resolve the patched versions and
`pnpm audit --audit-level=high` MUST exit 0.
- Scenarios: SC-001, SC-002, SC-003, SC-004, SC-005

## REQ-002: domutils is resolved transitively through the css-select@6 override
`pnpm.overrides` MUST contain `"css-select@6": "^7.0.0"` and no `domutils`
advisory GHSA may be suppressed in `auditConfig.ignoreGhsas`.
- Scenarios: SC-006, SC-007

## REQ-003: Pre-existing overrides and audit gates remain untouched
The 13 unrelated pre-existing `pnpm.overrides` entries (excluding `js-yaml`)
MUST keep their exact values; `ignoreGhsas` MUST stay exactly
`["GHSA-ch52-4w7c-c8xp"]`; the audit target and threshold MUST NOT be weakened.
- Scenarios: SC-008, SC-009

## REQ-004: js-yaml override covers GHSA-2xrw-5p2q-h55j without suppression
`pnpm.overrides["js-yaml"]` MUST be raised to `^4.3.3` (floor `>=4.3.3`) and
`ignoreGhsas` MUST NOT contain `GHSA-2xrw-5p2q-h55j`.
- Scenarios: SC-010

> Numeración: convención del repo verificada en archived changes (p. ej.
> `2026-10-10-add-dockerfile/requirements.md`): un REQ agrupa ≥1 scenario, no
> existe relación 1:1 obligatoria; se añade REQ-004 específico para SC-010.
