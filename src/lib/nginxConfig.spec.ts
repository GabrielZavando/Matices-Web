// Contract test for the nginx custom-404 configuration
// (reconstructed change `nginx-custom-404-coolify`, scenarios SC-001..SC-003).
//
// Evidence type: static artifact/config contract (read from repository files).
// It does NOT validate production runtime behavior (no container launch, no
// HTTP request, no `nginx -t` execution). Mapping recorded in design.md §3
// "Scenario-to-assertion mapping (nginxConfig.spec.ts)".
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(process.cwd());

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(REPO_ROOT, relativePath), 'utf8');
}

function extractStage(dockerfile: string, stageName: string): string {
  const lines = dockerfile.split('\n');
  const startIndex = lines.findIndex((line) =>
    new RegExp(`^FROM\\s+\\S+\\s+AS\\s+${stageName}\\b`, 'i').test(line),
  );
  if (startIndex === -1) {
    return '';
  }
  const collected: string[] = [];
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (/^FROM\s+/i.test(line)) {
      break;
    }
    collected.push(line);
  }
  return collected.join('\n');
}

const NGINX_CONFIG = readRepoFile('nginx/default.conf');
const DOCKERFILE = readRepoFile('Dockerfile');
const RUNNER_STAGE = extractStage(DOCKERFILE, 'runner');

describe('nginx custom-404 configuration contract (nginx-custom-404-coolify)', () => {
  it('[SC-001] nginx declares error_page 404 /404.html;, try_files and the html root', () => {
    // A1
    expect(NGINX_CONFIG).toMatch(/^\s*error_page\s+404\s+\/404\.html;\s*$/m);
    // A2
    expect(NGINX_CONFIG).toMatch(/^\s*try_files\s+\$uri\s+\$uri\/\s+=404;\s*$/m);
    // A3
    expect(NGINX_CONFIG).toMatch(/^\s*root\s+\/usr\/share\/nginx\/html;\s*$/m);
    // A6
    expect(RUNNER_STAGE).toContain('COPY --from=builder /app/dist /usr/share/nginx/html');
  });

  it('[SC-002] the Dockerfile runner stage installs the nginx config and validates it', () => {
    // A4
    expect(RUNNER_STAGE).toContain('COPY nginx/default.conf /etc/nginx/conf.d/default.conf');
    // A5
    expect(RUNNER_STAGE).toMatch(/^\s*RUN\s+nginx\s+-t\s*$/m);
  });

  it('[SC-003] existing routes are served before the 404 fallback', () => {
    // A2 + A3: try_files checks $uri and $uri/ before returning =404.
    expect(NGINX_CONFIG).toMatch(/^\s*try_files\s+\$uri\s+\$uri\/\s+=404;\s*$/m);
    expect(NGINX_CONFIG).toMatch(/^\s*root\s+\/usr\/share\/nginx\/html;\s*$/m);
  });
});
