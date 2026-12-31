# id-page-innovation Specification

## Purpose
Defines the content and layout of the I+D page hero and its Scouthem call to action: a wide 3:2 optimized hero image in a 12-column grid, a floating badge presenting the FONDEF project, and an approved paragraph plus internal CTA linking to the testing page instead of the external platform.
## Requirements
### Requirement: Innovation hero image uses a 3:2 full-width frame

The I+D hero ("Innovación Científica & Futuro") MUST render its lateral image
inside a container with aspect-ratio class `aspect-[3/2]` (not capped by
`max-w-md`), served by `<Image>` from `astro:assets` with explicit `width`,
`height`, `format`, `loading="eager"` and `sizes`; `width`/`height` MUST express
a 3:2 ratio.

#### Scenario: the image container declares a 3:2 ratio
- **Given** the built I+D page `/id`
- **When** the container of the hero image is inspected
- **Then** its class list includes `aspect-[3/2]`
- **And** it does not include `aspect-[4/5]`

#### Scenario: the image is no longer capped to a max width
- **Given** the built I+D page `/id`
- **When** the container of the hero image is inspected
- **Then** its class list does not include `max-w-md`

#### Scenario: the image keeps its optimized astro:assets attributes
- **Given** the built I+D page `/id`
- **When** the hero image element is inspected
- **Then** it declares `width`, `height`, `sizes` and `loading="eager"`
- **And** the ratio between the declared `width` and `height` is 3:2
- **And** the image is served from `/_astro/` in an optimized format

### Requirement: Innovation hero grid gives the image column 60%

The hero grid (`lg:grid-cols-12`) MUST give the copy column `lg:col-span-5`
(≈40 %) and the image column `lg:col-span-7` (≈60 %) so the image renders
larger without breaking the two-column layout; the `sizes` attribute MUST
reflect that wider column.

#### Scenario: the hero grid gives the image column 60% of the width
- **Given** the built I+D page `/id`
- **When** the hero grid of "Innovación Científica & Futuro" is inspected
- **Then** the grid declares `lg:grid-cols-12`
- **And** the copy column declares `lg:col-span-5`
- **And** the image column declares `lg:col-span-7`

### Requirement: Innovation hero floating badge shows the FONDEF project
The floating glassmorphism badge overlaid on the I+D hero image MUST display the
title "Proyecto FONDEF" and the descriptive paragraph "Innova I+D", replacing
the previous "I+D" title and "Diseño de metodologías de vanguardia." paragraph.
The badge MUST keep its `animate-float` utility, its `max-w-[200px]` container
constraint, and the badge paragraph MUST keep the `text-sm font-semibold
text-verde-bosque/70` treatment required by capability `floating-badges`.

#### Scenario: the badge renders the new copy
- **Given** the built I+D page `/id`
- **When** the floating badge over the hero image is read
- **Then** its title is "Proyecto FONDEF"
- **And** its paragraph is "Innova I+D"

#### Scenario: the previous badge copy is gone
- **Given** the built I+D page `/id`
- **When** the hero floating badge is inspected
- **Then** it does not contain the title "I+D"
- **And** it does not contain the paragraph "Diseño de metodologías de vanguardia."

#### Scenario: the badge keeps its motion and legibility contract
- **Given** the built I+D page `/id`
- **When** the floating badge container and its paragraph classes are inspected
- **Then** the container includes `animate-float` and `max-w-[200px]`
- **And** the paragraph includes `text-sm`, `font-semibold` and `text-verde-bosque/70`

### Requirement: Scouthem section on I+D renders the approved copy

The "Plataforma de Talento Inteligente" section of the I+D page MUST render the
approved descriptive paragraph verbatim, exactly as quoted in the "the paragraph
matches the approved copy" scenario; the previous paragraph text MUST NOT remain.

#### Scenario: the paragraph matches the approved copy
- **Given** the built I+D page `/id`
- **When** the paragraph of the "Plataforma de Talento Inteligente" section is read
- **Then** its normalized text is exactly "Contamos con una solución tecnológica para la gestión del talento. Diseñada en base a las necesidades organizacionales y metodologías en investigación científica, validadas bajo el respaldo de privacidad y manejo de datos europeo. El programa Scouthem automatiza el reclutamiento, integrando la inteligencia artificial y psicometría avanzada para procesos de evaluación y predicción del desempeño organizacional."
- **And** the previous paragraph text is no longer present

### Requirement: Scouthem CTA on I+D points to the internal testing route

Its call to action, labelled "CONOCER SCOUTHEM", MUST point to the internal
route `/testing`, MUST NOT open a new browsing context (no `target="_blank"`),
and MUST keep its current visual classes.

#### Scenario: the CTA points to the internal testing route
- **Given** the built I+D page `/id`
- **When** the link labelled "CONOCER SCOUTHEM" is inspected
- **Then** its `href` is `/testing`
- **And** it has no `target` attribute
- **And** it declares no `rel` attribute for external opening
