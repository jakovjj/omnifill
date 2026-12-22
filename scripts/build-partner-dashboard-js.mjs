#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const root = process.cwd();
const htmlPath = join(root, 'partner-dashboard.html');
const sourceDir = join(root, 'assets/partner-dashboard');
const outputDir = join(root, 'assets/partner-dashboard-compiled');
const args = process.argv.slice(2);
const explicitVersionArg = args.find(arg => arg.startsWith('--version='));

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

const version = explicitVersionArg ? explicitVersionArg.slice('--version='.length).trim() : timestampVersion();
if (!version) {
  console.error('Version cannot be empty.');
  process.exit(1);
}

const html = readFileSync(htmlPath, 'utf8');
const sourceRefs = [...html.matchAll(/<script\b[^>]*\btype=["']text\/babel["'][^>]*\bsrc=["']\/assets\/partner-dashboard\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g)]
  .map(match => match[1]);
const compiledRefs = [...html.matchAll(/<script\b(?![^>]*\btype=["']text\/babel["'])[^>]*\bsrc=["']\/assets\/partner-dashboard-compiled\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g)]
  .map(match => match[1]);
const scriptRefs = sourceRefs.length ? sourceRefs : compiledRefs;

if (!scriptRefs.length) {
  console.error('Could not find partner dashboard script tags in partner-dashboard.html.');
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  if (entry.endsWith('.js') || entry.endsWith('.js.map')) rmSync(join(outputDir, entry));
}

const sourcePaths = scriptRefs.map(file => join(sourceDir, file));
execFileSync('npx', [
  '--yes',
  'esbuild',
  ...sourcePaths,
  '--outdir=assets/partner-dashboard-compiled',
  '--loader:.js=jsx',
  '--jsx-factory=React.createElement',
  '--jsx-fragment=React.Fragment',
  '--target=es2020',
  '--minify-syntax',
  '--minify-whitespace',
  '--sourcemap',
  '--log-level=warning',
], { cwd: root, stdio: 'inherit' });

const nextHtml = html
  .replace(/\n?\s*<script\b[^>]*\bsrc=["']https:\/\/unpkg\.com\/@babel\/standalone@[^"']+["'][^>]*><\/script>/, '')
  .replace(/<script\b[^>]*\btype=["']text\/babel["'][^>]*\bsrc=["']\/assets\/partner-dashboard\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g, (_match, file) => (
    `<script defer src="/assets/partner-dashboard-compiled/${file}?v=${version}"></script>`
  ))
  .replace(/<script\b(?![^>]*\btype=["']text\/babel["'])[^>]*\bsrc=["']\/assets\/partner-dashboard-compiled\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g, (_match, file) => (
    `<script defer src="/assets/partner-dashboard-compiled/${file}?v=${version}"></script>`
  ));

writeFileSync(htmlPath, nextHtml);

console.log(`Compiled ${scriptRefs.length} partner dashboard file${scriptRefs.length === 1 ? '' : 's'} to assets/partner-dashboard-compiled/`);
console.log(`Updated partner-dashboard.html script refs to ${version}`);
console.log(`First: ${basename(scriptRefs[0])}`);
console.log(`Last: ${basename(scriptRefs[scriptRefs.length - 1])}`);
