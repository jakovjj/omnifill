#!/usr/bin/env node
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const args = process.argv.slice(2);
const includeCss = args.includes('--include-css') || args.includes('--all-assets');
const dryRun = args.includes('--dry-run');
const explicitVersionArg = args.find(arg => arg.startsWith('--version='));
const explicitVersion = explicitVersionArg ? explicitVersionArg.slice('--version='.length).trim() : '';

const pad = value => String(value).padStart(2, '0');
const timestampVersion = () => {
  const now = new Date();
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '-',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
};

const version = explicitVersion || timestampVersion();
const htmlFiles = [];

const walk = dir => {
  for (const entry of readdirSync(dir)) {
    if (entry === '.git' || entry === 'server/node_modules') continue;
    const path = join(dir, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      walk(path);
    } else if (entry.endsWith('.html')) {
      htmlFiles.push(path);
    }
  }
};

walk(root);

const scriptPattern = /(<script\b[^>]*\bsrc=["'][^"']+\.js\?v=)([^"']+)(["'][^>]*><\/script>)/g;
const assetPattern = includeCss
  ? /((?:<script\b[^>]*\bsrc=|<link\b[^>]*\bhref=)["'][^"']+\.(?:js|css)\?v=)([^"']+)(["'][^>]*>)/g
  : scriptPattern;

let changedFiles = 0;
let changedRefs = 0;

for (const file of htmlFiles) {
  const before = readFileSync(file, 'utf8');
  let localChanges = 0;
  const after = before.replace(assetPattern, (match, prefix, current, suffix) => {
    if (current === version) return match;
    localChanges += 1;
    changedRefs += 1;
    return `${prefix}${version}${suffix}`;
  });

  if (!localChanges) continue;
  changedFiles += 1;
  if (!dryRun) writeFileSync(file, after);
  console.log(`${dryRun ? 'would update' : 'updated'} ${relative(root, file)} (${localChanges})`);
}

console.log(`${dryRun ? 'would bump' : 'bumped'} ${changedRefs} reference${changedRefs === 1 ? '' : 's'} in ${changedFiles} file${changedFiles === 1 ? '' : 's'} to ${version}`);
