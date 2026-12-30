// Contract test for strict compliance of the main OpenSpec specs
// (change `repair-openspec-validation-and-ci-gates`, REQ-001..REQ-003).
//
// This test mirrors the thresholds of @fission-ai/openspec@2.3.0:
//   - MIN_PURPOSE_LENGTH = 50 (and no TBD/TODO placeholder Purpose)
//   - MAX_REQUIREMENT_TEXT_LENGTH = 500, with an English SHALL/MUST keyword
// The authoritative gate remains `npx openspec validate --all --strict`; this
// suite exists to give an executable RED phase and fast local feedback.
// Review the thresholds whenever the pinned CLI version in
// `.github/workflows/ci.yml` changes.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const EXPECTED_OPENSPEC_VERSION = '2.3.0';

const MIN_PURPOSE_LENGTH = 50;
const MAX_REQUIREMENT_TEXT_LENGTH = 500;
const PURPOSE_PLACEHOLDER_PREFIX = 'TBD - created by archiving change ';
const PURPOSE_PLACEHOLDER_SUFFIX = '. Update Purpose after archive.';

const REPO_ROOT = resolve(process.cwd());
const SPECS_DIR = join(REPO_ROOT, 'openspec', 'specs');
const CI_WORKFLOW_PATH = join(REPO_ROOT, '.github', 'workflows', 'ci.yml');

interface ParsedRequirement {
  readonly name: string;
  readonly body: string;
  readonly scenarios: readonly string[];
}

interface ParsedSpec {
  readonly capability: string;
  readonly purpose: string;
  readonly requirements: readonly ParsedRequirement[];
}

interface BaselineEntry {
  readonly requirementCount: number;
  readonly scenarios: readonly string[];
}

