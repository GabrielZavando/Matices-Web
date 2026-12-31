# Tasks: fix H-05 supply-chain audit

> Change: `fix-supply-chain-audit` | Ticket DEPS-AUDIT-002.
> TDD: contract test first (RED), then overrides + lockfile (GREEN), then
> empirical audit/regression verification. Layer: infrastructure.
> Base branch: `fix/supply-chain-audit` from `main` (`5fe96a1`, Change ①
> unmerged). Do not reformat unrelated `pnpm.overrides` entries.

## Phase 1: RED — Contract test first (TDD)

- [x] **T-001: Add supply-chain overrides contract test**
  - Create `src/lib/supplyChainOverrides.spec.ts` (Vitest, TypeScript
    strictest, no `any`; parses `package.json` JSON and reads the `Makefile`).
  - Assert `pnpm.overrides` has `vite` minimum ≥ `8.3.7` (SC-001),
    `cross-spawn` minimum ≥ `7.1.1` with an explicit `<8` upper bound
    (SC-002), `ws` ≥ `8.23.0` (SC-003), `http-cache-semantics` ≥ `4.3.0`
    (SC-004) (REQ-001).
  - Assert `css-select@6` override exists with major ≥ 7 (SC-006) and
    `auditConfig.ignoreGhsas` contains no domutils GHSA
    (`GHSA-42h4-gpjh-8xhf`, `GHSA-67qx-9g9r-35qr`) (SC-007) (REQ-002).
  - Assert the 14 pre-existing overrides keep their exact values (SC-008),
    `ignoreGhsas` is exactly `["GHSA-ch52-4w7c-c8xp"]`, and the `Makefile`
    `audit` target keeps `pnpm audit --audit-level=high` without `|| true`
    (SC-009) (REQ-003).
  - Do NOT invoke `pnpm audit` or `pnpm install` from the test.
  - Run `npx vitest run src/lib/supplyChainOverrides.spec.ts` and confirm RED
    against the current `package.json` (`vite >=8.3.3`, 4 overrides missing).
  - **Priority**: high
  - **Estimate**: 40m
  - **Layer**: infrastructure
  - **Suggested Path**: `src/lib/supplyChainOverrides.spec.ts`
  - **Test Path**: `src/lib/supplyChainOverrides.spec.ts`

## Phase 2: GREEN — Overrides and lockfile

- [x] **T-002: Apply the 5 surgical override edits to package.json**
  - Replace `"vite": ">=8.3.3"` with `"vite": ">=8.3.7"`.
  - Add after `"zod": ">=4.6.6"`: `"cross-spawn": ">=7.1.1 <8"`,
    `"ws": ">=8.23.0"`, `"http-cache-semantics": ">=4.3.0"`,
    `"css-select@6": "^7.0.0"`.
  - Do not change any other override, `auditConfig`, or formatting
    (REQ-001, REQ-002, REQ-003).
  - Verify `git diff package.json` shows only those 5 entries.
  - **Priority**: high
  - **Estimate**: 15m
  - **Layer**: infrastructure
  - **Suggested Path**: `package.json`
  - **Test Path**: `src/lib/supplyChainOverrides.spec.ts`

- [x] **T-003: Regenerate the lockfile and confirm resolved versions**
  - Run `pnpm install`; confirm lockfile updated and no peer errors.
  - Confirm with `pnpm why`: `vite 8.4.6`, `cross-spawn 7.1.2`,
    `ws 8.23.4`, `http-cache-semantics 4.3.0`, and
    `domutils 4.1.2` via `astro → svgo → css-select 7` (REQ-001, REQ-002).
  - Run `npx vitest run src/lib/supplyChainOverrides.spec.ts` and confirm
    GREEN.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `pnpm-lock.yaml`
  - **Test Path**: `src/lib/supplyChainOverrides.spec.ts`

