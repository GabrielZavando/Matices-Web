# Tasks: repair OpenSpec validation and CI gates

> Change: `repair-openspec-validation-and-ci-gates` | Ticket AUDIT-REMEDIATION-001.
> TDD: contract tests first (RED), then specs/CI/manifest changes (GREEN).
> Services root: `.` (`.specboot.json` `services: ["."]`).
> Out of scope: dependency overrides, `deploy.yml`, docs sync, test decoupling.

## Phase 1: RED — Contract tests first (TDD)

- [x] **T-001: Add strict-compliance contract test for main specs**
  - Create `src/lib/openspecSpecsStrict.spec.ts` (Vitest, TypeScript strictest,
    no `any`; file-reading contract pattern from `src/lib/dockerfile.spec.ts`).
  - Assert every `openspec/specs/*/spec.md` has a `## Purpose` not matching the
    `TBD - created by archiving change ...` placeholder and at least 50 chars
    (REQ-001, SC-001, SC-002).
  - Assert every requirement body (text between `### Requirement:` and first
    `#### Scenario:`) is ≤500 chars and contains SHALL or MUST; include a
    fixture-check for the 501-char boundary (REQ-002, SC-003, SC-004).
  - Assert per-capability scenario counts are ≥ the baseline map recorded at
    propose time and that no original scenario name is dropped
    (REQ-003, SC-005, SC-006).
  - Add a guarded version check: assert `.github/workflows/ci.yml` pins
    `@fission-ai/openspec@2.3.0` matching `EXPECTED_OPENSPEC_VERSION`; if the
    `openspec` CLI is resolvable, run `openspec --version` and fail on mismatch;
    if the CLI is unavailable, emit a clear diagnostic message (no failure).
  - Run `npx vitest run src/lib/openspecSpecsStrict.spec.ts` and confirm RED
    (21 placeholder purposes, 22 overlong requirements).
  - **Priority**: high
  - **Estimate**: 45m
  - **Layer**: infrastructure
  - **Suggested Path**: `src/lib/openspecSpecsStrict.spec.ts`
  - **Test Path**: `src/lib/openspecSpecsStrict.spec.ts`

- [x] **T-002: Add CI workflow contract test**
  - Create `src/lib/ciWorkflow.spec.ts` parsing `.github/workflows/ci.yml` as
    text/YAML without new dependencies.
  - Assert an `openspec-validate` job exists with a step whose run command
    matches `openspec validate --all --strict` (REQ-004, SC-007).
  - Assert `build.needs` includes `openspec-validate`, `lint` and `test`
    (REQ-004, SC-008).
  - Assert the `build` job has no `if: always()` and no `continue-on-error: true`,
    and that `upload-artifact` stays inside the `build` job (REQ-005, SC-009,
    SC-010).
  - Run `npx vitest run src/lib/ciWorkflow.spec.ts` and confirm RED.
  - **Priority**: high
  - **Estimate**: 30m
  - **Layer**: infrastructure
  - **Suggested Path**: `src/lib/ciWorkflow.spec.ts`
  - **Test Path**: `src/lib/ciWorkflow.spec.ts`

- [x] **T-003: Add manifest evidence integrity contract test**
  - Create `src/lib/openspecManifest.spec.ts` reading
    `openspec/state/manifest.json`.
  - Assert the `nginx-custom-404-coolify` entry's `verification.source`
    resolves to a JSON file with `change === 'nginx-custom-404-coolify'` and
    matching `status`/`timestamp` (REQ-006, SC-011).
  - Assert the evidence file lives under the archived change folder so later
    verify runs cannot overwrite it (REQ-006, SC-012).
  - Assert an archived folder `openspec/changes/archive/*-nginx-custom-404-coolify`
    exists with `proposal.md`, `design.md`, `tasks.md`, and spec deltas for
    `deployment-config` and `error-page-404`, and that `specs_applied` matches
    (REQ-007, SC-013, SC-014).
  - Run `npx vitest run src/lib/openspecManifest.spec.ts` and confirm RED.
  - **Priority**: high
  - **Estimate**: 30m
  - **Layer**: infrastructure
  - **Suggested Path**: `src/lib/openspecManifest.spec.ts`
  - **Test Path**: `src/lib/openspecManifest.spec.ts`

