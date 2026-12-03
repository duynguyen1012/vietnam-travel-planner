import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGET_DIRS = ['assets/js', 'scripts', 'tests'];

function collectScripts(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectScripts(full));
    else if (/\.(?:mjs|js)$/.test(entry.name)) results.push(full);
  }
  return results;
}

const files = TARGET_DIRS.flatMap((rel) => collectScripts(path.join(ROOT, rel)));
for (const file of files) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
console.log(`Syntax check passed across ${files.length} JS/MJS files.`);