/** Scenario/requirement baseline captured at propose time (2026-12-29). */
const BASELINE: Readonly<Record<string, BaselineEntry>> = {
  'brand-design-system': {
    requirementCount: 2,
    scenarios: [
      'Documented palette matches implemented tokens',
      'No contradictory green primary documented',
      'Contact form uses tokenized sub-palette',
      'Documented heading font matches implemented token',
      'Playfair Display no longer referenced in active context',
      'Layout loads Antic instead of Playfair Display',
      'Body font unchanged',
    ],
  },
  'build-config': {
    requirementCount: 3,
    scenarios: [
      'Migration guide is read before the upgrade',
      'Removed option is migrated to its replacement',
      'Automated upgrade tool is used when documented',
      'Unchanged configuration produces no diff',
      'Every removed option is explained',
      'Site renders identically after a major upgrade',
      'Image pipeline keeps rendering',
      'Engine requirements are satisfied',
    ],
  },
  'code-correctness': {
    requirementCount: 1,
    scenarios: [
      'No invalid void element closure',
      'Package name is not a placeholder',
      'Test uses canonical ImageMetadata type',
      'No dead duplicate assets',
    ],
  },
  'contact-form-a11y': {
    requirementCount: 4,
    scenarios: [
      'Radios remain in the accessibility tree',
      'Modal closes on Escape',
      'Focus is trapped and restored',
      'Collapsible uses grid-rows instead of max-h',
      'Option groups render from arrays via components',
      'Checkbox keeps consistent size in long-label rows',
    ],
  },
  'contact-lead-contract': {
    requirementCount: 1,
    scenarios: [
      'Form fields match the documented contract',
      'Access key is not hardcoded',
      'Honeypot submitted empty',
      'Missing required fields block submission',
      'Message field is optional',
      'Message UI shows no required indicator',
    ],
  },
  'dependency-security': {
    requirementCount: 2,
    scenarios: [
      'Advisory has no patch in the installed major line',
      'Advisory declares no patched version at all',
      'Audit gate stays strict after a security change',
      'Risk acceptance requires an explicit decision',
      'Transitive vulnerability is pinned',
      'Pin floor is raised to the patched version',
      'Direct and overridden versions agree',
      'Unrelated pins are untouched',
      'Minor-version pin bump is validated by a build',
    ],
  },
  'deployment-config': {
    requirementCount: 4,
    scenarios: [
      'imagen funcional desde el repo (happy path)',
      'runner sirve el sitio en el puerto 80',
      'build falla sin NODE_AUTH_TOKEN',
      'ruta inexistente devuelve la página 404 personalizada',
      'configuración de nginx válida en el build',
      'rutas existentes no afectadas por el 404 personalizado',
      'autenticación usa el token inyectado',
      'el token no queda en la imagen final',
      'contexto de build minimizado',
      'build funciona sin .env presente',
    ],
  },
  'error-page-404': {
    requirementCount: 6,
    scenarios: [
      'Hero visible en desktop',
      'Hero responsive en móvil',
      '"404" usa la fuente de cabeceras Antic',
      'Cards muestran servicios reales',
      'Cards son interactivas',
      'Blobs animados no afectan rendimiento',
      'Accesibilidad de movimiento',
      'Metadata SEO presente',
      'Integración con Layout',
      'Sin navegación global',
      'Ruta inexistente en producción',
      'Build incluye .htaccess',
      'Rutas existentes no afectadas',
    ],
  },
  'floating-badges': {
    requirementCount: 2,
    scenarios: [
      'All floating badge paragraphs are emphasized',
      'Badge set is fully covered',
      'A page without stat badges is compliant',
      'All stat badges float',
      'Reduced motion disables the bobbing',
    ],
  },
  'footer-cta': {
    requirementCount: 1,
    scenarios: [
      'Footer heading invites to quote a diagnostic',
      'Footer CTA redirects to WhatsApp',
      'Footer CTA has no underline animation',
    ],
  },
  'framework-tooling-sync': {
    requirementCount: 4,
    scenarios: [
      '.specboot.json exists with valid frameworkVersion',
      'validate-specboot.sh passes with matching version',
      'declared version newer than installed is a hard error',
      'specboot update replaces only intocable files',
      'custom ci.yml is preserved by the tri-state policy',
      'new intocable files are created by update',
      'specboot --ci passes on a healthy upgraded project',
      'permission contract mismatch is a hard error',
      '--init validates the invocation directory (consumer mode)',
      'Dockerfile y .dockerignore registrados como intocables del proyecto',
      'specboot update never touches project infrastructure files',
    ],
  },
  'hero-team-carousel': {
    requirementCount: 3,
    scenarios: [
      'Both team photos are present in the hero markup',
      'One photo visible at a time via horizontal overflow mask',
      'Animation keyframes define the 5s hold + fast slide cycle',
      'Loop restarts seamlessly without abrupt jumps',
      'Carousel runs without JavaScript',
      'Animation disabled under reduced motion',
    ],
  },
  'home-hero': {
    requirementCount: 1,
    scenarios: [
      'SCOUTHEM button has no underline animation',
      'SCOUTHEM button keeps label and destination',
      'SCOUTHEM button is no longer rendered in the hero',
      'The home page contains no SCOUTHEM CTA',
    ],
  },
  'home-scouthem-section': {
    requirementCount: 4,
    scenarios: [
      'copy is rendered verbatim',
      'single column with text first below 1024px',
      'two columns from 1024px with panel on the left',
      'panel reserved with canonical token, build stays green',
      'image served optimized from the delivered asset',
      'unprocessable asset fails the build early',
      'semantic markup and reveal animation',
    ],
  },
  'home-section-order': {
    requirementCount: 1,
    scenarios: [
      'the logos section is the second section of the home',
      'the logos section is no longer placed after the team section',
      'the rest of the home keeps its order and content',
    ],
  },
  'home-team-section': {
    requirementCount: 5,
    scenarios: [
      'cards appear in the agreed order',
      'exact profile URLs are rendered',
      'external links are safe and accessible',
      'biographies match verbatim',
      'portraits remain optimized',
      'image binaries are not touched',
      'semantics preserved and suite green',
    ],
  },
  'id-page-innovation': {
    requirementCount: 3,
    scenarios: [
      'the image container declares a 3:2 ratio',
      'the image is no longer capped to a max width',
      'the image keeps its optimized astro:assets attributes',
      'the hero grid gives the image column 60% of the width',
      'the badge renders the new copy',
      'the previous badge copy is gone',
      'the badge keeps its motion and legibility contract',
      'the paragraph matches the approved copy',
      'the CTA points to the internal testing route',
    ],
  },
  'opencode-layout': {
    requirementCount: 4,
    scenarios: [
      'each agent file has the required frontmatter',
      'the sdd-plan agent replaces plan',
      'agent file with a broken include is rejected by check-refs.sh',
      'each command file has the required frontmatter',
      'the sync-specs command is discoverable',
      'opencode.json is valid JSON without agent or command keys',
      'provider apiKey uses env interpolation',
      'opencode.json instructions always include base docs',
      'check-refs.sh verifies skill registration',
      'new skill added without AGENTS.md registration fails CI',
    ],
  },
  'privacy-policy-page': {
    requirementCount: 6,
    scenarios: [
      'Build emits the privacy policy page',
      'Page wraps content in the canonical layout',
      'Full title and update notice are rendered',
      'All twelve numbered sections are present',
      'Chilean legal framework is referenced',
      'Required fields are listed',
      'Optional fields are listed',
      'No sensitive data is collected',
      'The four ARCO rights are listed',
      'ARCO requests point to the contact email',
      'Email is a mailto link',
      'Website URL is a link',
      'Brand tokens are applied',
      'Mobile-first spacing is applied',
      'No inline styles or raw img tags',
    ],
  },
  'seo-metadata': {
    requirementCount: 1,
    scenarios: ['Default OG image exists after build', 'OG image uses corporate palette'],
  },
  'specboot-manifest': {
    requirementCount: 4,
    scenarios: [
      'minimum valid .specboot.json',
      'missing frameworkVersion is a hard error',
      'frameworkVersion matches the node_modules package',
      'services = ["."] is valid for a single-service project',
      'services with non-existent path is a hard error',
      'stack = ["node"] enables Astro ESLint',
      'stack = "framework" skips application linting',
      'extraStandards with non-docs path is silently ignored',
      'layers is an object (not array) when present',
    ],
  },
  'testing-page-structure': {
    requirementCount: 3,
    scenarios: [
      'the showcase is the first section of the testing page',
      'the home page no longer renders the showcase',
      'exactly one SCOUTHEM CTA in the site',
      'the showcase exposes the scouthem anchor',
      'the hero block is gone from the built page',
      'the hero image is no longer served',
      'one h1 remains and it is visually hidden',
      'the showcase keeps a single h2',
    ],
  },
};