- [x] **T-003b: Bump js-yaml override for GHSA-2xrw-5p2q-h55j**
  - RED: adjust SC-008 to 13 untouched pre-existing overrides + js-yaml in
    `^4.3.3`/`>=4.3.3`; add SC-010 (js-yaml floor ≥ 4.3.3, no
    `GHSA-2xrw-5p2q-h55j` in `ignoreGhsas`) (REQ-004, SC-010).
  - GREEN: `"js-yaml": "^4.3.2"` → `"^4.3.3"` in `package.json`; `pnpm install`;
    `pnpm why js-yaml` resolves 4.3.3 across all branches; contract test 9/9.
  - Re-ran T-004: `pnpm audit --audit-level=high` → exit 0 (16 findings:
    3 low, 13 moderate, 0 high, 0 critical) (SC-005).
  - **Priority**: high
  - **Estimate**: 30m
  - **Layer**: infrastructure
  - **Suggested Path**: `package.json`
  - **Test Path**: `src/lib/supplyChainOverrides.spec.ts`

## Phase 3: Verification

- [x] **T-004: Confirm the audit gate exits clean**
  - Run `pnpm audit --audit-level=high` and confirm exit 0 with 0 critical
    and 0 high findings (expected: 16 findings — 13 moderate, 3 low)
    (REQ-001, SC-005).
  - Re-executed after T-003b: exit 0, 16 findings (3 low, 13 moderate;
    0 high, 0 critical).
  - **Priority**: high
  - **Estimate**: 10m
  - **Layer**: infrastructure
  - **Suggested Path**: `package.json`
  - **Test Path**: no aplica (comando `pnpm audit --audit-level=high`; CI `security-audit` es el gate autoritativo)

- [x] **T-005: Full local regression**
  - Run `pnpm build` (expect 9 pages, 65/65 images optimized), `pnpm test`
    (expect 19 files / 128 tests on this branch), `npx astro check`
    (expect 0 errors, 0 warnings, 4 pre-existing hints), and
    `bash check-refs.sh`; all must pass.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `package.json`
  - **Test Path**: `src/lib/supplyChainOverrides.spec.ts`

- [x] **T-006: Run `/verify` and `/adversarial-review` for this change**
  - Produce `openspec/state/verify-results.json` for
    `fix-supply-chain-audit` with PASS evidence for SC-001 to SC-010
    (SC-005 cited from T-004 command output) and PASS status enum only.
  - Produce `openspec/state/adversarial-result.json` with a SHIP verdict;
    record the known pre-existing out-of-scope items (H-06 `deploy.yml`,
    H-08 docs) without blocking.
  - Snapshot the verification evidence inside the change folder for the
    post-cut-off immutable evidence policy.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `openspec/state/verify-results.json`
  - **Test Path**: `src/lib/supplyChainOverrides.spec.ts`

## Mandatory Steps

> **Rol de este documento**: es la **fuente única de verdad** del checklist
> obligatorio de implementación del ciclo SDD. El skill `plan-change` **inyecta
> su contenido** como sección `## Mandatory Steps` en todo `tasks.md` generado
> (leyéndolo en el momento de generación), de modo que la checklist viaja dentro
> del artefacto que el agente `build` ejecuta. Editar aquí actualiza todo
> `tasks.md` generado después; no duplicar esta lista dentro de skills ni
> agentes.

Esta checklist es **obligatoria, no sugerida**. Aplica a toda tarea de
implementación ejecutada vía `/apply`, tanto en el propio framework Specboot
(dogfooding) como en cualquier proyecto consumidor.

### Pre-implementación

Antes de escribir la primera línea de la tarea actual:

- [ ] La **rama activa** sigue la convención vigente del proyecto (ej.
  `feature/*`, `fix/*`); trabajar sobre ella, nunca directamente sobre la rama
  principal.
- [ ] Estado **git limpio**: sin cambios sin commitear (ni staged) antes de
  empezar; si hay trabajo en curso, resolverlo primero.

### Durante la implementación

- [ ] **Test nuevo que falla antes de implementar (RED)**: escribir el test del
  escenario (`SC-NNN`) y verificar que falla antes de escribir código de
  producción.
- [ ] Ejecutar los **tests unitarios del módulo** tocado mientras se itera
  (ciclo RED-GREEN-REFACTOR), no solo al final.

### Post-implementación

Antes de dar la tarea por cerrada:

- [ ] **Ejecutar `verify`**: la verificación del change corre y produce
  evidencia persistente (`openspec/state/verify-results.json`).
- [ ] **Ejecutar `adversarial-review`**: la auditoría adversarial corre y
  produce veredicto persistente (`openspec/state/adversarial-result.json`).

> Ambos pasos post alimentan los gates duros de `/commit` (M-901): sin
> `PASS` + `SHIP` vigentes para el change activo, el commit bloquea.
