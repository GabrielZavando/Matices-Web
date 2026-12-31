# home-scouthem-section Specification

## Purpose
Defines the Scouthem showcase section (copy, mobile-first two-column layout, navy visual panel and semantic reveal markup) that promotes the Scouthem recruitment platform: its content matches the approved mock, its panel reserves space with canonical tokens and eagerly rendered optimized imagery, and the section stays accessible and build-safe.
## Requirements
### Requirement: Section content matches the approved mock

The section MUST reproduce `docs/assets/design/nueva-seccion.jpeg` literally:
the badge "PLATAFORMA DE RECLUTAMIENTO Y SELECCIÓN", the heading "Revoluciona
tu" followed by the span "Selección de Talento" styled with
`text-verde-lima italic` on `font-heading` (Antic — never Playfair Display),
the Scouthem paragraph and the CTA label, all as written in the mock.

#### Scenario: copy is rendered verbatim
- **Given** the Scouthem section is rendered
- **When** its text content is read
- **Then** the badge, heading (both lines), paragraph and CTA label match the
  approved mock exactly

### Requirement: Mobile-first layout scales to two columns

The section MUST be structured mobile-first (`docs/frontend-standards.md` §2):
by default a single column with the text block (badge, heading, paragraph, CTA)
on top and the visual panel below; only from `lg:` (≥1024px) it scales to a
2-column grid with the visual panel on the left and the text on the right. No
horizontal overflow at any breakpoint.

#### Scenario: single column with text first below 1024px
- **Given** the section is rendered at a viewport narrower than 1024px
- **When** its layout is inspected
- **Then** it is a single column with the text block above the visual panel

#### Scenario: two columns from 1024px with panel on the left
- **Given** the section is rendered at a viewport of at least 1024px
- **When** its layout is inspected
- **Then** it is a 2-column grid with the visual panel on the left and the
  text block on the right

### Requirement: Navy visual panel reserves space regardless of asset presence

The visual panel MUST use the canonical token `bg-verde-bosque` (no hardcoded
hex, per `brand-design-system`) with a reserved aspect ratio, and MUST render
even when `src/assets/scouthem-section.*` is absent without breaking
`npm run build`.

#### Scenario: panel reserved with canonical token, build stays green
- **Given** the section renders whether or not the asset
  `src/assets/scouthem-section.*` is present
- **When** the section is rendered and `npm run build` runs
- **Then** the panel is drawn with `bg-verde-bosque` and a reserved aspect
  ratio
- **And** the build completes without errors

### Requirement: Panel image is served eagerly from the delivered asset

When a matching asset exists, resolved via
`import.meta.glob('../../assets/scouthem-section.*', { eager: true })` from
`src/components/ui/`, the panel MUST serve it via `<Image>` from `astro:assets`
with explicit `width`, `height`, `format`, `loading="eager"`, `sizes` and a
descriptive `alt` — never a native `<img>`. Because the showcase is the first
section of `/testing`, its image is the LCP candidate and MUST be loaded eagerly.

#### Scenario: image served optimized from the delivered asset
- **Given** the asset exists
- **When** the section HTML is inspected
- **Then** the image is served via `<Image>` of `astro:assets` with explicit
  `width`, `height`, `format`, `loading="eager"` and `sizes`, plus a
  descriptive `alt`
- **And** the panel keeps its aspect ratio without layout shift

### Requirement: Unprocessable asset fails the build early

An asset that cannot be processed by `astro:assets` MUST fail `npm run build`
with a clear `astro:assets` error instead of publishing broken markup. The
`loading` attribute changed from `lazy` to `eager`; every other attribute and
the reserved aspect ratio remain unchanged, and
`src/lib/testingScouthemSection.spec.ts` asserts the new value.

#### Scenario: unprocessable asset fails the build early
- **Given** the asset exists but cannot be processed by `astro:assets`
- **When** `npm run build` runs
- **Then** the build exits non-zero with a clear `astro:assets` error
- **And** no HTML with a native or broken `<img>` is published

### Requirement: Section markup is semantic and animated consistently

The section MUST be a `<section>` with a single `<h2>` (keeping the page's
h1 → h2 hierarchy), MUST wrap its content in the existing `Reveal` component
with `variant="fade-up"`, and its content MUST remain visible under
`prefers-reduced-motion: reduce`.

#### Scenario: semantic markup and reveal animation
- **Given** the new section
- **When** its markup is inspected
- **Then** it uses `<section>` with one `<h2>` and its content is wrapped in
  `reveal--fade-up` elements
- **And** the content is visible when reduced motion is requested