const HEADING_TWO = /^##\s/;
const REQUIREMENT_HEADER = /^### Requirement:\s*(.+)$/;
const SCENARIO_HEADER = /^#### Scenario:\s*(.+)$/;
const METADATA_LINE = /^\*\*[A-Za-z][A-Za-z0-9 /_-]*\*\*\s*:/;

function extractPurpose(lines: readonly string[]): string {
  const start = lines.findIndex((line) => /^## Purpose\s*$/.test(line));
  if (start === -1) {
    return '';
  }
  const collected: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (HEADING_TWO.test(line)) {
      break;
    }
    if (line.trim().length > 0) {
      collected.push(line.trim());
    }
  }
  return collected.join('\n');
}

function buildRequirement(name: string, rawLines: readonly string[]): ParsedRequirement {
  const bodyLines: string[] = [];
  const scenarios: string[] = [];
  let inScenario = false;
  for (const line of rawLines) {
    const trimmed = line.trim();
    const scenario = SCENARIO_HEADER.exec(trimmed);
    if (scenario !== null) {
      inScenario = true;
      scenarios.push((scenario[1] ?? '').trim());
      continue;
    }
    if (inScenario) {
      continue;
    }
    if (/^#{3,}\s/.test(trimmed) || /^-{3,}$/.test(trimmed)) {
      break;
    }
    if (trimmed.length > 0 && !METADATA_LINE.test(trimmed)) {
      bodyLines.push(trimmed);
    }
  }
  return { name, body: bodyLines.join('\n'), scenarios };
}

