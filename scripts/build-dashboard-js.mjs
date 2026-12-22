#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const root = process.cwd();
const dashboardHtmlPath = join(root, 'dashboard.html');
const adminHtmlPath = join(root, 'admin.html');
// The partner portal loads the shared sign-in screen from this build.
const partnerHtmlPath = join(root, 'partner-dashboard.html');
const sourceDir = join(root, 'assets/dashboard');
const outputDir = join(root, 'assets/dashboard-compiled');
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

const htmlPaths = [dashboardHtmlPath, adminHtmlPath, partnerHtmlPath].filter(path => existsSync(path));
const readScriptRefs = html => {
  const sourceRefs = [...html.matchAll(/<script\b[^>]*\btype=["']text\/babel["'][^>]*\bsrc=["']\/assets\/dashboard\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g)]
    .map(match => match[1]);
  const compiledRefs = [...html.matchAll(/<script\b(?![^>]*\btype=["']text\/babel["'])[^>]*\bsrc=["']\/assets\/dashboard-compiled\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g)]
    .map(match => match[1]);
  return sourceRefs.length ? sourceRefs : compiledRefs;
};
const htmlFiles = htmlPaths.map(path => ({ path, html: readFileSync(path, 'utf8') }));
const htmlScriptRefs = [...new Set(htmlFiles.flatMap(file => readScriptRefs(file.html)))];
const dashboardSourceRefs = readdirSync(sourceDir)
  .filter(file => file.endsWith('.js'))
  .sort((a, b) => a.localeCompare(b));
const scriptRefs = [...new Set([...htmlScriptRefs, ...dashboardSourceRefs])];

if (!scriptRefs.length) {
  console.error('Could not find dashboard script tags in dashboard.html or admin.html.');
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
  '--outdir=assets/dashboard-compiled',
  '--loader:.js=jsx',
  '--jsx-factory=React.createElement',
  '--jsx-fragment=React.Fragment',
  '--target=es2020',
  '--minify-syntax',
  '--minify-whitespace',
  '--sourcemap',
  '--log-level=warning',
], { cwd: root, stdio: 'inherit' });

for (const file of htmlFiles) {
  const nextHtml = file.html
    .replace(/\n?\s*<script\b[^>]*\bsrc=["']https:\/\/unpkg\.com\/@babel\/standalone@[^"']+["'][^>]*><\/script>/, '')
    .replace(/<script\b[^>]*\btype=["']text\/babel["'][^>]*\bsrc=["']\/assets\/dashboard\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g, (_match, sourceFile) => (
      `<script defer src="/assets/dashboard-compiled/${sourceFile}?v=${version}"></script>`
    ))
    .replace(/<script\b(?![^>]*\btype=["']text\/babel["'])[^>]*\bsrc=["']\/assets\/dashboard-compiled\/([^?"']+\.js)(?:\?v=[^"']*)?["'][^>]*><\/script>/g, (_match, sourceFile) => (
      `<script defer src="/assets/dashboard-compiled/${sourceFile}?v=${version}"></script>`
    ));
  writeFileSync(file.path, nextHtml);
}

console.log(`Compiled ${scriptRefs.length} dashboard file${scriptRefs.length === 1 ? '' : 's'} to assets/dashboard-compiled/`);
console.log(`Updated ${htmlFiles.length} dashboard HTML file${htmlFiles.length === 1 ? '' : 's'} to ${version}`);
console.log(`First: ${basename(scriptRefs[0])}`);
console.log(`Last: ${basename(scriptRefs[scriptRefs.length - 1])}`);
