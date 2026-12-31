// Contract test for the H-05 supply-chain override set
// (change `fix-supply-chain-audit`, REQ-001..REQ-003).
//
// Reads `package.json` and the `Makefile` as static artifacts. It does NOT run
// `pnpm audit` or `pnpm install`: the CI `security-audit` job is the
// authoritative gate (SC-005 is verified by executing the audit command).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(process.cwd());
const PACKAGE_JSON_PATH = resolve(REPO_ROOT, 'package.json');
const MAKEFILE_PATH = resolve(REPO_ROOT, 'Makefile');

interface PnpmConfig {
  readonly overrides?: Readonly<Record<string, string>>;
  readonly auditConfig?: {
    readonly ignoreGhsas?: readonly string[];
  };
}

interface PackageJson {
  readonly pnpm?: PnpmConfig;
}

const PACKAGE_JSON = JSON.parse(readFileSync(PACKAGE_JSON_PATH, 'utf8')) as PackageJson;
const OVERRIDES: Readonly<Record<string, string>> = PACKAGE_JSON.pnpm?.overrides ?? {};
const IGNORE_GHSAS: readonly string[] = PACKAGE_JSON.pnpm?.auditConfig?.ignoreGhsas ?? [];
const MAKEFILE = readFileSync(MAKEFILE_PATH, 'utf8');

type Version = readonly [number, number, number];

function parseFirstVersion(range: string | undefined): Version | undefined {
  if (range === undefined) {
    return undefined;
  }
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(range);
  if (match === null) {
    return undefined;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function isAtLeast(actual: Version | undefined, floor: Version): boolean {
  if (actual === undefined) {
    return false;
  }
  for (let index = 0; index < 3; index += 1) {
    const left = actual[index] ?? 0;
    const right = floor[index] ?? 0;
    if (left > right) {
      return true;
    }
    if (left < right) {
      return false;
    }
  }
  return true;
}

function makeAuditTargetBlock(): string {
  const lines = MAKEFILE.replace(/\r\n?/g, '\n').split('\n');
  const start = lines.findIndex((line) => /^audit:\s*$/.test(line));
  if (start === -1) {
    return '';
  }
  const collected: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (/^[A-Za-z0-9_.-]+:/.test(line)) {
      break;
    }
    collected.push(line);
  }
  return collected.join('\n');
}

// 13 pre-existing overrides that MUST stay byte-identical. `js-yaml` is
// tracked separately (SC-008 / SC-010): its override was raised from ^4.3.2
// to ^4.3.3 after GHSA-2xrw-5p2q-h55j (published 2026-12-29, post-B-test) was
// surfaced by the audit during implementation.
const PREEXISTING_OVERRIDES: Readonly<Record<string, string>> = {
  svgo: '>=4.1.0',
  'fast-uri': '^3.1.6',
  postcss: '^8.5.22',
  nanoid: '^3.3.18',
  sharp: '^0.35.5',
  'smol-toml': '>=1.7.1',
  'brace-expansion': '>=5.0.12',
  devalue: '>=5.9.3 <6',
  'source-map-js': '>=1.2.2',
  yaml: '>=2.8.3',
  'postcss-selector-parser': '>=7.1.6',
  undici: '>=8.12.2',
  zod: '>=4.6.6',
};

describe('supply-chain overrides contract (fix-supply-chain-audit)', () => {
  it('[SC-001] vite override is at least >=8.3.7', () => {
    const vite = OVERRIDES['vite'];
    expect(vite, 'vite override must exist').toBeDefined();
    expect(isAtLeast(parseFirstVersion(vite), [8, 3, 7])).toBe(true);
    expect(vite).not.toBe('>=8.3.3');
  });

  it('[SC-002] cross-spawn override is >=7.1.1 with an explicit <8 upper bound', () => {
    const crossSpawn = OVERRIDES['cross-spawn'];
    expect(crossSpawn, 'cross-spawn override must exist').toBeDefined();
    expect(isAtLeast(parseFirstVersion(crossSpawn), [7, 1, 1])).toBe(true);
    expect(crossSpawn).toMatch(/<\s*8\b/);
  });

  it('[SC-003] ws override is at least >=8.23.0', () => {
    const ws = OVERRIDES['ws'];
    expect(ws, 'ws override must exist').toBeDefined();
    expect(isAtLeast(parseFirstVersion(ws), [8, 23, 0])).toBe(true);
  });

  it('[SC-004] http-cache-semantics override is at least >=4.3.0', () => {
    const httpCache = OVERRIDES['http-cache-semantics'];
    expect(httpCache, 'http-cache-semantics override must exist').toBeDefined();
    expect(isAtLeast(parseFirstVersion(httpCache), [4, 3, 0])).toBe(true);
  });

  it('[SC-006] css-select@6 override points at major 7 or higher', () => {
    const cssSelect = OVERRIDES['css-select@6'];
    expect(cssSelect, 'css-select@6 override must exist').toBeDefined();
    const version = parseFirstVersion(cssSelect);
    expect(version, 'css-select@6 must declare a semver range').toBeDefined();
    expect(isAtLeast(version, [7, 0, 0])).toBe(true);
  });

  it('[SC-007] domutils advisories are not suppressed in ignoreGhsas', () => {
    expect(IGNORE_GHSAS).not.toContain('GHSA-42h4-gpjh-8xhf');
    expect(IGNORE_GHSAS).not.toContain('GHSA-67qx-9g9r-35qr');
  });

  it('[SC-008] the 13 untouched pre-existing overrides keep their exact values and js-yaml is raised to 4.3.3', () => {
    const violations: string[] = [];
    for (const [name, expected] of Object.entries(PREEXISTING_OVERRIDES)) {
      const actual = OVERRIDES[name];
      if (actual !== expected) {
        violations.push(`${name}: expected "${expected}", got "${actual ?? '<missing>'}"`);
      }
    }
    expect(violations).toEqual([]);
    expect(Object.keys(PREEXISTING_OVERRIDES)).toHaveLength(13);

    const jsYaml = OVERRIDES['js-yaml'];
    expect(jsYaml, 'js-yaml override must exist').toBeDefined();
    expect(['^4.3.3', '>=4.3.3']).toContain(jsYaml);
  });

  it('[SC-010] js-yaml override floor covers GHSA-2xrw-5p2q-h55j without suppression', () => {
    const jsYaml = OVERRIDES['js-yaml'];
    expect(jsYaml, 'js-yaml override must exist').toBeDefined();
    expect(isAtLeast(parseFirstVersion(jsYaml), [4, 3, 3])).toBe(true);
    expect(jsYaml).not.toBe('^4.3.2');
    expect(jsYaml).not.toBe('>=4.3.2');
    expect(IGNORE_GHSAS).not.toContain('GHSA-2xrw-5p2q-h55j');
  });

  it('[SC-009] auditConfig.ignoreGhsas and the Makefile audit gate remain strict', () => {
    expect(IGNORE_GHSAS).toEqual(['GHSA-ch52-4w7c-c8xp']);

    const auditBlock = makeAuditTargetBlock();
    expect(auditBlock, 'Makefile audit target must exist').not.toBe('');
    const pnpmAuditLines = auditBlock
      .split('\n')
      .filter((line) => line.includes('pnpm audit'));
    expect(pnpmAuditLines.length).toBeGreaterThan(0);
    expect(pnpmAuditLines.join('\n')).toContain('pnpm audit --audit-level=high');
    for (const line of pnpmAuditLines) {
      expect(line).not.toContain('|| true');
    }
  });
});
