# Proposal: serve the custom 404 page via nginx on Coolify

> **Ticket**: COOLIFY-404-NGINX | **Change**: `nginx-custom-404-coolify`
> **Reconstructed archive** (2026-12-30) — see "Reconstruction note" below.

## Why

The Coolify deployment runs the static Astro build behind `nginx:alpine`.
Without an explicit `error_page` directive, requests to unknown routes get
nginx's generic `404 Not Found` page instead of the site's custom 404 page
(`/404.html`), because nginx ignores the `.htaccess` file used on Hostinger.
The nginx configuration and Dockerfile wiring from commit `4b9292f` fix that
and validate the configuration during the image build.

## What Changes

- Add `nginx/default.conf` with `error_page 404 /404.html;`,
  `try_files $uri $uri/ =404;` and `root /usr/share/nginx/html;`.
- `Dockerfile` runner stage copies `nginx/default.conf` to
  `/etc/nginx/conf.d/default.conf` and runs `nginx -t`.
- Update the 404 page SEO description copy in `src/pages/404.astro`
  (synced into `openspec/specs/error-page-404/spec.md`).
- Specs: **ADDED** requirement "Nginx sirve la página 404 personalizada en
  rutas inexistentes" in `deployment-config`; **MODIFIED** requirement
  "SEO Metadata" in `error-page-404`.

## Reconstruction note

The original change artifacts were not archived on disk (commit `5fe96a1` only
appended the manifest entry). This folder was reconstructed on 2026-12-30 from
verifiable sources:

- `git show 4b9292f -- nginx/default.conf Dockerfile openspec/specs/`
  (the merged implementation commit, PR #21)
- `openspec/specs/deployment-config/spec.md:43-65`
- `openspec/specs/error-page-404/spec.md:63-78`
- `openspec/state/manifest.json` (existing `nginx-custom-404-coolify` entry)
- `openspec/state/adversarial-result.json` (`SHIP`, 2026-11-28T13:03:16Z)
- Contract tests from T-004: `src/lib/nginxConfig.spec.ts`,
  `src/lib/errorPage404.spec.ts`
