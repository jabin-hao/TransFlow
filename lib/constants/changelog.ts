export interface ChangelogLocaleContent {
  title: string;
  features: string[];
  improvements: string[];
  fixes: string[];
}

export interface ChangelogRelease {
  version: string;
  date: string;
  latest?: boolean;
  releaseUrl: string;
  zh: ChangelogLocaleContent;
  en: ChangelogLocaleContent;
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: 'v1.0.4',
    date: '2026-12-13',
    latest: true,
    releaseUrl: 'https://github.com/jabin-hao/TransFlow/releases/tag/v1.0.4',
    zh: {
      title: '划词弹窗自由拖拽缩放 · 商店用户统计 · 宿主主题隔离',
      features: [
        '划词翻译弹出框新增顶部拖拽把手与八方向边框/角落手动调整尺寸，支持长译文内部独立滚动及视口边界防溢出限制。',
        '新增 Chrome / Edge / Firefox 三端扩展商店用户数自动同步工作流，在仓库与官网展示实时累计安装量。',
      ],
      improvements: [
        '官网域名全面升级为 transflow-app.vercel.app，并将软件许可证标识统一更正为 MPL-2.0。',
        '优化划词翻译引擎回退与 DeepL 翻译稳定性。',
      ],
      fixes: [
        '修复内容脚本样式泄漏到宿主网页导致深色主题被破坏的问题，并在构建脚本 sanitize-manifest.mjs 中加入自动化防泄漏检查。',
      ],
    },
    en: {
      title: 'Draggable & Resizable Popup · Store Stats · Host Theme Isolation',
      features: [
        'Added a top drag handle and 8-direction edge/corner manual resizing to the floating selection translation popup, with viewport boundary clamping and internal scrollable text.',
        'Added automated user count synchronization across Chrome Web Store, Microsoft Edge Add-ons, and Firefox Add-ons for repository and website badges.',
      ],
      improvements: [
        'Updated official website links to transflow-app.vercel.app and aligned MPL-2.0 license metadata across About, package.json, and release workflows.',
        'Improved selection translation routing and DeepL translation reliability.',
      ],
      fixes: [
        'Fixed content-script styles leaking into host webpages and breaking dark themes, guarded by an automated manifest CSS check in sanitize-manifest.mjs.',
      ],
    },
  },
  {
    version: 'v1.0.3',
    date: '2026-12-09',
    releaseUrl: 'https://github.com/jabin-hao/TransFlow/releases/tag/v1.0.3',
    zh: {
      title: '20 国语言全栈国际化 · 滚动跟随 · 主题滚动条',
      features: [
        '将扩展界面与浏览器商店多语言（_locales）全面升级至 20 种全球常用语言，支持阿拉伯语 RTL 布局、按需懒加载与 Ant Design 语言包实时同步，并新增 i18n:check 自动化校验脚本。',
        '重构设置页与快捷弹窗右上角界面语言切换菜单，列出全部 20 种语言并在母语名称旁附带当前界面语言的本地化说明，同时同步扩展官网为 20 国多语言文档站点。',
      ],
      improvements: [
        '为扩展页面同步 data-theme 与原生 color-scheme，新增浅色/深色自适应细圆角滚动条并优化语言下拉菜单宽度与间距。',
        '将输入框翻译默认调整为关闭，减少网页编辑器与表单输入时的干扰；关于页更新日志精简为仅展示最近两个版本。',
      ],
      fixes: [
        '修复划词翻译结果弹出框与悬浮图标在滚轮滚动（含主页面与独立滚动容器）时不跟随移动的问题，通过选区 Range 锚点与 requestAnimationFrame 帧同步平滑更新坐标。',
        '修复在快捷弹窗切换界面语言后打开或切回设置页被重置为默认语言的问题，通过跨页面存储监听同步与读取最新存储状态再合并写入消除首帧竞态覆盖。',
        '补齐 Chrome 应用商店、Microsoft Edge 加载项与 Firefox 附加组件在全部 20 种语言下的官方商店按钮文案。',
      ],
    },
    en: {
      title: '20-Locale Full-Stack i18n · Scroll Follow · Theme Scrollbars',
      features: [
        'Expanded the extension UI and browser store _locales to 20 major global languages with Arabic RTL support, on-demand locale lazy loading, Ant Design locale sync, and automated i18n:check validation.',
        'Upgraded the header interface language dropdown in Options and Popup to list all 20 languages with localized explanations, alongside a matching 20-locale documentation website.',
      ],
      improvements: [
        'Synced data-theme and native color-scheme on extension pages, added sleek theme-aware thin scrollbars for light/dark modes, and refined language dropdown spacing.',
        'Disabled input translation by default for a cleaner out-of-the-box typing experience, and scoped the About page changelog to display the 2 most recent releases.',
      ],
      fixes: [
        'Fixed selection translation popups and floating trigger icons not following mouse-wheel scrolling across both main pages and nested scrollable containers using live Range anchoring and requestAnimationFrame updates.',
        'Fixed UI language changes made in Popup reverting to the browser default when opening or switching to Options by removing a mount-time overwrite and adding cross-context storage sync with latest-state settings merges.',
        'Added missing translations for the Chrome Web Store, Microsoft Edge Add-ons, and Firefox Add-ons buttons across all 20 UI locales.',
      ],
    },
  },
  {
    version: 'v1.0.2',
    date: '2026-12-08',
    releaseUrl: 'https://github.com/jabin-hao/TransFlow/releases/tag/v1.0.2',
    zh: {
      title: '139 种全球语言 · 输入框开关 · 编辑器光标修复',
      features: [
        '将翻译支持语种由 10 种扩展至 139 种全球语言（对齐 Google / Bing），完善多引擎代码映射与 Intl.DisplayNames 中英双语名称，并为常见新增语种补充 Edge Neural 语音音色。',
        '在快捷弹窗（Popup）「功能开关」中新增「启用输入框翻译」快捷开关，随时一键启停。',
      ],
      improvements: [
        '设置页与快捷弹窗的所有目标/偏好语言下拉框升级为可搜索选择框（支持按中文名、英文名、原生语种名与语言代码搜索），并将「常用语言」分组置顶。',
        '为单条与批量翻译增加引擎能力感知自动回退（不支持语种自动切换至兼容内置引擎），并在自定义大模型提示词中附带可读英文语言名称。',
        '升级网页语言检测（normalizePageLanguage），全面支持 139 种语言及区域/历史 BCP-47 别名且避免短前缀误匹配，同时为 Popup 启用纵向滚动以防展开站点规则时裁切按钮。',
      ],
      fixes: [
        '修复在 Apifox、Monaco、CodeMirror、Ace、ProseMirror 及 contenteditable="plaintext-only" 等编辑器或点选编辑框中点击时，光标被重置回开头的问题（移除对宿主页面选区的 removeAllRanges() 调用并完善可编辑区域识别）。',
        '保留规范语言代码透传至后台服务，确保划词与输入框翻译在默认引擎不支持小语种时能够正常回退生效。',
      ],
    },
    en: {
      title: '139 Global Languages · Input Translate Toggle · Web Editor Caret Fix',
      features: [
        'Expanded translation language support from 10 to 139 global languages (aligned with Google / Bing), with per-engine code mapping, Intl.DisplayNames bilingual labels, and expanded Edge Neural TTS voices.',
        'Added a quick Enable input translation toggle switch inside the Popup Quick Settings panel.',
      ],
      improvements: [
        'Upgraded all Options and Popup language dropdowns to searchable selects (by Chinese, English, native name, or language code) with favorite languages pinned at the top.',
        'Added engine-capability-aware fallback for single and batch translations (automatically routing unsupported language pairs to compatible built-in engines) and included readable English language names in custom LLM prompts.',
        'Upgraded webpage language detection (normalizePageLanguage) for all 139 languages and regional/legacy BCP-47 aliases without false prefix matches, and enabled vertical scrolling inside Popup.',
      ],
      fixes: [
        'Fixed a bug where clicking inside web editors or click-to-edit inputs (such as Apifox, Monaco, CodeMirror, Ace, ProseMirror, and contenteditable="plaintext-only" fields) forced the cursor back to offset 0 by removing host window.getSelection().removeAllRanges() calls and expanding editable-context detection.',
        'Preserved canonical language codes through content-script translation requests so engine fallback handles unsupported target languages reliably.',
      ],
    },
  },
  {
    version: 'v1.0.1',
    date: '2026-12-06',
    releaseUrl: 'https://github.com/jabin-hao/TransFlow/releases/tag/v1.0.1',
    zh: {
      title: '设计系统统一 · 界面与主题体验打磨 · 大模型与收藏夹增强',
      features: [
        '新增 OpenAI Responses API 适配器、智谱 GLM 与火山方舟（豆包）内置 LLM 预设，并支持一键拉取可用模型列表。',
        '收藏夹支持 CSV 导入/导出与关键词搜索，方便跨设备整理与迁移生词本。',
        '设置页与快捷弹窗右上角新增语言快速切换按钮，一键切换简体中文 / English 界面语言。',
        '重制设置页「关于」界面，内嵌中英双语更新日志与 Chrome / Edge / Firefox 三端商店直达入口。',
      ],
      improvements: [
        '依据 DESIGN.md 全面统一设置页与弹窗的排版层级、色彩令牌、间距、Tag 尺寸与 Segmented / Select 控件样式。',
        '将跟随系统主题图标替换为桌面显示器图标（避免与设置齿轮混淆），并为浏览器原生朗读（Browser TTS）补充专属图标。',
        '缓存最大时长与最大条目数改为编辑/失焦后自动保存，移除多余的手动「保存」按钮。',
      ],
      fixes: [
        '将静态 message 提示与 Modal.confirm 弹窗统一迁移至 App.useApp()，修复深色/浅色主题未正确应用的问题。',
        '补全全部缺失的英文与简体中文国际化文案（包含弹窗「打开设置页面」提示）。',
        '在 Firefox AMO 源码归档脚本（transflow-source.zip）中补充 assets/brands 图标资源，确保源码复现构建顺利通过。',
      ],
    },
    en: {
      title: 'Unified DESIGN.md System · Theme & UI Polish · LLM & Favorites Enhancements',
      features: [
        'Added OpenAI Responses API adapter, Zhipu GLM and Volcano Ark (Doubao) LLM presets, plus one-click live model list discovery.',
        'Added CSV import/export alongside search and management in Favorites.',
        'Added quick UI language toggle buttons in both Options and Popup headers to switch between Simplified Chinese and English.',
        'Redesigned the About page with an embedded bilingual release changelog and direct Chrome / Edge / Firefox store links.',
      ],
      improvements: [
        'Unified Settings and Popup typography, color tokens, spacing, Tag sizing, and global Segmented / Select styles under DESIGN.md.',
        'Replaced the Auto/System theme icon with a desktop monitor icon to avoid confusion with the Settings gear, and added a dedicated Browser TTS icon.',
        'Enabled auto-save on edit/blur for cache max age and max entries, removing the redundant manual Save button.',
      ],
      fixes: [
        'Migrated static message toasts and Modal.confirm dialogs to App.useApp() so light/dark themes apply consistently.',
        'Completed all missing English and Simplified Chinese i18n keys (including the Popup "Open settings page" tooltip).',
        'Included assets/brands in the Firefox AMO source archive (transflow-source.zip) for reproducible source builds.',
      ],
    },
  },
  {
    version: 'v1.0.0',
    date: '2026-11-29',
    releaseUrl: 'https://github.com/jabin-hao/TransFlow/releases/tag/v1.0.0',
    zh: {
      title: '品牌焕新 · 三端商店上架 · 多引擎与神经语音全面升级',
      features: [
        '正式更名为「译流 TransFlow」，统一扩展主图标、设置页导航标识与网页划词悬浮图标，并上线 Chrome、Microsoft Edge 与 Firefox 三端官方商店版本。',
        '内置 Google、Bing、DeepL、Yandex 四大经典引擎，新增 OpenAI、Claude、Gemini、DeepSeek、Moonshot、通义千问、Mistral、xAI Grok 与 Ollama 等 LLM 预设与自定义 POST JSON API。',
        '集成 Google TTS、Microsoft Edge TTS（覆盖 9 种语言的 21 种神经网络音色）与浏览器原生 Web Speech API。',
        '完善英文与简体中文双语界面（_locales 与 i18next）与快捷键配置。',
      ],
      improvements: [
        '全局快捷键默认改为关闭，需在快捷键设置与对应功能开关同时启用后生效，避免与网页及浏览器热键冲突。',
        '设置页「关于」版本号改为动态读取 manifest.json 运行时版本。',
      ],
      fixes: [
        '清理构建产物 manifest.json 中冗余的 web_accessible_resources 占位声明，确保各商店扩展审核稳定通过。',
        '修复功能级快捷键未启用时 Alt+S 与 Ctrl+T 仍可能触发 preventDefault() 拦截的问题。',
      ],
    },
    en: {
      title: 'TransFlow Rebrand · Three-Store Launch · Multi-Engine & Neural TTS',
      features: [
        'Rebranded to TransFlow with unified app/overlay icons and published official Manifest V3 builds on Chrome Web Store, Microsoft Edge Add-ons, and Firefox Add-ons (AMO).',
        'Integrated Google, Bing, DeepL, and Yandex alongside built-in LLM presets (OpenAI, Anthropic Claude, Google Gemini, DeepSeek, Moonshot, Qwen, Mistral, xAI Grok, Ollama) and custom POST JSON APIs.',
        'Added Google TTS, Microsoft Edge TTS (21 neural voices across 9 languages), and Browser Web Speech API playback.',
        'Completed bilingual English & Simplified Chinese UI localization and configurable keyboard shortcuts.',
      ],
      improvements: [
        'Kept global shortcuts opt-in by default to avoid hijacking webpage or browser hotkeys, with clear status hints.',
        'Updated the About page to display the runtime manifest version dynamically.',
      ],
      fixes: [
        'Stripped phantom inline entries from manifest.json -> web_accessible_resources during production builds.',
        'Prevented inactive shortcut listeners from calling preventDefault() on Alt+S or Ctrl+T.',
      ],
    },
  },
  {
    version: 'v0.0.1',
    date: '2026-04-08',
    releaseUrl: 'https://github.com/jabin-hao/TransFlow/releases/tag/v0.0.1',
    zh: {
      title: '首个公开可用版本',
      features: [
        '基于 Plasmo + React + TypeScript 构建首批核心架构，支持划词翻译、整页仅译文/双语对照翻译与输入框辅助翻译。',
        '支持 IndexedDB 本地翻译缓存、生词收藏夹、站点自动翻译白名单与自定义术语词典，以及配置 JSON 导入导出。',
      ],
      improvements: [
        '采用 Shadow DOM 隔离网页注入浮层与样式，避免与宿主网页样式冲突。',
      ],
      fixes: [
        '修复双语对照模式重复回写、输入框焦点丢失与多标签页配置实时同步问题。',
      ],
    },
    en: {
      title: 'Initial Public Release',
      features: [
        'Built initial Plasmo + React + TypeScript architecture with selection popups, full-page compare mode, and input field translation.',
        'Added local IndexedDB translation caching, favorites storage, per-site auto-translate rules, custom glossaries, and settings backup/restore.',
      ],
      improvements: [
        'Isolated injected page UI inside a dedicated Shadow DOM container to avoid CSS conflicts with host websites.',
      ],
      fixes: [
        'Fixed bilingual DOM re-translation loops, input focus preservation, and cross-tab settings synchronization.',
      ],
    },
  },
];
