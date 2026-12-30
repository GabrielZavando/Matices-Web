# Tasks: custom 404 page served by nginx on Coolify (reconstructed)

> Ticket COOLIFY-404-NGINX | Change `nginx-custom-404-coolify`.
> Reconstructed from commit `4b9292f` (PR #21); original task list was not
> archived. All tasks were completed by the merged commit.

- [x] **T-001: Add nginx custom-404 configuration**
  - Create `nginx/default.conf` with `error_page 404 /404.html;`,
    `try_files $uri $uri/ =404;` and `root /usr/share/nginx/html;`.
  - **Suggested Path**: `nginx/default.conf`

- [x] **T-002: Wire and validate nginx config in the Dockerfile runner stage**
  - Copy `nginx/default.conf` to `/etc/nginx/conf.d/default.conf` and run
    `nginx -t` during the image build.
  - **Suggested Path**: `Dockerfile`

- [x] **T-003: Update the 404 page SEO description copy**
  - Update the approved description copy in `src/pages/404.astro` and sync the
    MODIFIED `SEO Metadata` requirement in
    `openspec/specs/error-page-404/spec.md`.
  - **Suggested Path**: `src/pages/404.astro`

- [x] **T-004: Document the behavior in the specs**
  - ADDED requirement "Nginx sirve la página 404 personalizada en rutas
    inexistentes" in `deployment-config`; MODIFIED `SEO Metadata` in
    `error-page-404`.
  - **Suggested Path**: `openspec/specs/deployment-config/spec.md`, `openspec/specs/error-page-404/spec.md`

- [x] **T-005: Verify the behavior with contract tests**
  - `src/lib/nginxConfig.spec.ts` (assertions A1–A6, SC-001..SC-003) and
    `src/lib/errorPage404.spec.ts` (SC-004) are GREEN.
  - SC-005 (Integración con Layout) is preserved by the archive
    scenario-preservation rule and requires no new evidence (decision b).
  - Evidence persisted in `verify-results.json` of this archive.
