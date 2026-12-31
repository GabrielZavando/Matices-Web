// Contract test for the 404 page description copy updated by commit 4b9292f
// (reconstructed change `nginx-custom-404-coolify`, scenario SC-004).
//
// Static artifact assertion (decision (a) in design.md Gap A): the approved
// description copy lives in `src/pages/404.astro`. It is kept out of
// `nginxConfig.spec.ts`, which owns nginx configuration only.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(process.cwd());
const PAGE_404_PATH = resolve(REPO_ROOT, 'src/pages/404.astro');

const APPROVED_DESCRIPTION =
  'La página que buscas no está disponible o ha sido movida. Pero no te preocupes, estamos aquí para guiarte de vuelta hacia el crecimiento y el bienestar organizacional.';
const PREVIOUS_DESCRIPTION_FRAGMENT = 'estrategia y desarrollo B2B en reclutamiento';

const PAGE_404 = readFileSync(PAGE_404_PATH, 'utf8');

describe('404 page metadata description copy (nginx-custom-404-coolify)', () => {
  it('[SC-004] renders the approved description copy from commit 4b9292f', () => {
    expect(PAGE_404).toContain(APPROVED_DESCRIPTION);
    expect(PAGE_404).not.toContain(PREVIOUS_DESCRIPTION_FRAGMENT);
    expect(PAGE_404).toMatch(
      /description="La página que buscas no está disponible o ha sido movida\. Pero no te preocupes, estamos aquí para guiarte de vuelta hacia el crecimiento y el bienestar organizacional\."/,
    );
  });
});
