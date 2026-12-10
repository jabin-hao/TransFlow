<p align="center">
  <img src="./assets/logo.png" alt="TransFlow logo" width="160" />
</p>

# TransFlow

<p align="center">
  <strong>A modern, multi-engine browser translation extension for seamless web reading and writing</strong>
</p>

<p align="center">
  <a href="https://github.com/jabin-hao/TransFlow/stargazers"><img src="https://img.shields.io/github/stars/jabin-hao/TransFlow?style=flat-square" alt="GitHub stars" /></a>
  <a href="https://github.com/jabin-hao/TransFlow/network/members"><img src="https://img.shields.io/github/forks/jabin-hao/TransFlow?style=flat-square" alt="GitHub forks" /></a>
  <a href="https://github.com/jabin-hao/TransFlow/issues"><img src="https://img.shields.io/github/issues/jabin-hao/TransFlow?style=flat-square" alt="GitHub issues" /></a>
  <a href="https://github.com/jabin-hao/TransFlow/blob/main/LICENSE"><img src="https://img.shields.io/github/license/jabin-hao/TransFlow?style=flat-square" alt="License" /></a>
  <a href="https://github.com/jabin-hao/TransFlow/commits/main"><img src="https://img.shields.io/github/last-commit/jabin-hao/TransFlow?style=flat-square" alt="Last commit" /></a>
  <a href="https://ko-fi.com/emotionalbug"><img src="https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white" alt="Support on Ko-fi" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Plasmo-Extension-blue?style=flat-square" alt="Plasmo" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Ant%20Design-6.x-1677ff?style=flat-square" alt="Ant Design" />
  <img src="https://img.shields.io/badge/i18n-i18next-26a69a?style=flat-square" alt="i18n" />
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn"><img src="https://img.shields.io/badge/Chrome-Web%20Store-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh"><img src="https://img.shields.io/badge/Edge-Add--ons-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Microsoft Edge Add-ons" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/transflow/"><img src="https://img.shields.io/badge/Firefox-Add--ons-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white" alt="Firefox Add-ons" /></a>
  <a href="https://translator-publish-page.vercel.app/"><img src="https://img.shields.io/badge/Docs-Website-1D6FE8?style=for-the-badge&logo=vercel&logoColor=white" alt="Official Website" /></a>
</p>

<p align="center">
  <a href="https://translator-publish-page.vercel.app/"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-total.json&style=flat-square" alt="Total Users" /></a>
  <a href="https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-chrome.json&style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Users" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-edge.json&style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge Users" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/transflow/"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-firefox.json&style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox Users" /></a>
</p>

<p align="center">
  <a href="./docs/README.en.md">English Docs</a> | <a href="./docs/README.zh.md">中文文档</a> | <a href="./PRIVACY.md">Privacy Policy</a>
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#preview">Preview</a> ·
  <a href="#supported-engines">Engines</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#custom-translation-api-protocol">Custom API</a> ·
  <a href="#project-architecture">Architecture</a> ·
  <a href="#automated-store-release">Release Workflow</a>
</p>

---

## Overview

`TransFlow` is an open-source Chrome, Microsoft Edge, and Firefox Manifest V3 browser extension built with **Plasmo + React 19 + TypeScript + Ant Design 6**. Designed for fast, distraction-free web reading and bilingual writing, it brings together built-in machine translation engines, custom LLM adapters, full-page bilingual comparison, input field translation, neural text-to-speech, local caching, and favorites inside an isolated Shadow DOM UI.

### Why TransFlow?

- **All-in-one translation workflow**: Selection popup, full-page translation, input box assistant, and TTS playback without juggling multiple extensions.
- **Bring your own AI or API**: Switch effortlessly between Google, Bing, DeepL, Yandex, 9 ready-to-use LLM provider templates, or your own custom HTTP endpoint.
- **Privacy-first local architecture**: No intermediary TransFlow backend. Settings, caches, favorites, and site dictionaries live locally in `chrome.storage` and `IndexedDB`; text is sent only to the translation provider you select.
- **Clean, isolated UI**: Content scripts mount in a dedicated Shadow DOM container (`translator-csui`) with adaptive Light / Dark / Auto theme detection.

