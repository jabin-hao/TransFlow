# Building TransFlow for Firefox (AMO Review Instructions)

This document explains how to reproduce the compiled Firefox extension package (`build/firefox-mv3-prod.zip`) from this source archive.

## Prerequisites

- **Node.js**: `22.x` (tested with Node 22 LTS)
- **pnpm**: `11.x` (e.g. `corepack enable && corepack prepare pnpm@11 --activate` or `npm install -g pnpm@11`)

## Build Steps

1. Extract this archive and open a terminal in the extracted project root.
2. Install exact dependencies from `pnpm-lock.yaml`:

   ```bash
   pnpm install --frozen-lockfile
   ```

3. Build the production Firefox Manifest V3 bundle (this also applies `scripts/patch-firefox-manifest.mjs` to set `browser_specific_settings.gecko` in `manifest.json`):

   ```bash
   pnpm build:firefox
   ```

4. Optionally package the Firefox bundle into a zip archive:

   ```bash
   pnpm package:firefox
   ```

## Output

- Unpacked build directory: `build/firefox-mv3-prod`
- Packaged extension zip: `build/firefox-mv3-prod.zip`

## Notes for Reviewers

- No proprietary binaries or prebuilt extension bundles are included in this source archive; all TypeScript/React sources live under `background/`, `contents/`, `lib/`, `options/`, `popup/`, and `i18n/`.
- `scripts/patch-firefox-manifest.mjs` runs automatically as part of `pnpm build:firefox` to add `browser_specific_settings.gecko` (`id`, `strict_min_version`, and `data_collection_permissions`).
- All translation and text-to-speech requests are initiated directly from the user's browser to the translation/speech provider selected by the user; TransFlow operates with zero intermediary backend servers.
