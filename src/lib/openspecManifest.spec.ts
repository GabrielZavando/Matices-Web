// Contract test for manifest evidence integrity
// (change `repair-openspec-validation-and-ci-gates`, REQ-006/REQ-007).
//
// Policy (user decision P1=A, recorded in design.md §3):
//   - `nginx-custom-404-coolify` is the ONLY repaired entry (decision D2=A).
//   - Historical entries with archived_at < 2026-11-28T13:51:16Z are
//     grandfathered: this test must NOT require compliance from them.
//   - Entries archived from 2026-12-29 onward must comply.
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const REPO_ROOT = resolve(process.cwd());
const MANIFEST_PATH = join(REPO_ROOT, 'openspec', 'state', 'manifest.json');
const ARCHIVE_DIR = join(REPO_ROOT, 'openspec', 'changes', 'archive');

const REPAIRED_CHANGE = 'nginx-custom-404-coolify';
const COMPLIANCE_FROM_ISO = '2026-12-29T00:00:00Z';

interface VerificationRecord {
  readonly status: string;
  readonly timestamp: string;
  readonly source: string;
}

interface ManifestEntry {
  readonly change_name: string;
  readonly ticket_id?: string;
  readonly archived_at: string;
  readonly specs_applied?: readonly string[];
  readonly verification?: VerificationRecord;
}

interface Manifest {
  readonly changes: readonly ManifestEntry[];
}

interface VerifyResultsFile {
  readonly change?: string;
  readonly status?: string;
  readonly timestamp?: string;
}

const MANIFEST = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;

function isSubjectToCompliance(entry: ManifestEntry): boolean {
  if (entry.change_name === REPAIRED_CHANGE) {
    return true;
  }
  return Date.parse(entry.archived_at) >= Date.parse(COMPLIANCE_FROM_ISO);
}

function resolveRepoPath(relativePath: string): string {
  return resolve(REPO_ROOT, relativePath);
}

function readVerifyEvidence(source: string): VerifyResultsFile | undefined {
  const absolute = resolveRepoPath(source);
  if (!existsSync(absolute)) {
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(absolute, 'utf8')) as VerifyResultsFile;
  } catch {
    return undefined;
  }
}

function archivedDirsFor(changeName: string): readonly string[] {
  if (!existsSync(ARCHIVE_DIR)) {
    return [];
  }
  return readdirSync(ARCHIVE_DIR)
    .filter((entry) => entry.endsWith(`-${changeName}`))
    .map((entry) => join(ARCHIVE_DIR, entry))
    .filter((path) => statSync(path).isDirectory());
}

function relativeToRepo(absolutePath: string): string {
  return absolutePath.startsWith(REPO_ROOT + sep)
    ? absolutePath.slice(REPO_ROOT.length + 1).split(sep).join('/')
    : absolutePath;
}

