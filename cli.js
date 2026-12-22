#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { checkPaths } from './check.js';

const messages = {
  'windows-device': 'Reserved Windows device name',
  'windows-character': 'Character forbidden on Windows',
  'windows-ending': 'Ends in a space or period',
  collision: 'Paths can resolve to the same name'
};

function main() {
  const { values } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      json: { type: 'boolean' }
    }
  });
  if (values.help) {
    console.log('Usage: pathtruce [--json]\nCheck all paths in the current Git index.\nExit codes: 0 clean, 1 issues, 2 error.');
    return 0;
  }

  const bytes = execFileSync('git', ['ls-files', '--cached', '--full-name', '-z', '--', ':/'], {
    maxBuffer: 128 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const paths = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
    .decode(bytes).split('\0').filter(Boolean);
  const issues = checkPaths(paths);
  if (values.json) {
    console.log(JSON.stringify({ checked: paths.length, issues }, null, 2));
  } else {
    for (const { rule, path, other } of issues) {
      const pair = other === undefined ? '' : ' and ' + JSON.stringify(other);
      console.log(messages[rule] + ': ' + JSON.stringify(path) + pair);
    }
    console.log('Checked %d paths. Found %d issues.', paths.length, issues.length);
  }
  return issues.length ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error('pathtruce: ' + error.message);
  process.exitCode = 2;
}