- [x] **T-004: Add nginx custom-404 contract test (evidence for re-verify)**
  - Create `src/lib/nginxConfig.spec.ts` asserting `nginx/default.conf`
    declares `error_page 404 /404.html;`, `try_files $uri $uri/ =404;` and
    `root /usr/share/nginx/html;`, and that the `Dockerfile` runner stage
    copies `nginx/default.conf` to `/etc/nginx/conf.d/default.conf`, runs
    `nginx -t`, and copies `/app/dist` to `/usr/share/nginx/html` (mapping in
    `design.md` §3 "Scenario-to-assertion mapping").
  - Also create `src/lib/errorPage404.spec.ts` asserting `src/pages/404.astro`
    contains the approved description copy from commit `4b9292f` (covers
    reconstructed scenario SC-004, which `nginxConfig.spec.ts` does not own).
  - Run `npx vitest run src/lib/nginxConfig.spec.ts src/lib/errorPage404.spec.ts`
    and record the result (green against the already-merged configuration;
    becomes executable evidence for the `nginx-custom-404-coolify` re-verify).
  - **Priority**: high
  - **Estimate**: 30m
  - **Layer**: infrastructure
  - **Suggested Path**: `src/lib/nginxConfig.spec.ts`, `src/lib/errorPage404.spec.ts`, `src/pages/404.astro` (read-only)
  - **Test Path**: `src/lib/nginxConfig.spec.ts`, `src/lib/errorPage404.spec.ts`

## Phase 2: GREEN — OpenSpec main-spec strict compliance

- [x] **T-005: Author Purpose sections for the 21 placeholder specs**
  - Replace the `TBD - created by archiving change ...` sentence directly in
    `openspec/specs/<capability>/spec.md` for every capability except
    `error-page-404` (which already has an authored Purpose at
    `openspec/specs/error-page-404/spec.md:4-5`) (REQ-001, SC-001).
  - Each Purpose: 1–3 sentences, English, ≥50 chars, describes what the
    capability guarantees, no normative MUST/SHALL duplicated from requirements.
  - Run `npx vitest run src/lib/openspecSpecsStrict.spec.ts` and confirm the
    Purpose assertions turn green.
  - **Priority**: high
  - **Estimate**: 60m
  - **Layer**: docs
  - **Suggested Path**: `openspec/specs/brand-design-system/spec.md`, `openspec/specs/build-config/spec.md`, `openspec/specs/code-correctness/spec.md`, `openspec/specs/contact-form-a11y/spec.md`, `openspec/specs/contact-lead-contract/spec.md`, `openspec/specs/dependency-security/spec.md`, `openspec/specs/deployment-config/spec.md`, `openspec/specs/floating-badges/spec.md`, `openspec/specs/footer-cta/spec.md`, `openspec/specs/framework-tooling-sync/spec.md`, `openspec/specs/hero-team-carousel/spec.md`, `openspec/specs/home-hero/spec.md`, `openspec/specs/home-scouthem-section/spec.md`, `openspec/specs/home-section-order/spec.md`, `openspec/specs/home-team-section/spec.md`, `openspec/specs/id-page-innovation/spec.md`, `openspec/specs/opencode-layout/spec.md`, `openspec/specs/privacy-policy-page/spec.md`, `openspec/specs/seo-metadata/spec.md`, `openspec/specs/specboot-manifest/spec.md`, `openspec/specs/testing-page-structure/spec.md`
  - **Test Path**: `src/lib/openspecSpecsStrict.spec.ts`

- [x] **T-006: Split and trim the 22 overlong requirements preserving semantics**
  - Apply the repair pattern from `design.md` §2 to the 22 overlong
    requirements (table in `design.md` lists capability and requirement
    indices): keep one MUST/SHALL statement ≤500 chars in the body, move
    examples/rationale into scenarios, split independent behaviors into
    separate `### Requirement:` blocks (REQ-002, REQ-003, SC-003, SC-005, SC-006).
  - Do not delete scenarios or normative obligations; baseline scenario counts
    and names are asserted by the contract test.
  - Run `npx vitest run src/lib/openspecSpecsStrict.spec.ts` and confirm GREEN.
  - **Priority**: high
  - **Estimate**: 90m
  - **Layer**: docs
  - **Suggested Path**: `openspec/specs/**/spec.md`
  - **Test Path**: `src/lib/openspecSpecsStrict.spec.ts`

- [x] **T-007: Verify strict CLI validation is clean and handle secondary findings**
  - Run `npx openspec validate --all --strict` and confirm `0 failed`
    (REQ-001, SC-001). Fix any secondary strict findings surfaced after the
    splits (missing SHALL/MUST, scenario step gaps) without weakening rules.
  - Run `npx openspec validate repair-openspec-validation-and-ci-gates --strict`
    and confirm the change artifacts validate clean.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: docs
  - **Suggested Path**: `openspec/specs/**/spec.md`
  - **Test Path**: `src/lib/openspecSpecsStrict.spec.ts`

## Phase 3: GREEN — CI validation gates

- [x] **T-008: Add OpenSpec validation job and remove `if: always()` from build**
  - In `.github/workflows/ci.yml`: add job `openspec-validate` with a step
    running `npx --yes @fission-ai/openspec@2.3.0 validate --all --strict`
    (no `package.json` dependency change).
  - Change the `build` job to `needs: [lint, test, openspec-validate]` and
    remove `if: always()` (line 75) so artifacts only publish when lint, tests
    and spec validation succeed (REQ-004, REQ-005, SC-007, SC-008, SC-009,
    SC-010).
  - Run `npx vitest run src/lib/ciWorkflow.spec.ts` and confirm GREEN.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `.github/workflows/ci.yml`
  - **Test Path**: `src/lib/ciWorkflow.spec.ts`