describe('manifest verification evidence integrity (REQ-006)', () => {
  it('[SC-011] the repaired entry references matching verify evidence', () => {
    const entry = MANIFEST.changes.find((item) => item.change_name === REPAIRED_CHANGE);
    expect(entry, `manifest entry ${REPAIRED_CHANGE} must exist`).toBeDefined();
    const verification = entry?.verification;
    expect(verification, `${REPAIRED_CHANGE} must record a verification block`).toBeDefined();
    if (verification === undefined) {
      return;
    }
    const evidence = readVerifyEvidence(verification.source);
    expect(evidence, `verification.source must resolve to JSON: ${verification.source}`).toBeDefined();
    expect(evidence?.change).toBe(REPAIRED_CHANGE);
    expect(evidence?.status).toBe(verification.status);
    expect(evidence?.timestamp).toBe(verification.timestamp);
  });

  it('[SC-012] the repaired evidence is an immutable snapshot under its archived change folder', () => {
    const entry = MANIFEST.changes.find((item) => item.change_name === REPAIRED_CHANGE);
    const verification = entry?.verification;
    expect(verification, `${REPAIRED_CHANGE} must record a verification block`).toBeDefined();
    if (verification === undefined) {
      return;
    }
    const archivedFolders = archivedDirsFor(REPAIRED_CHANGE);
    expect(archivedFolders.length, `expected an archived folder for ${REPAIRED_CHANGE}`).toBe(1);
    const archivedFolder = archivedFolders[0];
    if (archivedFolder === undefined) {
      return;
    }
    const sourceAbsolute = resolveRepoPath(verification.source);
    expect(sourceAbsolute.startsWith(archivedFolder + sep)).toBe(true);
    expect(relativeToRepo(sourceAbsolute)).toMatch(
      new RegExp(`^openspec/changes/archive/[^/]+-${REPAIRED_CHANGE}/verify-results\\.json$`),
    );
    const evidence = readVerifyEvidence(verification.source);
    expect(evidence?.change).toBe(REPAIRED_CHANGE);
  });

  it('[SC-011] grandfathered entries are exempt while entries from the cut-off comply', () => {
    const grandfathered = MANIFEST.changes.filter(
      (entry) => !isSubjectToCompliance(entry) && entry.verification !== undefined,
    );
    expect(grandfathered.length).toBeGreaterThan(0);

    const violations: string[] = [];
    for (const entry of MANIFEST.changes) {
      if (!isSubjectToCompliance(entry) || entry.verification === undefined) {
        continue;
      }
      const evidence = readVerifyEvidence(entry.verification.source);
      if (evidence === undefined) {
        violations.push(`${entry.change_name}: verification.source does not resolve`);
        continue;
      }
      if (evidence.change !== entry.change_name) {
        violations.push(
          `${entry.change_name}: evidence.change is "${evidence.change ?? 'undefined'}"`,
        );
      }
      if (evidence.status !== entry.verification.status) {
        violations.push(`${entry.change_name}: evidence.status differs from manifest`);
      }
      if (evidence.timestamp !== entry.verification.timestamp) {
        violations.push(`${entry.change_name}: evidence.timestamp differs from manifest`);
      }
    }
    expect(violations).toEqual([]);
  });
});

describe('archived manifest entries resolve to archived artifacts (REQ-007)', () => {
  it('[SC-013] the repaired change has archived artifacts and delta specs', () => {
    const archivedFolders = archivedDirsFor(REPAIRED_CHANGE);
    expect(archivedFolders.length, `expected an archived folder for ${REPAIRED_CHANGE}`).toBe(1);
    const archivedFolder = archivedFolders[0];
    if (archivedFolder === undefined) {
      return;
    }
    expect(relativeToRepo(archivedFolder)).toMatch(
      new RegExp(`^openspec/changes/archive/\\d{4}-\\d{2}-\\d{2}-${REPAIRED_CHANGE}$`),
    );
    const requiredFiles = [
      'proposal.md',
      'design.md',
      'tasks.md',
      'specs/deployment-config/spec.md',
      'specs/error-page-404/spec.md',
    ];
    for (const relativeFile of requiredFiles) {
      expect(
        existsSync(join(archivedFolder, relativeFile)),
        `missing archived artifact: ${relativeFile}`,
      ).toBe(true);
    }
  });

  it('[SC-014] specs_applied matches the archived deltas and states the nginx 404 requirement', () => {
    const entry = MANIFEST.changes.find((item) => item.change_name === REPAIRED_CHANGE);
    expect(entry, `manifest entry ${REPAIRED_CHANGE} must exist`).toBeDefined();
    const archivedFolder = archivedDirsFor(REPAIRED_CHANGE)[0];
    expect(archivedFolder, `expected an archived folder for ${REPAIRED_CHANGE}`).toBeDefined();
    if (entry === undefined || archivedFolder === undefined) {
      return;
    }
    const specsDir = join(archivedFolder, 'specs');
    const archivedCapabilities = existsSync(specsDir)
      ? readdirSync(specsDir)
          .filter((name) => statSync(join(specsDir, name)).isDirectory())
          .sort()
      : [];
    expect([...(entry.specs_applied ?? [])].sort()).toEqual(archivedCapabilities);
    expect(archivedCapabilities).toEqual(['deployment-config', 'error-page-404']);

    const deltaPath = join(specsDir, 'deployment-config', 'spec.md');
    expect(existsSync(deltaPath)).toBe(true);
    if (!existsSync(deltaPath)) {
      return;
    }
    const delta = readFileSync(deltaPath, 'utf8');
    expect(delta).toMatch(/Nginx sirve la página 404 personalizada en rutas inexistentes/i);
    expect(delta).toMatch(/error_page 404 \/404\.html;/);
  });
});
