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

if (Array.isArray(manifest.content_scripts)) {
  const leakedCss = manifest.content_scripts.flatMap((entry) =>
    Array.isArray(entry?.css) ? entry.css : []
  );
  if (leakedCss.length > 0) {
    console.error(
      `Host CSS leak detected in manifest.json content_scripts: ${leakedCss.join(', ')}. All content-script styles must be injected via Shadow DOM getStyle().`
    );
    process.exit(1);
  }
}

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

manifest.content_security_policy = {
  ...(manifest.content_security_policy || {}),
  extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
};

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

const pdfjsRootDir = path.resolve(process.cwd(), 'node_modules/pdfjs-dist');
const pdfjsDestDir = path.join(targetDir, 'pdfjs');

if (fs.existsSync(pdfjsRootDir)) {
  fs.mkdirSync(pdfjsDestDir, { recursive: true });

  const workerCandidates = [
    path.join(pdfjsRootDir, 'build/pdf.worker.min.mjs'),
    path.join(pdfjsRootDir, 'legacy/build/pdf.worker.min.mjs'),
  ];
  const workerSrc = workerCandidates.find((candidate) => fs.existsSync(candidate));
  if (workerSrc) {
    fs.copyFileSync(workerSrc, path.join(pdfjsDestDir, 'pdf.worker.min.mjs'));
  }

  for (const assetDir of ['cmaps', 'standard_fonts']) {
    const srcDir = path.join(pdfjsRootDir, assetDir);
    const destDir = path.join(pdfjsDestDir, assetDir);
    if (fs.existsSync(srcDir)) {
      fs.cpSync(srcDir, destDir, { recursive: true, force: true });
    }
  }

  console.log(`Copied PDF.js worker and font assets into ${pdfjsDestDir}`);
}

const ortDistDir = path.resolve(process.cwd(), 'node_modules/onnxruntime-web/dist');
const ortDestDir = path.join(targetDir, 'ort');

if (fs.existsSync(ortDistDir)) {
  fs.mkdirSync(ortDestDir, { recursive: true });
  let copiedOrtFiles = 0;

  for (const fileName of fs.readdirSync(ortDistDir)) {
    if (!/^ort-wasm.*\.(?:wasm|mjs)$/i.test(fileName)) {
      continue;
    }
    fs.copyFileSync(path.join(ortDistDir, fileName), path.join(ortDestDir, fileName));
    copiedOrtFiles++;
  }

  console.log(`Copied ${copiedOrtFiles} ONNX Runtime Web assets into ${ortDestDir}`);
}