---

## Key Features

### Multi-Scenario Translation
- **Selection Translation**: Select text on any webpage to trigger a floating trigger button, instant translation popup, hover quick-translate, or hotkey translation.
- **Full-Page Translation**: One-click full-page translation with **Translated only** or **Compare with original** modes and instant restore-to-original support.
- **Input Field Translation**: Translate directly inside `<input>`, `<textarea>`, and `contenteditable` fields, either via preview card or automatic replacement.
- **Site Whitelists & Custom Dictionaries**: Automatically translate matched domains and define site-specific glossary overrides for consistent terminology.

### Multi-Engine & Custom LLM Support
- **Built-in Web Engines**: Out-of-the-box support for Google, Bing, DeepL, and Yandex.
- **11 Built-in LLM Templates**: Quick-add presets for OpenAI, Anthropic, Gemini, DeepSeek, Moonshot, Qwen, Mistral, xAI, Ollama, Zhipu GLM, and Volcano Ark (Doubao). Refresh the provider's model list or enter a model ID manually.
- **Custom HTTP API**: Connect any REST translation service or self-hosted gateway with customizable POST JSON headers and live in-form test translation.

### Speech Playback (TTS)
- **Three Speech Backends**: Google TTS, Microsoft Edge TTS (21 neural voices across 9 languages), and native Browser Web Speech API.
- **Playback Controls**: Configurable speed, pitch, volume, preferred voice, and optional auto-play after translation.

### Caching, Favorites & Productivity
- **Local Translation Cache**: IndexedDB-backed caching with configurable TTL, max entry cap, storage size estimation, and hit-rate metrics.
- **Favorites Manager**: Save useful words and phrases from translation results, search history, and export/import as JSON.
- **Opt-in Keyboard Shortcuts**: Customizable global shortcuts for toggling selection translation, translating selected text, translating focused inputs, and translating full pages (disabled by default to avoid unexpected conflicts with browser or site hotkeys).
- **Bilingual UI & Backup**: Full English and Simplified Chinese interface (`_locales` + `i18next`), adaptive themes, and one-click settings export/import/reset.

---

## Preview

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/store/promo-marquee-dark-1400x560.png" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/store/promo-marquee-1400x560.png" />
    <img src="./assets/store/promo-marquee-1400x560.png" alt="TransFlow banner" />
  </picture>
</p>

<table>
  <tr>
    <td colspan="2" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-01-popup.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-01-popup.png" />
        <img src="./assets/store/screenshot-01-popup.png" alt="Quick Settings Popup" />
      </picture><br />
      <strong>Quick Settings Popup</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-02-engines.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-02-engines.png" />
        <img src="./assets/store/screenshot-02-engines.png" alt="Multi-Engine & Custom LLM Adapters" />
      </picture><br />
      <strong>Multi-Engine &amp; Custom LLM Adapters</strong>
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-03-text-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-03-text-translate.png" />
        <img src="./assets/store/screenshot-03-text-translate.png" alt="Selection Translation Settings" />
      </picture><br />
      <strong>Selection Translation Settings</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-04-page-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-04-page-translate.png" />
        <img src="./assets/store/screenshot-04-page-translate.png" alt="Page Translation & Site Whitelist" />
      </picture><br />
      <strong>Page Translation &amp; Whitelist</strong>
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-05-input-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-05-input-translate.png" />
        <img src="./assets/store/screenshot-05-input-translate.png" alt="Input Field Translation Settings" />
      </picture><br />
      <strong>Input Field Translation</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-06-speech.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-06-speech.png" />
        <img src="./assets/store/screenshot-06-speech.png" alt="Speech Synthesis Settings" />
      </picture><br />
      <strong>Speech Synthesis (TTS)</strong>
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-07-languages.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-07-languages.png" />
        <img src="./assets/store/screenshot-07-languages.png" alt="Target Languages & Rules" />
      </picture><br />
      <strong>Target Languages &amp; Rules</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-08-general.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-08-general.png" />
        <img src="./assets/store/screenshot-08-general.png" alt="General & Theme Settings" />
      </picture><br />
      <strong>General &amp; Theme Settings</strong>
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-09-favorites.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-09-favorites.png" />
        <img src="./assets/store/screenshot-09-favorites.png" alt="Favorites Management" />
      </picture><br />
      <strong>Favorites Management</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-10-cache.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-10-cache.png" />
        <img src="./assets/store/screenshot-10-cache.png" alt="Local Translation Cache" />
      </picture><br />
      <strong>Local Translation Cache</strong>
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/store/dark/screenshot-11-shortcuts.png" />
        <source media="(prefers-color-scheme: light)" srcset="./assets/store/screenshot-11-shortcuts.png" />
        <img src="./assets/store/screenshot-11-shortcuts.png" alt="Keyboard Shortcuts" />
      </picture><br />
      <strong>Keyboard Shortcuts</strong>
    </td>
  </tr>
