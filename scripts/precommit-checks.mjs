#!/usr/bin/env node
// Pre-commit checks: forbidden filenames, large files, merge markers, secret patterns.
// Runs before lint-staged so the cheapest signal fails first.

import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const MAX_BYTES = 1024 * 1024; // 1 MB

const FORBIDDEN_NAMES = [
  /(^|\/)\.env$/,
  /(^|\/)\.env\.(?!example$)[^/]+$/,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /(^|\/)id_(rsa|ed25519|ecdsa|dsa)(\.pub)?$/,
  /service[-_]?account.*\.json$/i,
  /credentials?.*\.json$/i,
  /(^|\/)\.npmrc$/,
];

const SECRET_PATTERNS = [
  { name: 'AWS access key id', re: /AKIA[0-9A-Z]{16}/ },
  {
    name: 'AWS secret key assignment',
    re: /aws_secret_access_key\s*[:=]\s*['"][A-Za-z0-9/+=]{40}['"]/i,
  },
  { name: 'GCP private key block', re: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/ },
  { name: 'GitHub PAT (classic)', re: /\bghp_[A-Za-z0-9]{36}\b/ },
  { name: 'GitHub fine-grained PAT', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: 'Slack token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  {
    name: 'Generic secret assignment',
    re: /\b(api[_-]?key|secret|token|password|passwd)\s*[:=]\s*['"][A-Za-z0-9_\-./+=]{24,}['"]/i,
  },
];

const MERGE_MARKER = /^(<<<<<<< |>>>>>>> |=======$)/m;

// Anything prefixed NEXT_PUBLIC_ is shipped to the browser. Flag values that
// look like real tokens (long, high-entropy alphanumerics) so secrets don't
// leak into the client bundle by accident.
const NEXT_PUBLIC_SECRET = /\bNEXT_PUBLIC_[A-Z0-9_]+\s*[:=]\s*['"][A-Za-z0-9_\-./+=]{24,}['"]/;

const TEXT_EXT = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.mdx',
  '.css',
  '.scss',
  '.html',
  '.yaml',
  '.yml',
  '.txt',
  '.env',
  '.sh',
  '.toml',
]);

function staged() {
  const out = execSync('git diff --cached --name-only --diff-filter=ACM', { encoding: 'utf8' });
  return out.split('\n').filter(Boolean);
}

function extOf(path) {
  const i = path.lastIndexOf('.');
  return i >= 0 ? path.slice(i).toLowerCase() : '';
}

const failures = [];

for (const file of staged()) {
  for (const pattern of FORBIDDEN_NAMES) {
    if (pattern.test(file)) {
      failures.push(`forbidden filename: ${file} (matches ${pattern})`);
    }
  }

  let size = 0;
  try {
    size = statSync(file).size;
  } catch {
    continue;
  }

  if (size > MAX_BYTES) {
    failures.push(`file too large (${(size / 1024 / 1024).toFixed(2)} MB > 1 MB): ${file}`);
    continue;
  }

  if (!TEXT_EXT.has(extOf(file)) && extOf(file) !== '') continue;

  let content = '';
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    continue;
  }

  if (MERGE_MARKER.test(content)) {
    failures.push(`merge conflict marker in: ${file}`);
  }

  if (NEXT_PUBLIC_SECRET.test(content)) {
    failures.push(
      `NEXT_PUBLIC_ value looks like a secret (it would be shipped to the browser): ${file}`,
    );
  }

  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(content)) {
      failures.push(`possible secret (${name}) in: ${file}`);
    }
  }
}

// Lockfile drift: if package.json changed, pnpm-lock.yaml must change too.
const stagedSet = new Set(staged());
if (stagedSet.has('package.json') && !stagedSet.has('pnpm-lock.yaml')) {
  failures.push(
    'package.json is staged but pnpm-lock.yaml is not — run `pnpm install` and stage the lockfile.',
  );
}

if (failures.length) {
  console.error('\n[precommit-checks] blocked:');
  for (const f of failures) console.error('  - ' + f);
  console.error(
    '\nIf any of these are false positives, fix the file or remove the offending content.',
  );
  console.error('Do NOT bypass with --no-verify unless you really mean it.\n');
  process.exit(1);
}