function parseRequirements(lines: readonly string[]): readonly ParsedRequirement[] {
  const requirements: ParsedRequirement[] = [];
  let currentName: string | undefined;
  let rawLines: string[] = [];
  const flush = (): void => {
    if (currentName !== undefined) {
      requirements.push(buildRequirement(currentName, rawLines));
    }
    rawLines = [];
  };
  for (const line of lines) {
    const header = REQUIREMENT_HEADER.exec(line);
    if (header !== null) {
      flush();
      currentName = (header[1] ?? '').trim();
      continue;
    }
    if (HEADING_TWO.test(line)) {
      flush();
      currentName = undefined;
      continue;
    }
    if (currentName !== undefined) {
      rawLines.push(line);
    }
  }
  flush();
  return requirements;
}

function parseSpecContent(capability: string, content: string): ParsedSpec {
  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  return {
    capability,
    purpose: extractPurpose(lines),
    requirements: parseRequirements(lines),
  };
}

function isPlaceholderPurpose(purpose: string): boolean {
  const trimmed = purpose.trim();
  const leadingMarker = /^(?:TBD|TODO)(?![\p{L}\p{N}_])/u.test(trimmed);
  const generatedSentence =
    trimmed.includes(PURPOSE_PLACEHOLDER_PREFIX) && trimmed.includes(PURPOSE_PLACEHOLDER_SUFFIX);
  return leadingMarker || generatedSentence;
}

function containsShallOrMust(text: string): boolean {
  return /\b(?:SHALL|MUST)\b/.test(text);
}

function loadMainSpecs(): readonly ParsedSpec[] {
  return readdirSync(SPECS_DIR)
    .filter((entry) => statSync(join(SPECS_DIR, entry)).isDirectory())
    .sort()
    .flatMap((capability) => {
      const filePath = join(SPECS_DIR, capability, 'spec.md');
      if (!existsSync(filePath)) {
        return [];
      }
      return [parseSpecContent(capability, readFileSync(filePath, 'utf8'))];
    });
}

const MAIN_SPECS = loadMainSpecs();

function purposeViolations(spec: ParsedSpec): readonly string[] {
  const issues: string[] = [];
  if (spec.purpose.length === 0) {
    issues.push(`${spec.capability}: Purpose section is empty`);
    return issues;
  }
  if (isPlaceholderPurpose(spec.purpose)) {
    issues.push(`${spec.capability}: Purpose is still a TBD/TODO placeholder`);
  }
  if (spec.purpose.length < MIN_PURPOSE_LENGTH) {
    issues.push(
      `${spec.capability}: Purpose is too brief (${spec.purpose.length} < ${MIN_PURPOSE_LENGTH})`,
    );
  }
  return issues;
}

function requirementLengthViolations(spec: ParsedSpec): readonly string[] {
  const issues: string[] = [];
  for (const requirement of spec.requirements) {
    if (requirement.body.length > MAX_REQUIREMENT_TEXT_LENGTH) {
      issues.push(
        `${spec.capability} "${requirement.name}": requirement body is ${requirement.body.length} chars (> ${MAX_REQUIREMENT_TEXT_LENGTH})`,
      );
    }
    if (!containsShallOrMust(requirement.body)) {
      issues.push(
        `${spec.capability} "${requirement.name}": requirement body lacks SHALL/MUST`,
      );
    }
  }
  return issues;
}

