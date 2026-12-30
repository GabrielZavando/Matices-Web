# Requirements: custom 404 page served by nginx on Coolify

> Change `nginx-custom-404-coolify` | Ticket COOLIFY-404-NGINX.
> Reconstructed archive (2026-12-30).

## REQ-001: Nginx serves the custom 404 page on unknown routes
`nginx/default.conf` MUST declare `error_page 404 /404.html;`,
`try_files $uri $uri/ =404;` and `root /usr/share/nginx/html;`, and the
runner stage MUST copy `/app/dist` into the nginx html directory so the custom
404 page is served on Coolify instead of nginx's generic 404.
- Scenarios: SC-001, SC-003

## REQ-002: Dockerfile installs and validates the nginx configuration
The `Dockerfile` runner stage MUST copy `nginx/default.conf` to
`/etc/nginx/conf.d/default.conf` and run `nginx -t` during the build.
- Scenarios: SC-002

## REQ-003: The 404 page renders the approved SEO description copy
`src/pages/404.astro` MUST render the approved description copy updated by
commit `4b9292f` while preserving the existing title, canonical URL and Layout
integration.
- Scenarios: SC-004, SC-005
