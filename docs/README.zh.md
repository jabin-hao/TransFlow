<p align="center">
  <img src="../assets/logo.png" alt="TransFlow logo" width="160" />
</p>

# TransFlow（译流）

<p align="center">
  <strong>一个面向浏览器的多引擎网页翻译扩展</strong><br />
  <a href="./README.en.md">English</a> · <a href="https://translator-publish-page.vercel.app/zh/">官网首页</a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn"><img src="https://img.shields.io/badge/Chrome-Web%20Store-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome 商店" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh"><img src="https://img.shields.io/badge/Edge-Add--ons-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Edge 商店" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/transflow/"><img src="https://img.shields.io/badge/Firefox-Add--ons-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white" alt="Firefox 商店" /></a>
  <a href="https://translator-publish-page.vercel.app/zh/"><img src="https://img.shields.io/badge/%E5%AE%98%E7%BD%91-%E4%BD%BF%E7%94%A8%E6%96%87%E6%A1%A3-1D6FE8?style=for-the-badge&logo=vercel&logoColor=white" alt="官方网站" /></a>
</p>

<p align="center">
  <a href="https://translator-publish-page.vercel.app/zh/"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-total.json&style=flat-square" alt="总用户数" /></a>
  <a href="https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-chrome.json&style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome 用户数" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-edge.json&style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge 用户数" /></a>
  <a href="https://addons.mozilla.org/firefox/addon/transflow/"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjabin-hao%2FTransFlow%2Fmain%2Fstats%2Fbadge-firefox.json&style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox 用户数" /></a>
</p>

## 项目简介

`TransFlow（译流）` 是一个基于 `Plasmo + React + TypeScript` 构建的浏览器扩展，专注网页翻译场景。它覆盖划词翻译、整页翻译、输入框翻译、语音朗读、缓存、收藏、快捷键和多翻译引擎切换，目标是提供一个轻量、直接、可扩展的沉浸式翻译工具。

当前项目主要由四个部分组成：

- `popup`：快捷操作面板，适合快速切换引擎和目标语言
- `options`：完整设置中心，管理语言、缓存、快捷键、收藏等配置
- `contents`：页面内交互层，负责划词、悬浮结果、整页翻译触发
- `background`：后台能力层，处理翻译请求、语音、缓存和消息分发

## 核心亮点

- 多引擎翻译：内置 `Bing`、`Google`、`DeepL`、`Yandex`
- 多场景支持：划词、整页、输入框、站点自动翻译
- 语音朗读：支持 `Google TTS` 和浏览器原生语音合成
- 本地缓存：减少重复请求，提升二次访问速度
- 配置完整：支持快捷键、收藏、语言和模块化设置
- 双语界面：内置中文和英文国际化资源

## 项目预览

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/store/promo-marquee-dark-1400x560.png" />
    <source media="(prefers-color-scheme: light)" srcset="../assets/store/promo-marquee-1400x560.png" />
    <img src="../assets/store/promo-marquee-1400x560.png" alt="TransFlow 宣传横幅" />
  </picture>
</p>

<table>
  <tr>
    <td colspan="2" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-01-popup.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-01-popup.png" />
        <img src="../assets/store/screenshot-01-popup.png" alt="快捷设置弹窗" />
      </picture><br />
      <strong>快捷设置弹窗</strong><br />快速切换翻译引擎、目标语言和常用开关
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-02-engines.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-02-engines.png" />
        <img src="../assets/store/screenshot-02-engines.png" alt="引擎与自定义 LLM 适配器" />
      </picture><br />
      <strong>引擎设置与自定义 LLM</strong><br />内置多翻译引擎与主流大模型快捷模板
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-03-text-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-03-text-translate.png" />
        <img src="../assets/store/screenshot-03-text-translate.png" alt="划词翻译设置" />
      </picture><br />
      <strong>划词翻译设置</strong><br />灵活控制划词、快捷键及悬停触发策略
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-04-page-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-04-page-translate.png" />
        <img src="../assets/store/screenshot-04-page-translate.png" alt="网页翻译与站点白名单" />
      </picture><br />
      <strong>网页翻译与白名单</strong><br />支持仅译文/双语对照模式与域名自动翻译
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-05-input-translate.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-05-input-translate.png" />
        <img src="../assets/store/screenshot-05-input-translate.png" alt="输入框翻译设置" />
      </picture><br />
      <strong>输入框翻译设置</strong><br />支持自动/快捷键触发、直替与 CSS 排除规则
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-06-speech.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-06-speech.png" />
        <img src="../assets/store/screenshot-06-speech.png" alt="语音朗读设置" />
      </picture><br />
      <strong>语音朗读设置</strong><br />精细调节语速、音调、音量与译后自动朗读
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-07-languages.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-07-languages.png" />
        <img src="../assets/store/screenshot-07-languages.png" alt="目标语言与偏好规则" />
      </picture><br />
      <strong>语言设置</strong><br />分别配置网页、划词与输入框翻译目标语言及偏好规则
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-08-general.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-08-general.png" />
        <img src="../assets/store/screenshot-08-general.png" alt="通用与外观设置" />
      </picture><br />
      <strong>通用设置</strong><br />双语界面、浅深色/自适应主题与 JSON 配置迁移
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-09-favorites.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-09-favorites.png" />
        <img src="../assets/store/screenshot-09-favorites.png" alt="收藏夹管理" />
      </picture><br />
      <strong>收藏夹</strong><br />搜索、导入导出并管理常用词汇与译文
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-10-cache.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-10-cache.png" />
        <img src="../assets/store/screenshot-10-cache.png" alt="本地翻译缓存" />
      </picture><br />
      <strong>缓存设置</strong><br />查看本地 IndexedDB 占用、过期时间与条目上限
    </td>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="../assets/store/dark/screenshot-11-shortcuts.png" />
        <source media="(prefers-color-scheme: light)" srcset="../assets/store/screenshot-11-shortcuts.png" />
        <img src="../assets/store/screenshot-11-shortcuts.png" alt="全局快捷键设置" />
      </picture><br />
      <strong>快捷键设置</strong><br />按需启用并自定义各类翻译快捷组合键
    </td>
  </tr>