</table>

---

## Supported Engines

| Category | Providers / Adapters | Notes |
| :--- | :--- | :--- |
| **Built-in Engines** | `Google`, `Bing`, `DeepL`, `Yandex` | Ready to use; optional API key support for Bing, DeepL, and Yandex |
| **Built-in LLM Templates** | `OpenAI`, `Anthropic`, `Gemini`, `DeepSeek`, `Moonshot`, `Qwen`, `Mistral`, `xAI`, `Ollama`, `Zhipu GLM`, `Volcano Ark (Doubao)` | Discovers models from provider APIs when available; supports manual model IDs and provider-specific Responses, Chat Completions, Messages, and `generateContent` protocols |
| **Custom HTTP API** | Any `POST` JSON endpoint | Fixed JSON contract with live connection testing in Options |
| **Speech Engines (TTS)** | `Google TTS`, `Edge TTS`, `Browser TTS` | Edge TTS includes 21 neural voices across `zh-CN`, `en`, `ja`, `ko`, `fr`, `de`, `es`, `ru`, `pt` |

---

## Getting Started

### Install from Official Stores

Install TransFlow directly from your browser's official extension store for automatic updates:

- **Chrome Web Store**: [Install for Chrome / Brave / Arc](https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn)
- **Microsoft Edge Add-ons**: [Install for Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh)
- **Firefox Add-ons (AMO)**: [Install for Firefox](https://addons.mozilla.org/firefox/addon/transflow/)
- **Offline Packages**: Download per-browser `.zip` bundles from [GitHub Releases](https://github.com/jabin-hao/TransFlow/releases)

### Prerequisites

- **Node.js** `>= 20` (CI uses Node 22)
- **pnpm** `>= 10` (CI uses pnpm 11)
- A supported browser (Chrome, Edge, Brave, Arc, or Firefox)

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/jabin-hao/TransFlow.git
cd TransFlow

# 2. Install dependencies
pnpm install

# 3. Start Plasmo dev server with hot reload
pnpm dev
```

Load the development build in your browser:
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `build/chrome-mv3-dev`.

### Production Build & Packaging

```bash
# Typecheck
pnpm exec tsc --noEmit

# Build & package Chrome (default), Edge, or Firefox
pnpm build:chrome && pnpm package:chrome
pnpm build:edge && pnpm package:edge
pnpm build:firefox && pnpm package:firefox

# Or build & package all 3 browsers + Firefox AMO source archive at once
pnpm package:all
```

Generated archives in `build/`:
- `build/chrome-mv3-prod.zip` — Chrome Web Store
- `build/edge-mv3-prod.zip` — Microsoft Edge Add-ons
- `build/firefox-mv3-prod.zip` — Firefox Add-ons (AMO, includes `browser_specific_settings.gecko`)
- `build/transflow-source.zip` — Clean source archive for AMO code review (see [SOURCE_BUILD.md](./SOURCE_BUILD.md))

---

## Custom Translation API Protocol

### Prompt Placeholders (LLM Engines)

Custom prompts support three template variables:
- `{text}` — Source text to translate
- `{sourceLang}` — Source language code
- `{targetLang}` — Target language code

### Custom API Contract (`POST` JSON)

When configuring a `Custom API` engine, TransFlow sends a `POST` request with JSON body:

```json
{
  "text": "Hello, world!",
  "sourceLang": "auto",
  "targetLang": "zh-CN",
  "from": "auto",
  "to": "zh-CN"
}
```

Your endpoint should return a JSON object containing either `translation` or `translatedText`:

```json
{
  "translation": "你好，世界！"
}
```

---

## Project Architecture

```text
TransFlow/
├── .github/workflows/   # CI/CD workflows (Chrome Web Store API v2 publish)
├── assets/              # Brand logo, screenshots, and Chrome Web Store assets
├── background/          # MV3 service worker: translate engines, speech, cache, messaging
├── contents/            # Shadow DOM content UI, selection overlay, input translation
├── docs/                # Detailed bilingual documentation (English / 中文)
├── i18n/                # Runtime UI localization resources (en / zh)
├── lib/                 # Shared types, constants, settings hooks, storage, page translation
├── locales/             # Chrome extension manifest _locales (en / zh_CN)
├── options/             # Full settings & management center
├── popup/               # Extension toolbar quick-settings popup
└── package.json         # Plasmo manifest config, dependencies, and scripts
```

### Tech Stack

- **Extension Framework**: [Plasmo](https://www.plasmo.com/) (Manifest V3)
- **UI**: React 19 + Ant Design 6 + Tabler / LobeHub Icons
- **Language**: TypeScript 5
- **i18n**: `i18next` + `react-i18next` + Chrome `_locales`
- **Storage**: `chrome.storage` (`@plasmohq/storage`) + `IndexedDB`

---

## Automated Store Release

This repository includes [submit.yml](./.github/workflows/submit.yml), which typechecks, builds, packages all three browser targets, archives artifacts, and publishes updates to:

- **Chrome Web Store** via Chrome Web Store API v2 (`mnao305/chrome-extension-upload@v7`)
- **Microsoft Edge Add-ons** via Partner Center API v1.1 (`wdzeng/edge-addon@v2`)
- **Firefox Add-ons (AMO)** via AMO API v5 (`web-ext sign` with `build/transflow-source.zip`)

### Triggers
- **Tag push (`v*`)**: Verifies the git tag matches `version` in `package.json` and submits to every store whose secrets are configured.
- **Manual dispatch (`workflow_dispatch`)**: Choose target (`all`, `chrome`, `edge`, or `firefox`) and whether to submit for review immediately or run draft / lint validation.

### Required Repository Secrets

Configure under **Settings → Secrets and variables → Actions**:
- **Chrome Web Store**: `CHROME_EXTENSION_ID`, `CHROME_PUBLISHER_ID`, `CHROME_CLIENT_ID`, `CHROME_CLIENT_SECRET`, `CHROME_REFRESH_TOKEN`
- **Microsoft Edge Add-ons**: `EDGE_PRODUCT_ID`, `EDGE_CLIENT_ID`, `EDGE_API_KEY`
- **Firefox Add-ons (AMO)**: `AMO_JWT_ISSUER`, `AMO_JWT_SECRET`

---

## Contributing

Contributions are welcome via [Issues](https://github.com/jabin-hao/TransFlow/issues) and Pull Requests:

- New translation or speech engine integrations
- Full-page translation parsing and layout improvements
- UI/UX refinements and additional localizations
- Bug reports and documentation updates

## License

This project is licensed under the [Apache-2.0](./LICENSE) license.

---

## Support & Sponsor

If **TransFlow** helps improve your daily reading or writing workflow, consider starring the repository or buying the author a coffee:

<p>
  <a href="https://ko-fi.com/emotionalbug" target="_blank" rel="noreferrer">
    <img src="https://img.shields.io/badge/Support%20me%20on-Ko--fi-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Support me on Ko-fi" />
  </a>
</p>

<table>
  <tr>
    <td align="center" width="220">
      <img src="./assets/sponsor/alipay.png" alt="Alipay QR Code" width="180" /><br />
      <strong>Alipay (支付宝)</strong>
    </td>
    <td align="center" width="220">
      <img src="./assets/sponsor/wechat.png" alt="WeChat Pay QR Code" width="180" /><br />
      <strong>WeChat Pay (微信赞赏)</strong>
    </td>
  </tr>
</table>
