// Contract test for the CI validation gates
// (change `repair-openspec-validation-and-ci-gates`, REQ-004/REQ-005).
//
// Reads `.github/workflows/ci.yml` as text (no YAML dependency) and asserts
// the workflow wiring: strict OpenSpec validation gates the build, and the
// `build` job cannot publish artifacts when lint or tests fail.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const REPO_ROOT = resolve(process.cwd());
const CI_WORKFLOW_PATH = join(REPO_ROOT, '.github', 'workflows', 'ci.yml');

interface JobBlock {
  readonly id: string;
  readonly raw: string;
  readonly lines: readonly string[];
}

function parseJobs(workflow: string): ReadonlyMap<string, JobBlock> {
  const lines = workflow.replace(/\r\n?/g, '\n').split('\n');
  const jobsStart = lines.findIndex((line) => /^jobs:\s*$/.test(line));
  const jobs = new Map<string, JobBlock>();
  if (jobsStart === -1) {
    return jobs;
  }
  let currentId: string | undefined;
  let currentLines: string[] = [];
  const flush = (): void => {
    if (currentId !== undefined) {
      jobs.set(currentId, {
        id: currentId,
        raw: currentLines.join('\n'),
        lines: currentLines,
      });
    }
    currentLines = [];
  };
  for (let index = jobsStart + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (line.trim().length > 0 && !/^\s/.test(line)) {
      break;
    }
    const header = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (header !== null) {
      flush();
      currentId = header[1] ?? '';
      continue;
    }
    if (currentId !== undefined) {
      currentLines.push(line);
    }
  }
  flush();
  return jobs;
}

function extractNeeds(job: JobBlock): readonly string[] {
  for (let index = 0; index < job.lines.length; index += 1) {
    const line = job.lines[index] ?? '';
    const inline = /^ {4}needs:\s*\[(.*)\]\s*$/.exec(line);
    if (inline !== null) {
      return (inline[1] ?? '')
        .split(',')
        .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
        .filter((item) => item.length > 0);
    }
    if (/^ {4}needs:\s*$/.test(line)) {
      const needs: string[] = [];
      for (let next = index + 1; next < job.lines.length; next += 1) {
        const item = /^ {6}-\s*(\S+)\s*$/.exec(job.lines[next] ?? '');
        if (item === null) {
          break;
        }
        needs.push((item[1] ?? '').replace(/^['"]|['"]$/g, ''));
      }
      return needs;
    }
  }
  return [];
}

function hasJobLevelAlwaysGuard(job: JobBlock): boolean {
  return job.lines.some((line) => /^ {4}if:\s*always\(\)\s*$/.test(line));
}

function hasContinueOnErrorTrue(job: JobBlock): boolean {
  return /continue-on-error:\s*true/.test(job.raw);
}

const WORKFLOW = readFileSync(CI_WORKFLOW_PATH, 'utf8');
const JOBS = parseJobs(WORKFLOW);

describe('CI validation gates (.github/workflows/ci.yml)', () => {
  it('[SC-007] defines an openspec-validate job that runs strict OpenSpec validation', () => {
    const job = JOBS.get('openspec-validate');
    expect(job, 'expected a job named openspec-validate in ci.yml').toBeDefined();
    expect(job?.raw).toMatch(/openspec validate --all --strict/);
  });

  it('[SC-008] the build job needs lint, test and openspec-validate', () => {
    const build = JOBS.get('build');
    expect(build, 'expected a build job in ci.yml').toBeDefined();
    const needs = build === undefined ? [] : extractNeeds(build);
    expect(needs).toEqual(expect.arrayContaining(['lint', 'test', 'openspec-validate']));
  });

  it('[SC-009] the build job has no unconditional guard or continue-on-error', () => {
    const build = JOBS.get('build');
    expect(build, 'expected a build job in ci.yml').toBeDefined();
    if (build === undefined) {
      return;
    }
    expect(hasJobLevelAlwaysGuard(build)).toBe(false);
    expect(hasContinueOnErrorTrue(build)).toBe(false);
  });

  it('[SC-010] only the build job uploads the dist artifact', () => {
    const uploadingJobs = [...JOBS.values()]
      .filter((job) => /actions\/upload-artifact@/.test(job.raw))
      .map((job) => job.id);
    expect(uploadingJobs).toEqual(['build']);
    const build = JOBS.get('build');
    expect(build?.raw).toMatch(/actions\/upload-artifact@/);
  });
});