## Phase 4: GREEN — Reconstruct and re-verify `nginx-custom-404-coolify`

- [x] **T-009: Reconstruct the archived change artifacts**
  - Recover the change content from commit `4b9292f` and the merged main specs;
    create `openspec/changes/nginx-custom-404-coolify/` with `proposal.md`
    (Why/What Changes), `design.md`, `tasks.md` and spec deltas for
    `deployment-config` (ADDED requirement "Nginx sirve la página 404
    personalizada en rutas inexistentes") and `error-page-404`
    (REQ-007, SC-013, SC-014). Assign the reconstructed scenario IDs SC-001 to
    SC-005 as defined in `design.md` §3 ("Scenario-to-assertion mapping").
  - Validate the reconstructed change with
    `npx openspec validate nginx-custom-404-coolify --strict`.
  - **Priority**: high
  - **Estimate**: 45m
  - **Layer**: docs
  - **Suggested Path**: `openspec/changes/nginx-custom-404-coolify/proposal.md`, `openspec/changes/nginx-custom-404-coolify/design.md`, `openspec/changes/nginx-custom-404-coolify/tasks.md`, `openspec/changes/nginx-custom-404-coolify/specs/deployment-config/spec.md`, `openspec/changes/nginx-custom-404-coolify/specs/error-page-404/spec.md`
  - **Test Path**: `src/lib/nginxConfig.spec.ts`

- [x] **T-010: Re-run verify for `nginx-custom-404-coolify` and snapshot evidence**
  - Run the `/verify` flow with `nginx-custom-404-coolify` as the only active
    change; confirm `openspec/state/verify-results.json` records
    `"change": "nginx-custom-404-coolify"` and its scenarios PASS (backed by
    `src/lib/nginxConfig.spec.ts`).
  - Persist the new timestamp; copy the result as an immutable snapshot to
    `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/verify-results.json`
    (REQ-006, SC-011, SC-012).
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/verify-results.json`
  - **Test Path**: `src/lib/openspecManifest.spec.ts`

- [x] **T-011: Archive the reconstructed folder and repair the manifest entry**
  - Move `openspec/changes/nginx-custom-404-coolify/` to
    `openspec/changes/archive/2026-11-28-nginx-custom-404-coolify/` (keep the
    original archive date; do not re-run the spec merge).
  - Update only the `nginx-custom-404-coolify` entry in
    `openspec/state/manifest.json`: set `verification.source` to the snapshot
    path and `verification.status`/`timestamp` to the snapshot values; keep
    `change_name`, `ticket_id`, `archived_at`, `specs_applied` and the existing
    `adversarial` block (REQ-006, REQ-007, SC-011, SC-012, SC-013,
    SC-014).
  - Run `npx vitest run src/lib/openspecManifest.spec.ts` and confirm GREEN.
  - **Priority**: high
  - **Estimate**: 30m
  - **Layer**: infrastructure
  - **Suggested Path**: `openspec/state/manifest.json`
  - **Test Path**: `src/lib/openspecManifest.spec.ts`

## Phase 5: Verification and closure

- [x] **T-012: Full local regression**
  - Run `pnpm build`, `npx vitest run` (all suites), `make solid-lint`,
    `npx openspec validate --all --strict` and `npx openspec validate
    repair-openspec-validation-and-ci-gates --strict`; all must pass.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `.github/workflows/ci.yml`
  - **Test Path**: `src/lib/openspecSpecsStrict.spec.ts`, `src/lib/ciWorkflow.spec.ts`, `src/lib/openspecManifest.spec.ts`, `src/lib/nginxConfig.spec.ts`

- [x] **T-013: Run `/verify` and `/adversarial-review` for this change**
  - Produce `openspec/state/verify-results.json` for
    `repair-openspec-validation-and-ci-gates` with PASS evidence for SC-001 to
    SC-014, then produce `openspec/state/adversarial-result.json` with verdict
    `SHIP`.
  - Per the grandfathering cut-off policy in `design.md` §3, this change's own
    archived entry must also reference an immutable, change-matched evidence
    snapshot: copy its verify result into the archived change folder and point
    the manifest `verification.source` at that snapshot after archive.
  - **Priority**: high
  - **Estimate**: 20m
  - **Layer**: infrastructure
  - **Suggested Path**: `openspec/state/verify-results.json`
  - **Test Path**: `src/lib/openspecSpecsStrict.spec.ts`, `src/lib/ciWorkflow.spec.ts`, `src/lib/openspecManifest.spec.ts`, `src/lib/nginxConfig.spec.ts`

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
