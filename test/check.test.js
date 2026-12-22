import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPaths } from '../check.js';

test('allows ordinary paths, repeated entries and near misses', () => {
  assert.deepEqual(checkPaths(['.env.example', 'a/b', 'a/b', 'b/b', 'com10', 'context', 'auxiliary']), []);
});

test('reports shared reserved directories once and handles extensions', () => {
  const paths = ['Aux/a', 'Aux/b', 'cOn.txt', 'LPT².tar.gz', 'com1'];
  assert.deepEqual(checkPaths(paths), ['Aux', 'cOn.txt', 'LPT².tar.gz', 'com1']
    .map(path => ({ rule: 'windows-device', path })));
});

test('detects trailing dots, spaces, control characters and backslashes', () => {
  assert.deepEqual(checkPaths(['a.', 'b ', 'a\nb', 'a\\b', 'a:b']).map(i => i.rule),
    ['windows-ending', 'windows-ending', 'windows-character', 'windows-character', 'windows-character']);
});

test('recognizes equivalent Unicode spellings', () => {
  assert.deepEqual(checkPaths(['café', 'cafe\u0301']), [
    { rule: 'collision', path: 'cafe\u0301', other: 'café' }
  ]);
});

test('detects directory and file versus directory conflicts', () => {
  assert.deepEqual(checkPaths(['Docs/a', 'docs/b', 'README', 'readme/index']), [
    { rule: 'collision', path: 'docs', other: 'Docs' },
    { rule: 'collision', path: 'readme', other: 'README' }
  ]);
});

const cli = fileURLToPath(new URL('../cli.js', import.meta.url));

test('CLI checks the whole index from a subdirectory and ignores untracked files', t => {
  const dir = mkdtempSync(join(tmpdir(), 'pathtruce-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cwd = join(dir, 'nested');
  mkdirSync(cwd);
  const git = (...args) => execFileSync('git', args, { cwd: dir });
  const run = () => spawnSync(process.execPath, [cli, '--json'], { cwd, encoding: 'utf8' });
  git('init', '-q');
  writeFileSync(join(dir, 'my file.txt'), '');
  git('add', 'my file.txt');
  writeFileSync(join(cwd, 'other.txt'), '');
  const clean = run();
  assert.equal(clean.status, 0, clean.stderr);
  assert.deepEqual(JSON.parse(clean.stdout), { checked: 1, issues: [] });

  // Construct a collision without needing a case-sensitive working tree.
  const hash = git('rev-parse', ':my file.txt').toString().trim();
  git('-c', 'core.ignorecase=false', 'update-index', '--add', '--cacheinfo', '100644', hash, 'MY FILE.txt');
  const result = run();
  assert.equal(result.status, 1, result.stderr);
  assert.equal(JSON.parse(result.stdout).issues[0].rule, 'collision');
});

test('CLI rejects unknown options with exit code 2', () => {
  assert.equal(spawnSync(process.execPath, [cli, '--unknown']).status, 2);
});
