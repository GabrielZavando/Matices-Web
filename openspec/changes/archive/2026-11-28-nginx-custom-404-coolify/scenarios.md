# Scenarios: custom 404 page served by nginx on Coolify

> Change `nginx-custom-404-coolify` | Ticket COOLIFY-404-NGINX.
> Reconstructed archive (2026-12-30). IDs are stable and match the
> scenario-to-assertion mapping in the repair change design.

### SC-001: ruta inexistente devuelve la página 404 personalizada
- **Given** la imagen final contiene `dist/` en `/usr/share/nginx/html` y `nginx/default.conf` instalado
- **When** un usuario accede a `/ruta-inexistente`
- **Then** nginx responde con estado HTTP 404 y el cuerpo de `/404.html`
- Evidence: `src/lib/nginxConfig.spec.ts` `[SC-001]` (A1, A2, A3, A6 — static config contract)

### SC-002: configuración de nginx válida en el build
- **Given** el Dockerfile de la etapa `runner` copia `nginx/default.conf`
- **When** `docker build` ejecuta `nginx -t`
- **Then** la validación de configuración de nginx completa con éxito
- Evidence: `src/lib/nginxConfig.spec.ts` `[SC-002]` (A4, A5)

### SC-003: rutas existentes no afectadas por el 404 personalizado
- **Given** el `try_files` de nginx está configurado
- **When** un usuario accede a `/psicologia`, `/contacto` u otra ruta válida
- **Then** el servidor entrega la página correspondiente sin interferencia (HTTP 200)
- Evidence: `src/lib/nginxConfig.spec.ts` `[SC-003]` (A2, A3)

### SC-004: Metadata SEO presente
- **Given** la página 404
- **When** se inspecciona el HTML renderizado
- **Then** tiene title, description y canonical URL correctos
- Evidence: `src/lib/errorPage404.spec.ts` `[SC-004]` (approved description copy from commit `4b9292f`)

### SC-005: Integración con Layout
- **Given** la página 404 dentro del Layout principal
- **When** se carga cualquier página del sitio
- **Then** hereda title base, Google Tag Manager y favicon del Layout
- Evidence: preserved by the archive scenario-preservation rule — unchanged pre-existing behavior carried in the MODIFIED `SEO Metadata` requirement; no dedicated assertion by design (decision b), no new evidence required (recorded as `status: PASS` + explicit `note` in `verify-results.json`)
