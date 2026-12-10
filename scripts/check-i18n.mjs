import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const LOCALES_TS_PATH = path.join(REPO_ROOT, 'i18n', 'locales.ts');
const UI_LOCALES_DIR = path.join(REPO_ROOT, 'i18n', 'locales');
const STORE_LOCALES_DIR = path.join(REPO_ROOT, 'locales');

function parseDeclaredLocales() {
  const src = fs.readFileSync(LOCALES_TS_PATH, 'utf8');
  const rows = [];
  const re = /\{\s*code:\s*'([^']+)',\s*chromeLocale:\s*'([^']+)',\s*antdLocale:\s*'([^']+)',\s*websitePath:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    rows.push({
      code: m[1],
      chromeLocale: m[2],
      antdLocale: m[3],
      websitePath: m[4],
    });
  }
  return rows;
}

function flattenEntries(obj, prefix = '') {
  const out = new Map();
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      for (const [k, v] of flattenEntries(val, fullKey)) {
        out.set(k, v);
      }
    } else {
      out.set(fullKey, val);
    }
  }
  return out;
}

function extractPlaceholders(str) {
  const vars = new Set();
  const re = /\{\{\s*([^}\s]+)\s*\}\}/g;
  let m;
  while ((m = re.exec(str)) !== null) {
    vars.add(m[1]);
  }
  return [...vars].sort();
}

function walkTsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const errors = [];
const declaredLocales = parseDeclaredLocales();
if (declaredLocales.length === 0) {
  errors.push('Failed to parse UI_LOCALES from i18n/locales.ts');
}

const enPath = path.join(UI_LOCALES_DIR, 'en.json');
const enJson = JSON.parse(fs.readFileSync(enPath, 'utf8'));
const enFlat = flattenEntries(enJson);

// 1. Validate every UI locale file matches en.json keys & placeholders
for (const { code, chromeLocale } of declaredLocales) {
  const uiPath = path.join(UI_LOCALES_DIR, `${code}.json`);
  if (!fs.existsSync(uiPath)) {
    errors.push(`Missing UI locale file: i18n/locales/${code}.json`);
    continue;
  }

  let localeJson;
  try {
    localeJson = JSON.parse(fs.readFileSync(uiPath, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in i18n/locales/${code}.json: ${err.message}`);
    continue;
  }

  const flat = flattenEntries(localeJson);
  for (const [key, enVal] of enFlat) {
    if (!flat.has(key)) {
      errors.push(`[${code}] Missing key: ${key}`);
      continue;
    }
    const val = flat.get(key);
    if (typeof val !== 'string' || !val.trim()) {
      errors.push(`[${code}] Empty or non-string value for key: ${key}`);
      continue;
    }
    const enVars = extractPlaceholders(String(enVal));
    const locVars = extractPlaceholders(val);
    if (enVars.join(',') !== locVars.join(',')) {
      errors.push(
        `[${code}] Placeholder mismatch on "${key}": expected [${enVars.join(', ')}], got [${locVars.join(', ')}]`
      );
    }
  }

  for (const key of flat.keys()) {
    if (!enFlat.has(key)) {
      errors.push(`[${code}] Extra unused key not in en.json: ${key}`);
    }
  }

  // 2. Validate Chrome store _locales/<chromeLocale>/messages.json
  const storePath = path.join(STORE_LOCALES_DIR, chromeLocale, 'messages.json');
  if (!fs.existsSync(storePath)) {
    errors.push(`Missing store locale file: locales/${chromeLocale}/messages.json`);
    continue;
  }

  let storeJson;
  try {
    storeJson = JSON.parse(fs.readFileSync(storePath, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in locales/${chromeLocale}/messages.json: ${err.message}`);
    continue;
  }

  const nameMsg = storeJson?.extensionName?.message;
  const descMsg = storeJson?.extensionDescription?.message;
  if (typeof nameMsg !== 'string' || !nameMsg.trim()) {
    errors.push(`[locales/${chromeLocale}] Missing extensionName.message`);
  } else if (nameMsg.length > 75) {
    errors.push(`[locales/${chromeLocale}] extensionName.message exceeds 75 chars (${nameMsg.length})`);
  }

  if (typeof descMsg !== 'string' || !descMsg.trim()) {
    errors.push(`[locales/${chromeLocale}] Missing extensionDescription.message`);
  } else if (descMsg.length > 132) {
    errors.push(`[locales/${chromeLocale}] extensionDescription.message exceeds 132 chars (${descMsg.length})`);
  }
}

// 3. Validate all static t('...') calls and labelKey: '...' properties resolve in en.json
const codeFiles = ['options', 'popup', 'contents', 'lib', 'tabs'].flatMap((dir) =>
  walkTsFiles(path.join(REPO_ROOT, dir))
);
for (const file of codeFiles) {
  const text = fs.readFileSync(file, 'utf8');
  const patterns = [
    /\b(?:i18n\.)?t\(\s*(['"])((?:\\.|(?!\1).)*?)\1/g,
    /\blabelKey\s*:\s*(['"])((?:\\.|(?!\1).)*?)\1/g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const key = m[2];
      if (!enFlat.has(key)) {
        const rel = path.relative(REPO_ROOT, file).replace(/\\/g, '/');
        errors.push(`Code references missing i18n key "${key}" in ${rel}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`i18n check failed with ${errors.length} error(s):`);
  for (const err of errors.slice(0, 60)) {
    console.error('  -', err);
  }
  if (errors.length > 60) {
    console.error(`  ... and ${errors.length - 60} more.`);
  }
  process.exit(1);
}

console.log(
  `i18n check passed: ${declaredLocales.length} UI locales (${enFlat.size} keys each) + ${declaredLocales.length} store _locales verified.`
);
