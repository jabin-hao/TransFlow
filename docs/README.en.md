<p align="center">
  <img src="../assets/logo.png" alt="TransFlow logo" width="160" />
</p>

# TransFlow

<p align="center">
  <strong>A multi-engine browser translation extension for the modern web</strong><br />
  <a href="./README.zh.md">中文</a> · <a href="https://translator-publish-page.vercel.app/en/">Website</a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn"><img src="https://img.shields.io/badge/Chrome-Web%20Store-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh"><img src="https://img.shields.io/badge/Edge-Add--ons-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Microsoft Edge Add-ons" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/transflow/"><img src="https://img.shields.io/badge/Firefox-Add--ons-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white" alt="Firefox Add-ons" /></a>
  <a href="https://translator-publish-page.vercel.app/en/"><img src="https://img.shields.io/badge/Docs-Website-1D6FE8?style=for-the-badge&logo=vercel&logoColor=white" alt="Official Website" /></a>
</p>

<p align="center">
  <a href="https://translator-publish-page.vercel.app/en/"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-total.json&style=flat-square" alt="Total Users" /></a>
  <a href="https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-chrome.json&style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Users" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-edge.json&style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge Users" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/transflow/"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-firefox.json&style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox Users" /></a>
</p>

## Overview

`TransFlow` is a browser extension built with `Plasmo + React + TypeScript`, focused on practical web translation workflows. It covers selection translation, full-page translation, input translation, speech playback, caching, favorites, shortcuts, and multiple translation engines in a lightweight but extensible architecture.

The project is organized into four main parts:

- `popup`: quick actions for engine and language switching
- `options`: full settings center for language, cache, shortcuts, favorites, and behavior
- `contents`: in-page UI and interaction layer for selection and translation overlays
- `background`: request handling for translation, speech, cache, and messaging

## Highlights

- Multi-engine translation with built-in `Bing`, `Google`, `DeepL`, and `Yandex`
- Multi-scenario support for selection, full page, input fields, and auto-translate
- Speech playback with `Google TTS` and browser-native synthesis
- Local cache for faster repeated requests
- Complete settings for shortcuts, favorites, languages, and module behavior
- Built-in bilingual UI structure with Chinese and English resources

## Preview

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/store/promo-marquee-dark-1400x560.png" />
    <source media="(prefers-color-scheme: light)" srcset="../assets/store/promo-marquee-1400x560.png" />
    <img src="../assets/store/promo-marquee-1400x560.png" alt="TransFlow banner" />
  </picture>
</p>

<table>
  <tr>
    <td colspan="2" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-01-popup.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-01-popup.png" />
        <img src="../assets/store/screenshot-01-popup.png" alt="Quick Settings Popup" />
      </picture><br />
      <strong>Quick Settings Popup</strong><br />Switch engines, target languages, and key features in one place
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-02-engines.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-02-engines.png" />
        <img src="../assets/store/screenshot-02-engines.png" alt="Multi-Engine & Custom LLM Adapters" />
      </picture><br />
      <strong>Multi-Engine &amp; Custom LLM</strong><br />Built-in providers plus quick templates for OpenAI, Claude, Gemini, DeepSeek, and more
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-03-text-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-03-text-translate.png" />
        <img src="../assets/store/screenshot-03-text-translate.png" alt="Selection Translation Settings" />
      </picture><br />
      <strong>Selection Translation</strong><br />Customize floating icon, auto-translate, hotkey, and hover triggers
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-04-page-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-04-page-translate.png" />
        <img src="../assets/store/screenshot-04-page-translate.png" alt="Page Translation Settings" />
      </picture><br />
      <strong>Page Translation &amp; Whitelist</strong><br />Choose Translated-only or Compare-with-original mode and site rules
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-05-input-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-05-input-translate.png" />
        <img src="../assets/store/screenshot-05-input-translate.png" alt="Input Field Translation Settings" />
      </picture><br />
      <strong>Input Field Translation</strong><br />Configure automatic or hotkey triggers and excluded CSS selectors
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-06-speech.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-06-speech.png" />
        <img src="../assets/store/screenshot-06-speech.png" alt="Speech Synthesis Settings" />
      </picture><br />
      <strong>Speech Synthesis (TTS)</strong><br />Adjust speed, pitch, volume, voice, and auto-play playback behavior
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-07-languages.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-07-languages.png" />
        <img src="../assets/store/screenshot-07-languages.png" alt="Target Languages & Rules" />
      </picture><br />
      <strong>Language Preferences</strong><br />Configure separate target languages and always/never translation rules
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-08-general.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-08-general.png" />
        <img src="../assets/store/screenshot-08-general.png" alt="General & Theme Settings" />
      </picture><br />
      <strong>General Settings</strong><br />Manage UI language, light/dark/auto theme, and JSON config backup
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-09-favorites.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-09-favorites.png" />
        <img src="../assets/store/screenshot-09-favorites.png" alt="Favorites Management" />
      </picture><br />
      <strong>Favorites</strong><br />Search, export, import, and organize saved words and phrases
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-10-cache.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-10-cache.png" />
        <img src="../assets/store/screenshot-10-cache.png" alt="Local Translation Cache" />
      </picture><br />
      <strong>Translation Cache</strong><br />Monitor local IndexedDB storage usage, TTL, and entry limits
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-11-shortcuts.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-11-shortcuts.png" />
        <img src="../assets/store/screenshot-11-shortcuts.png" alt="Keyboard Shortcuts" />
      </picture><br />
      <strong>Keyboard Shortcuts</strong><br />Opt in and customize key bindings for quick translation actions
    </td>
  </tr>
