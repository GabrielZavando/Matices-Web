# deployment-config Specification

## ADDED Requirements

### Requirement: Nginx sirve la página 404 personalizada en rutas inexistentes

La imagen final basada en `nginx:alpine` MUST servir `/404.html` cuando el navegador solicite una ruta inexistente, en lugar de la página genérica `404 Not Found` de nginx.

- `nginx/default.conf` MUST declarar `error_page 404 /404.html;` y `try_files $uri $uri/ =404;` en el bloque `server`.
- `Dockerfile` (etapa `runner`) MUST copiar `nginx/default.conf` a `/etc/nginx/conf.d/default.conf`.
- `Dockerfile` (etapa `runner`) MUST ejecutar `nginx -t` para validar la configuración durante el build.
- `dist/.htaccess` NO tiene efecto en nginx/Coolify: solo aplica a Apache/LiteSpeed (Hostinger).

#### Scenario: ruta inexistente devuelve la página 404 personalizada
- **Given** la imagen final contiene `dist/` en `/usr/share/nginx/html` y `nginx/default.conf` instalado
- **When** un usuario accede a `/ruta-inexistente`
- **Then** nginx responde con estado HTTP 404 y el cuerpo de `/404.html`

#### Scenario: configuración de nginx válida en el build
- **Given** el Dockerfile de la etapa `runner` copia `nginx/default.conf`
- **When** `docker build` ejecuta `nginx -t`
- **Then** la validación de configuración de nginx completa con éxito

#### Scenario: rutas existentes no afectadas por el 404 personalizado
- **Given** el `try_files` de nginx está configurado
- **When** un usuario accede a `/psicologia`, `/contacto` u otra ruta válida
- **Then** el servidor entrega la página correspondiente sin interferencia (HTTP 200)
