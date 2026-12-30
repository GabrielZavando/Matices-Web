# build-config Specification

## Purpose
Governs how the Astro build configuration is maintained across major framework upgrades: migration guides must be reviewed against the actual config surface, dropped options must be recorded, and the rendered site plus the `astro:assets` image pipeline must survive the upgrade intact.
## Requirements
### Requirement: Major framework upgrades must be verified against the official migration guide

Before upgrading a major version of the build framework, the breaking changes
section of the **official** migration guide MUST be read and contrasted against
the project's configuration surface: `devToolbar`, `prefetch`, the Vite plugin
array, the `integrations` array, and the asset/image pipeline. The upgrade MUST
NOT be applied blind.

#### Scenario: Migration guide is read before the upgrade
- **Given** a major version of the build framework is available
- **When** the upgrade is planned
- **Then** the breaking changes section of the official migration guide is read
- **And** its entries are contrasted against `astro.config.mjs` and the source
  tree before any dependency is changed

### Requirement: Deprecated options and automated upgrade tools

Options the guide marks deprecated or removed MUST be migrated to their
documented replacement. When the guide recommends an automated upgrade tool, it
MUST be used so the framework and its official integrations upgrade together
rather than diverging.

#### Scenario: Removed option is migrated to its replacement
- **Given** the migration guide marks a configuration option used by the project
  as removed
- **When** the upgrade is applied
- **Then** the option is replaced by its documented successor
- **And** the site retains the behaviour the option provided

#### Scenario: Automated upgrade tool is used when documented
- **Given** the official guide documents an upgrade tool that updates the
  framework and its official integrations together
- **When** dependencies are upgraded
- **Then** that tool is used
- **And** any change it makes beyond the intended scope is recorded and explained

---

### Requirement: Configuration options are never dropped silently

Any configuration option removed or replaced during a framework upgrade MUST be
recorded in `CHANGELOG.md` together with the reason. Silently dropping an option
is a defect, because the site loses the behaviour the option provided without
any trace in the project's history.

Configuration that the guide does not require to change MUST be left untouched,
so the diff of a security-driven upgrade stays scoped to what the guide actually
demands.

#### Scenario: Unchanged configuration produces no diff
- **Given** the migration guide requires no change to a configuration option
- **When** the upgrade is applied
- **Then** the configuration file is not modified
- **And** the absence of change is recorded in the task report

#### Scenario: Every removed option is explained
- **Given** one or more configuration options are removed or replaced
- **When** the change is committed
- **Then** `CHANGELOG.md` lists each one with the reason for the change
- **And** the removal is traceable to the migration guide

---

### Requirement: Upgrades must not degrade the rendered site

A framework major upgrade MUST leave the site's observable behaviour intact:
build, type check and test suite MUST all pass after the upgrade. Framework
features the site relies on — the `astro:assets` image pipeline used by 40+
`<Image>` instances across 7 pages and 3 components — MUST keep rendering and
MUST NOT degrade to a raw `<img>` tag.

#### Scenario: Site renders identically after a major upgrade
- **Given** a major framework upgrade
- **When** lint, test and build are executed
- **Then** all three complete successfully
- **And** the test suite passes the same number of specs as before the upgrade
- **And** the build output is generated

#### Scenario: Image pipeline keeps rendering
- **Given** the site renders 40+ `<Image>` components from the framework's
  asset pipeline
- **When** the build runs after a major upgrade
- **Then** every image optimizes without error
- **And** no instance degrades to a raw `<img>` tag
- **And** the built output contains the optimized images

### Requirement: Engine requirements must be satisfied after upgrades

The project's declared engine requirement (`engines.node`) MUST satisfy the
framework's engine requirement after the upgrade.

#### Scenario: Engine requirements are satisfied
- **Given** the framework declares a minimum Node version
- **And** the project declares `engines.node`
- **When** the upgrade is applied
- **Then** the project's declared engine satisfies the framework's requirement
