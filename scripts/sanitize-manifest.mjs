import fs from 'node:fs';
import path from 'node:path';

const targetArg = process.argv[2] || 'build/chrome-mv3-prod';
const targetDir = path.resolve(process.cwd(), targetArg);
const manifestPath = path.join(targetDir, 'manifest.json');

if (!fs.existsSync(manifestPath)) {
  console.error(`Manifest not found at: ${manifestPath}`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
let removedCount = 0;

if (Array.isArray(manifest.web_accessible_resources)) {
  const sanitizedGroups = [];

  for (const group of manifest.web_accessible_resources) {
    if (!group || !Array.isArray(group.resources)) {
      continue;
    }

    const validResources = group.resources.filter((resourcePath) => {
      if (typeof resourcePath !== 'string') {
        removedCount++;
        return false;
      }
      if (resourcePath.includes('*')) {
        return true;
      }
      const normalized = resourcePath.replace(/^\/+/, '');
      const fullPath = path.join(targetDir, normalized);
      const exists = fs.existsSync(fullPath);
      if (!exists) {
        removedCount++;
      }
      return exists;
    });

    if (validResources.length > 0) {
      sanitizedGroups.push({
        ...group,
        resources: validResources,
      });
    }
  }

  if (sanitizedGroups.length > 0) {
    manifest.web_accessible_resources = sanitizedGroups;
  } else {
    delete manifest.web_accessible_resources;
  }
}

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Sanitized ${manifestPath} (removed ${removedCount} phantom resource entries)`);

const localesSrcDir = path.resolve(process.cwd(), 'i18n/locales');
const localesDestDir = path.join(targetDir, 'i18n');

if (fs.existsSync(localesSrcDir)) {
  fs.mkdirSync(localesDestDir, { recursive: true });
  let copiedLocales = 0;

  for (const fileName of fs.readdirSync(localesSrcDir)) {
    if (!fileName.endsWith('.json')) {
      continue;
    }
    fs.copyFileSync(path.join(localesSrcDir, fileName), path.join(localesDestDir, fileName));
    copiedLocales++;
  }

  console.log(`Copied ${copiedLocales} i18n locale bundles into ${localesDestDir}`);
}