</table>

## 功能特性

- 划词翻译：选中文本后快速展示结果浮层
- 整页翻译：支持当前页面一键翻译与恢复原文
- 网站自动翻译：可按站点启用自动翻译策略
- 输入框翻译：辅助输入和双语写作
- 语音播放：将翻译结果直接朗读出来
- 翻译缓存：重复文本优先命中本地缓存
- 收藏夹：沉淀高频词句，便于复用
- 快捷键：快速触发划词翻译或整页翻译
- 设置中心：按模块管理引擎、语言、缓存和行为偏好

## 技术栈

- Framework: `Plasmo`
- UI: `React 19` + `Ant Design`
- Language: `TypeScript`
- i18n: `i18next` + `react-i18next`
- Storage: `chrome.storage` + `IndexedDB`

## 项目结构

```text
.
|-- background/   # 后台消息、翻译引擎、语音、缓存
|-- contents/     # 页面注入逻辑、划词交互、翻译浮层
|-- options/      # 设置页
|-- popup/        # 扩展弹窗
|-- lib/          # 公共类型、常量、设置、翻译核心逻辑
|-- i18n/         # 国际化资源
|-- assets/       # 图标与截图等静态资源
```

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

或：

```bash
npm install
```

### 2. 启动开发环境

```bash
pnpm dev
```

### 3. 加载扩展

在浏览器扩展管理页中加载开发产物，例如 Chrome Manifest V3 对应目录：

```text
build/chrome-mv3-dev
```

## 构建与打包

```bash
pnpm build
pnpm package
```

## 使用方式

1. 在网页中选中文本，触发划词翻译。
2. 在扩展弹窗中切换默认引擎和目标语言。
3. 对常用站点开启自动翻译，提高浏览效率。
4. 在设置页中调整缓存、语音、快捷键、收藏和翻译策略。

## 适用场景

- 阅读外文文章、技术文档和产品资料
- 浏览跨语言社区、论坛、新闻和社交内容
- 双语写作、输入辅助和术语确认
- 听读翻译结果，提升阅读效率

## Roadmap

- 增加更完整的使用示例和演示动图
- 支持更多翻译服务或自定义引擎接入
- 持续优化整页翻译稳定性与性能
- 完善站点级词典和个性化翻译配置

## 开发说明

常用命令：

```bash
pnpm dev
pnpm build
pnpm package
```

建议优先阅读这些目录：

- `lib/translate/*`：翻译核心流程
- `background/messages/*`：消息分发与后台处理
- `options/pages/*`：设置页模块
- `contents/*`：页面侧交互逻辑

## 贡献

欢迎通过 `Issue` 或 `Pull Request` 参与改进：

- 新翻译引擎接入
- UI / UX 优化
- 文档补充
- Bug 修复
- 国际化完善

## License

本项目基于 [Apache-2.0](../LICENSE) 开源。

---

## 赞赏支持

如果 **TransFlow（译流）** 对你的日常阅读和工作有所帮助，欢迎点个 Star 或请作者喝杯咖啡：

<p>
  <a href="https://ko-fi.com/emotionalbug" target="_blank" rel="noreferrer">
    <img src="https://img.shields.io/badge/Support%20me%20on-Ko--fi-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Support me on Ko-fi" />
  </a>
</p>

<table>
  <tr>
    <td align="center" width="220">
      <img src="../assets/sponsor/alipay.png" alt="支付宝赞赏码" width="180" /><br />
      <strong>支付宝</strong>
    </td>
    <td align="center" width="220">
      <img src="../assets/sponsor/wechat.png" alt="微信赞赏码" width="180" /><br />
      <strong>微信赞赏</strong>
    </td>
  </tr>
</table>
