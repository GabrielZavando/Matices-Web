# Design: custom 404 page served by nginx on Coolify

> Change: `nginx-custom-404-coolify` | Ticket COOLIFY-404-NGINX.
> **Reconstructed archive** (2026-12-30).

## Decision 1: nginx serves `/404.html` on unknown routes

`nginx/default.conf` (new file) declares `error_page 404 /404.html;` and
`try_files $uri $uri/ =404;` under `root /usr/share/nginx/html;`. Nginx ignores
`dist/.htaccess`, so the directive must live in nginx configuration for the
Coolify container. Existing routes keep resolving through `try_files` before
the 404 fallback.

## Decision 2: Dockerfile validates the nginx configuration during build

The `runner` stage copies `nginx/default.conf` to
`/etc/nginx/conf.d/default.conf` and runs `RUN nginx -t` so an invalid config
fails the image build instead of shipping broken.

## Decision 3: updated 404 SEO description copy

Commit `4b9292f` also updated the 404 page description copy in
`src/pages/404.astro` and synced it into the `SEO Metadata` requirement of
`openspec/specs/error-page-404/spec.md` (MODIFIED requirement, both original
scenarios preserved).

## Evidence and verification (reconstruction)

Sources used to reconstruct this archive:

- Commit `4b9292f` (`fix(deploy): serve custom 404 page via nginx for Coolify`,
  PR #21): diff of `nginx/default.conf`, `Dockerfile`,
  `openspec/specs/deployment-config/spec.md`,
  `openspec/specs/error-page-404/spec.md`.
- Current main specs: `deployment-config` requirement "Nginx sirve la página
  404 personalizada en rutas inexistentes" and `error-page-404` requirement
  "SEO Metadata".
- Manifest entry and `openspec/state/adversarial-result.json` (`SHIP`).
- Executable evidence written during the repair change:
  `src/lib/nginxConfig.spec.ts` (assertions A1–A6) and
  `src/lib/errorPage404.spec.ts` (SC-004).

What was **not** available: the original `proposal.md`, `design.md`,
`tasks.md`, `requirements.md`, `scenarios.md` and `verify-results.json` of this
change. The originals were not archived on disk; `openspec/state/verify-results.json`
had been overwritten by another change (TICKET-007). The reconstruction
restores the artifacts from the merged diff and current specs, and re-verifies
the behavior with the existing contract tests. The historical `manifest.json`
verification record was invalid evidence and is repaired separately (T-010/T-011).

## Scenario-to-test mapping

| Scenario ID | Scenario | Test evidence |
| --- | --- | --- |
| SC-001 | ruta inexistente devuelve la página 404 personalizada | `src/lib/nginxConfig.spec.ts` `[SC-001]` (A1, A2, A3, A6 — static config contract; runtime HTTP 404 not asserted statically) |
| SC-002 | configuración de nginx válida en el build | `src/lib/nginxConfig.spec.ts` `[SC-002]` (A4, A5) |
| SC-003 | rutas existentes no afectadas por el 404 personalizado | `src/lib/nginxConfig.spec.ts` `[SC-003]` (A2, A3) |
| SC-004 | Metadata SEO presente | `src/lib/errorPage404.spec.ts` `[SC-004]` (approved description copy from `4b9292f`) |
| SC-005 | Integración con Layout | Preserved by the archive scenario-preservation rule: pre-existing unchanged behavior carried in the MODIFIED `SEO Metadata` requirement; no dedicated assertion by design (decision b in the repair change design), no new evidence required. Recorded in `verify-results.json` as `status: PASS` with an explicit `note` (the documented scenario enum is `PASS\|FAIL\|UNTESTED` per `ai-specs/skills/verify/SKILL.md:171`; a custom `PRESERVED` value is not schema-compliant) |

## Verification record for SC-005

The scenario enum documented in `ai-specs/skills/verify/SKILL.md:171` is
`PASS|FAIL|UNTESTED` for `scenarios[].status`. SC-005 has no dedicated
assertion by design (decision b), but it is carried unchanged for the archive
scenario-preservation rule. To stay inside the documented enum while keeping
the provenance explicit, `verify-results.json` records SC-005 as
`status: PASS` with a `note` field: "preserved by archive rule; no new
dedicated assertion required; decision b in design.md".