</table>

## Features

- Selection translation with an inline result panel
- Full-page translation with restore-to-original support
- Auto-translate rules for specific websites
- Input translation for writing and editing workflows
- Speech playback for translated text
- Local translation cache for repeated requests
- Favorites management for frequently used words and phrases
- Shortcut support for fast translation actions
- Modular settings pages for engines, languages, cache, and behavior

## Tech Stack

- Framework: `Plasmo`
- UI: `React 19` + `Ant Design`
- Language: `TypeScript`
- i18n: `i18next` + `react-i18next`
- Storage: `chrome.storage` + `IndexedDB`

## Project Structure

```text
.
|-- background/   # background handlers, translation engines, speech, cache
|-- contents/     # content scripts, selection UX, translation overlays
|-- options/      # settings pages
|-- popup/        # extension popup
|-- lib/          # shared constants, types, settings, translation core
|-- i18n/         # localization resources
|-- assets/       # icons and screenshots
```

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

or:

```bash
npm install
```

### 2. Start development

```bash
pnpm dev
```

### 3. Load the extension

Load the generated development build in your browser extension manager. For example, Chrome Manifest V3 uses:

```text
build/chrome-mv3-dev
```

## Build and Package

```bash
pnpm build
pnpm package
```

## Usage

1. Select text on any webpage to trigger translation.
2. Use the popup to switch the default engine and target language.
3. Enable auto-translate for your frequent websites.
4. Configure cache, speech, shortcuts, favorites, and translation behavior in the settings page.

## Use Cases

- Reading foreign-language articles, docs, and product pages
- Browsing multilingual communities, forums, and news websites
- Assisting bilingual writing and text input
- Listening to translated content with speech playback

## Roadmap

- Add richer usage demos and animated walkthroughs
- Support more providers and custom engine integrations
- Improve full-page translation stability and performance
- Expand site-level dictionaries and personalized translation settings

## Development

Common commands:

```bash
pnpm dev
pnpm build
pnpm package
```

Recommended entry points for contributors:

- `lib/translate/*` for translation core logic
- `background/messages/*` for request handling
- `options/pages/*` for settings modules
- `contents/*` for in-page interaction logic

## Contributing

Issues and pull requests are welcome, especially for:

- New engine integrations
- UI / UX improvements
- Documentation updates
- Bug fixes
- Localization improvements

## License

This project is licensed under [Apache-2.0](../LICENSE).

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
      <img src="../assets/sponsor/alipay.png" alt="Alipay QR Code" width="180" /><br />
      <strong>Alipay (支付宝)</strong>
    </td>
    <td align="center" width="220">
      <img src="../assets/sponsor/wechat.png" alt="WeChat Pay QR Code" width="180" /><br />
      <strong>WeChat Pay (微信赞赏)</strong>
    </td>
  </tr>
</table>
