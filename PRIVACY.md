# Privacy Policy for TransFlow

> [English](#privacy-policy-for-transflow) | [简体中文](#隐私政策privacy-policy)

**Last updated: December 2, 2026**

Thank you for using the **TransFlow** browser extension (available for Google Chrome, Microsoft Edge, and Mozilla Firefox). TransFlow is built with a local-first architecture: it operates without any TransFlow-owned backend servers and does not collect, track, or sell your personal data.

---

## 1. Data We Process

1. **Text Sent for Translation or Speech Playback**
   - Only when you explicitly trigger selection translation, full-page translation, input translation, speech playback, or enabled auto-translate rules does TransFlow send the relevant text directly from your browser to **the third-party provider you selected** (such as Google, Bing, DeepL, Yandex, Edge TTS, or your configured LLM / custom API endpoint).
   - TransFlow does not route requests through any developer-hosted proxy server and never logs or retains your translated text.

2. **Local-Only Browser Storage**
   The following data is stored exclusively inside your local browser (`chrome.storage` / `browser.storage` and `IndexedDB`) and is never uploaded to TransFlow servers:
   - Extension preferences (UI language, theme mode, target languages, trigger settings, shortcuts);
   - API keys, endpoint URLs, headers, and prompts you enter for third-party or custom engines;
   - Local translation cache entries, saved favorites, site auto-translate rules, and custom dictionaries.

---

## 2. Permissions Justification

TransFlow requests only the permissions required for its single-purpose web translation functionality:

- **`storage`**: Persists user preferences, favorites, site rules, and local translation caches on your device.
- **`https://*/*` (Host Permissions)**: Required to:
  1. Inject content scripts into HTTPS pages you visit so selection popups, full-page translation, and input field translation can operate;
  2. Allow the background Service Worker to send translation and TTS requests to built-in or user-configured HTTPS provider endpoints.

TransFlow does **not** use remote code execution; all executable scripts are bundled inside the extension package.

---

## 3. Data Sharing & Third-Party Services

- We do **not** sell, rent, or transfer your data to advertisers, analytics vendors, or data brokers.
- When you choose a third-party translation or LLM service, requests sent directly to that endpoint are governed by that provider's own privacy policy. You may also configure a private gateway or local Ollama endpoint for full self-hosted control.

---

## 4. User Control & Data Removal

At any time, you can:
- Clear all cached translations in **Options → Cache**;
- Export or delete saved items in **Options → Favorites**;
- Export backups or reset all stored preferences in **Options → General settings**;
- Uninstall the extension to remove all locally stored extension data from your browser.

---

## 5. Contact

If you have questions about this Privacy Policy, please reach out via GitHub Issues:
- [https://github.com/jabin-hao/TransFlow/issues](https://github.com/jabin-hao/TransFlow/issues)

---

# 隐私政策（Privacy Policy）

**最近更新日期：2026-12-02**

感谢使用 **TransFlow（译流）** 浏览器扩展（支持 Chrome、Microsoft Edge 与 Firefox）。我们高度重视用户隐私，TransFlow 采用纯本地架构运行，不设任何中间后端服务器，也不会收集、追踪或出售你的个人数据。

---

## 一、我们处理哪些数据？

1. **翻译与朗读请求内容**
   - 仅当你主动触发划词翻译、整页翻译、输入框翻译、语音朗读或网站自动翻译时，扩展才会将对应文本发送至**你自己在设置中选定**的翻译或语音服务提供方（例如 Google、Bing、DeepL、Yandex、Edge TTS，或你自行配置的 LLM / 自定义 API 地址）。
   - TransFlow 开发者不运营任何转发服务器，无法查看或留存你的翻译内容。

2. **纯本地存储数据**
   以下数据仅保存在你的浏览器本地存储（`chrome.storage` / `browser.storage` 与 `IndexedDB`）中，不会上传至 TransFlow 服务器：
   - 界面语言、主题外观、目标语言与触发方式偏好；
   - 你主动填写的第三方服务 API Key、自定义模型地址与提示词配置；
   - 翻译结果本地缓存、生词收藏夹、网站自动翻译白名单与自定义词典条目。

---

## 二、权限使用说明

TransFlow 仅申请完成核心翻译功能所需的最小权限：

- **`storage` 权限**：用于在浏览器本地保存你的设置项、收藏夹、站点规则与翻译缓存。
- **`https://*/*` 主机权限**：用于两项核心能力：
  1. 在你访问的 HTTPS 网页中注入内容脚本，提供划词浮层、整页翻译与输入框翻译交互；
  2. 由后台 Service Worker 向你选定的第三方翻译 / TTS 接口或自定义 HTTPS 接口发起网络请求。

TransFlow 不使用任何远程加载或动态执行的代码（Remote Code），所有执行脚本均打包在扩展审核包内。

---

## 三、数据共享与第三方政策

- 我们**不会**向任何广告商、数据分析平台或数据经纪商出售、出租或共享你的任何数据。
- 你向所选翻译引擎或大模型服务商发送的文本，受对应服务商自身的隐私政策约束。如果你对数据合规有较高要求，可通过自定义引擎配置接入自己的私有 API 或本地 Ollama 服务。

---

## 四、数据清理与控制

你可以随时：
- 在扩展 **设置 → 缓存** 中清空全部翻译缓存；
- 在 **设置 → 收藏夹** 中导出或清空收藏记录；
- 在 **设置 → 通用设置** 中导出配置备份或一键 **重置全部设置**；
- 卸载扩展时，浏览器会自动移除其本地存储与缓存数据。

---

## 五、联系我们

如果你对本隐私政策有任何疑问或建议，请通过 GitHub 提交反馈：
- [https://github.com/jabin-hao/TransFlow/issues](https://github.com/jabin-hao/TransFlow/issues)
