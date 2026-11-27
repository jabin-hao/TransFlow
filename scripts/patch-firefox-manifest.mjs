import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const manifestPath = path.join(repoRoot, 'build', 'firefox-mv3-prod', 'manifest.json');

if (!fs.existsSync(manifestPath)) {
  console.error(`Firefox manifest not found at: ${manifestPath}`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const geckoId = process.env.FIREFOX_GECKO_ID || 'transflow@jabin-hao.github.io';

manifest.browser_specific_settings = {
  ...(manifest.browser_specific_settings ?? {}),
  gecko: {
    ...(manifest.browser_specific_settings?.gecko ?? {}),
    id: geckoId,
    strict_min_version: '140.0',
    data_collection_permissions: {
      required: ['websiteContent'],
    },
  },
};

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Patched Firefox manifest at ${manifestPath} (gecko.id=${geckoId})`);
