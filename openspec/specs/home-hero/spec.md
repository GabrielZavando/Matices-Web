# home-hero Specification

## Purpose
Governs the home hero CTAs and the SCOUTHEM button: the SCOUTHEM CTA must keep its label, destination and hover feedback without the animated underline, and after `restructure-page-content` it lives only in the Scouthem showcase on `/testing`, leaving the home hero with just its primary "Comenzar Proceso" CTA.
## Requirements
### Requirement: SCOUTHEM CTA Without Link Underline

The SCOUTHEM CTA button MUST NOT use the `link-underline` utility, so no
animated underline is drawn across it on hover or focus. Hover feedback
(`hover:bg-verde-bosque/5 transition-all`), the label "Conoce la plataforma
SCOUTHEM" and its external destination MUST stay unchanged.

#### Scenario: SCOUTHEM button has no underline animation
- **Given** the SCOUTHEM CTA is rendered (inside the Scouthem showcase section
  of the testing page)
- **When** its class attribute is inspected
- **Then** `link-underline` is absent and no `::after` underline is triggered on hover

#### Scenario: SCOUTHEM button keeps label and destination
- **Given** the SCOUTHEM CTA is rendered
- **When** its text and `href` are inspected
- **Then** the text is "Conoce la plataforma SCOUTHEM" and the `href` still points to the Scouthem platform

### Requirement: SCOUTHEM CTA lives only in the testing showcase

As of `restructure-page-content` (TICKET-007) the SCOUTHEM CTA lives inside the
Scouthem showcase section rendered by the testing page (`/testing`, capability
`testing-page-structure`), NOT in the home page. The home hero MUST render only
the primary "Comenzar Proceso" CTA and the home page MUST contain no SCOUTHEM
CTA, while the site keeps exactly one.

#### Scenario: SCOUTHEM button is no longer rendered in the hero
- **Given** the home hero ("Reclutamiento y Selección Estratégica") is rendered
- **When** its CTA group is inspected
- **Then** no link labelled "Conoce la plataforma SCOUTHEM" is present
- **And** the hero keeps only the "Comenzar Proceso" CTA

#### Scenario: The home page contains no SCOUTHEM CTA
- **Given** the built home page `/`
- **When** links labelled "Conoce la plataforma SCOUTHEM" are counted
- **Then** there are none
- **And** the built testing page `/testing` contains exactly one, inside the
  Scouthem showcase section
