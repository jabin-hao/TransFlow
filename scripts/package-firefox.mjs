import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const buildDir = path.join(repoRoot, 'build');
const firefoxBuildDir = path.join(buildDir, 'firefox-mv3-prod');
const firefoxZipPath = path.join(buildDir, 'firefox-mv3-prod.zip');
const sourceZipPath = path.join(buildDir, 'transflow-source.zip');

if (!fs.existsSync(firefoxBuildDir)) {
  console.error(`Firefox build directory not found: ${firefoxBuildDir}. Run "pnpm build:firefox" first.`);
  process.exit(1);
}

const manifestPath = path.join(firefoxBuildDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (!manifest.browser_specific_settings?.gecko?.id) {
  console.error('Missing browser_specific_settings.gecko.id in Firefox manifest.json. Run "pnpm build:firefox".');
  process.exit(1);
}

function walkFiles(dirPath, rootDir, shouldSkip) {
  const results = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const relPosix = path.relative(rootDir, fullPath).split(path.sep).join('/');

    if (shouldSkip?.(relPosix, entry)) {
      continue;
    }

    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, rootDir, shouldSkip));
    } else if (entry.isFile()) {
      results.push({ fullPath, entryName: relPosix });
    }
  }

  return results;
}

function createZipFromFileList(zipPath, baseDir, fileEntries) {
  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
  }

  if (process.platform === 'win32') {
    const planPath = path.join(
      os.tmpdir(),
      `transflow-zip-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.json`
    );
    fs.writeFileSync(planPath, JSON.stringify({ zipPath, entries: fileEntries }), 'utf8');

    try {
      const psScript = [
        "$ErrorActionPreference = 'Stop'",
        'Add-Type -AssemblyName System.IO.Compression',
        'Add-Type -AssemblyName System.IO.Compression.FileSystem',
        "$plan = Get-Content -Raw -Encoding UTF8 -Path $env:TRANSFLOW_ZIP_PLAN | ConvertFrom-Json",
        "$archive = [System.IO.Compression.ZipFile]::Open($plan.zipPath, [System.IO.Compression.ZipArchiveMode]::Create)",
        'try {',
        '  foreach ($item in $plan.entries) {',
        '    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $item.fullPath, $item.entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null',
        '  }',
        '} finally {',
        '  $archive.Dispose()',
        '}',
      ].join('; ');

      execFileSync('powershell', ['-NoProfile', '-Command', psScript], {
        env: { ...process.env, TRANSFLOW_ZIP_PLAN: planPath },
        stdio: 'inherit',
      });
    } finally {
      if (fs.existsSync(planPath)) {
        fs.unlinkSync(planPath);
      }
    }
    return;
  }

  const relPaths = fileEntries.map((item) => item.entryName);
  execFileSync('zip', ['-q', '-@', zipPath], {
    cwd: baseDir,
    input: `${relPaths.join('\n')}\n`,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}

// 1. Package build/firefox-mv3-prod.zip
const firefoxEntries = walkFiles(firefoxBuildDir, firefoxBuildDir);
createZipFromFileList(firefoxZipPath, firefoxBuildDir, firefoxEntries);
console.log(`Created ${firefoxZipPath} (${firefoxEntries.length} files, ${(fs.statSync(firefoxZipPath).size / 1024 / 1024).toFixed(2)} MB)`);

// 2. Package clean AMO source review archive build/transflow-source.zip
const sourceRootFiles = [
  '.gitignore',
  '.prettierrc.mjs',
  'DESIGN.md',
  'LICENSE',
  'PRIVACY.md',
  'README.md',
  'SOURCE_BUILD.md',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'tsconfig.json',
  'assets/icon.png',
  'assets/logo.png',
];

const sourceDirs = [
  'assets/brands',
  'background',
  'contents',
  'i18n',
  'lib',
  'locales',
  'options',
  'popup',
  'scripts',
  'tabs',
];

const sourceEntries = [];

for (const relPath of sourceRootFiles) {
  const fullPath = path.join(repoRoot, relPath);
  if (fs.existsSync(fullPath)) {
    sourceEntries.push({ fullPath, entryName: relPath });
  }
}

for (const dir of sourceDirs) {
  const fullDir = path.join(repoRoot, dir);
  if (!fs.existsSync(fullDir)) {
    continue;
  }
  sourceEntries.push(
    ...walkFiles(fullDir, repoRoot, (relPosix, entry) => {
      const name = entry.name;
      return name === '.DS_Store' || name.endsWith('.tsbuildinfo') || relPosix.includes('node_modules');
    })
  );
}

createZipFromFileList(sourceZipPath, repoRoot, sourceEntries);
console.log(`Created ${sourceZipPath} (${sourceEntries.length} files, ${(fs.statSync(sourceZipPath).size / 1024 / 1024).toFixed(2)} MB)`);
