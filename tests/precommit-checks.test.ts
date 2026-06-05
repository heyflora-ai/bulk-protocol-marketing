import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const scriptPath = path.resolve(__dirname, '..', 'scripts', 'precommit-checks.mjs');

function makeRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), 'precommit-test-'));
  execSync('git init -q', { cwd: dir });
  execSync('git config user.email test@test.test', { cwd: dir });
  execSync('git config user.name test', { cwd: dir });
  mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  cpSync(scriptPath, path.join(dir, 'scripts', 'precommit-checks.mjs'));
  return dir;
}

function run(repo: string) {
  return spawnSync('node', ['scripts/precommit-checks.mjs'], {
    cwd: repo,
    encoding: 'utf8',
  });
}

describe('precommit-checks', () => {
  let repo: string;

  beforeAll(() => {
    repo = makeRepo();
  });

  afterAll(() => {
    rmSync(repo, { recursive: true, force: true });
  });

  it('passes with a clean staged file', () => {
    writeFileSync(path.join(repo, 'a.ts'), 'export const a = 1;\n');
    execSync('git add a.ts', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(0);
    execSync('git rm --cached a.ts', { cwd: repo });
  });

  it('blocks a staged .env file', () => {
    writeFileSync(path.join(repo, '.env'), 'SECRET=foo\n');
    execSync('git add -f .env', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/forbidden filename/);
    execSync('git rm --cached -f .env', { cwd: repo });
  });

  it('blocks a merge conflict marker', () => {
    writeFileSync(path.join(repo, 'b.md'), '<<<<<<< HEAD\nhi\n=======\nbye\n>>>>>>> branch\n');
    execSync('git add b.md', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/merge conflict marker/);
    execSync('git rm --cached b.md', { cwd: repo });
  });

  it('blocks an AWS access key id', () => {
    // Split literal so this source file does not itself contain a real AWS key pattern.
    const fakeAwsKey = 'AKIA' + 'IOSFODNN7EXAMPLE';
    writeFileSync(path.join(repo, 'c.ts'), `const k = "${fakeAwsKey}";\n`);
    execSync('git add c.ts', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/AWS access key id/);
    execSync('git rm --cached c.ts', { cwd: repo });
  });

  it('blocks high-entropy NEXT_PUBLIC values', () => {
    // File on disk needs literal:  NEXT_PUBLIC_KEY="<33-char value>"
    // Split prefix so this source file does not itself trigger the regex.
    const longValue = 'abc123def456ghi789jkl012mno345pqr';
    const fileContent = 'const x = `' + 'NEXT_PUBLIC' + '_KEY="' + longValue + '"`;\n';
    writeFileSync(path.join(repo, 'd.ts'), fileContent);
    execSync('git add d.ts', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/NEXT_PUBLIC_/);
    execSync('git rm --cached d.ts', { cwd: repo });
  });

  it('blocks lockfile drift', () => {
    writeFileSync(path.join(repo, 'package.json'), '{"name":"x"}\n');
    execSync('git add package.json', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/pnpm-lock\.yaml/);
    execSync('git rm --cached package.json', { cwd: repo });
  });
});
