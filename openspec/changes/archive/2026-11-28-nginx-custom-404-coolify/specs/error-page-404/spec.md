# error-page-404 Specification

## MODIFIED Requirements

### Requirement: SEO Metadata
La página MUST incluir metadata SEO correcta:
- Title: "Página No Encontrada | Matices Consultoría Integral"
- Description: "La página que buscas no está disponible o ha sido movida. Pero no te preocupes, estamos aquí para guiarte de vuelta hacia el crecimiento y el bienestar organizacional."
- Canonical URL: Debe apuntar a la propia URL de la página 404

#### Scenario: Metadata SEO presente
- **Given** la página 404
- **When** se inspecciona el HTML renderizado
- **Then** tiene title, description y canonical URL correctos

#### Scenario: Integración con Layout
- **Given** la página 404 dentro del Layout principal
- **When** se carga cualquier página del sitio
- **Then** hereda title base, Google Tag Manager y favicon del Layout