function detectInstalledOpenspecVersion(): string | undefined {
  try {
    const output = execFileSync('openspec', ['--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    });
    const match = /(\d+\.\d+\.\d+)/.exec(output);
    return match?.[1];
  } catch {
    return undefined;
  }
}

function readPinnedOpenspecVersion(): string | undefined {
  const workflow = readFileSync(CI_WORKFLOW_PATH, 'utf8');
  const match = /@fission-ai\/openspec@(\d+\.\d+\.\d+)/.exec(workflow);
  return match?.[1];
}

describe('OpenSpec main specs strict compliance (REQ-001..REQ-003)', () => {
  it('[SC-002] every capability spec has an authored non-placeholder Purpose of at least 50 characters', () => {
    const violations = MAIN_SPECS.flatMap((spec) => purposeViolations(spec));
    expect(violations).toEqual([]);
  });

  it('[SC-003] every requirement body stays within 500 characters and keeps SHALL/MUST', () => {
    const violations = MAIN_SPECS.flatMap((spec) => requirementLengthViolations(spec));
    expect(violations).toEqual([]);
  });

  it('[SC-001] the strict validation corpus has zero blocking violations', () => {
    const violations = MAIN_SPECS.flatMap((spec) => [
      ...purposeViolations(spec),
      ...requirementLengthViolations(spec),
    ]);
    expect(violations).toEqual([]);
  });

  it('[SC-004] flags a 501-character requirement body and accepts a 500-character one', () => {
    const prefix = 'This requirement MUST ';
    const longBody = `${prefix}${'x'.repeat(MAX_REQUIREMENT_TEXT_LENGTH + 1 - prefix.length)}`;
    expect(longBody.length).toBe(MAX_REQUIREMENT_TEXT_LENGTH + 1);
    const longSpec = parseSpecContent(
      'fixture',
      `# fixture Specification\n\n## Purpose\n${'A'.repeat(MIN_PURPOSE_LENGTH)}\n\n## Requirements\n### Requirement: Too long\n\n${longBody}\n\n#### Scenario: check\n- **WHEN** parsed\n- **THEN** flagged\n`,
    );
    expect(requirementLengthViolations(longSpec)).toHaveLength(1);
    expect(requirementLengthViolations(longSpec)[0]).toContain('501 chars');

    const boundaryBody = `${prefix}${'x'.repeat(MAX_REQUIREMENT_TEXT_LENGTH - prefix.length)}`;
    expect(boundaryBody.length).toBe(MAX_REQUIREMENT_TEXT_LENGTH);
    const boundarySpec = parseSpecContent(
      'fixture',
      `# fixture Specification\n\n## Purpose\n${'A'.repeat(MIN_PURPOSE_LENGTH)}\n\n## Requirements\n### Requirement: At limit\n\n${boundaryBody}\n\n#### Scenario: check\n- **WHEN** parsed\n- **THEN** accepted\n`,
    );
    expect(requirementLengthViolations(boundarySpec)).toEqual([]);
  });

  it('[SC-004] the CI workflow pin matches the threshold mirror version', () => {
    expect(readPinnedOpenspecVersion()).toBe(EXPECTED_OPENSPEC_VERSION);
  });

  it('[SC-004] installed openspec CLI version matches the expected pinned version when available', () => {
    const installed = detectInstalledOpenspecVersion();
    if (installed === undefined) {
      console.warn(
        `[openspecSpecsStrict] openspec CLI not found on PATH; skipped version drift check (expected ${EXPECTED_OPENSPEC_VERSION}).`,
      );
      return;
    }
    expect(installed).toBe(EXPECTED_OPENSPEC_VERSION);
  });
});

describe('strict compliance preserves normative semantics (REQ-003)', () => {
  it('[SC-005] every capability keeps at least its baseline scenario count and names', () => {
    const violations: string[] = [];
    for (const spec of MAIN_SPECS) {
      const baseline = BASELINE[spec.capability];
      if (baseline === undefined) {
        continue;
      }
      const names = spec.requirements.flatMap((requirement) => requirement.scenarios);
      if (names.length < baseline.scenarios.length) {
        violations.push(
          `${spec.capability}: scenario count dropped (${names.length} < ${baseline.scenarios.length})`,
        );
      }
      const nameSet = new Set(names);
      for (const scenarioName of baseline.scenarios) {
        if (!nameSet.has(scenarioName)) {
          violations.push(`${spec.capability}: baseline scenario missing: "${scenarioName}"`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('[SC-006] no capability requirement count falls below the baseline inventory', () => {
    const violations: string[] = [];
    for (const spec of MAIN_SPECS) {
      const baseline = BASELINE[spec.capability];
      if (baseline === undefined) {
        continue;
      }
      if (spec.requirements.length < baseline.requirementCount) {
        violations.push(
          `${spec.capability}: requirement count dropped (${spec.requirements.length} < ${baseline.requirementCount})`,
        );
      }
    }
    expect(violations).toEqual([]);
  });
});
