export type UiLocaleCode =
  | 'en'
  | 'zh-CN'
  | 'zh-TW'
  | 'ja'
  | 'ko'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt-BR'
  | 'ru'
  | 'it'
  | 'ar'
  | 'vi'
  | 'th'
  | 'id'
  | 'tr'
  | 'pl'
  | 'nl'
  | 'uk'
  | 'hi';

export interface UiLocaleMeta {
  code: UiLocaleCode;
  chromeLocale: string;
  antdLocale: string;
  websitePath: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const DEFAULT_UI_LOCALE: UiLocaleCode = 'en';

export const UI_LOCALES: readonly UiLocaleMeta[] = [
  { code: 'en', chromeLocale: 'en', antdLocale: 'en_US', websitePath: 'en', nativeLabel: 'English', dir: 'ltr' },
  { code: 'zh-CN', chromeLocale: 'zh_CN', antdLocale: 'zh_CN', websitePath: 'zh', nativeLabel: '简体中文', dir: 'ltr' },
  { code: 'zh-TW', chromeLocale: 'zh_TW', antdLocale: 'zh_TW', websitePath: 'zh-tw', nativeLabel: '繁體中文', dir: 'ltr' },
  { code: 'ja', chromeLocale: 'ja', antdLocale: 'ja_JP', websitePath: 'ja', nativeLabel: '日本語', dir: 'ltr' },
  { code: 'ko', chromeLocale: 'ko', antdLocale: 'ko_KR', websitePath: 'ko', nativeLabel: '한국어', dir: 'ltr' },
  { code: 'fr', chromeLocale: 'fr', antdLocale: 'fr_FR', websitePath: 'fr', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'de', chromeLocale: 'de', antdLocale: 'de_DE', websitePath: 'de', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'es', chromeLocale: 'es', antdLocale: 'es_ES', websitePath: 'es', nativeLabel: 'Español', dir: 'ltr' },
  { code: 'pt-BR', chromeLocale: 'pt_BR', antdLocale: 'pt_BR', websitePath: 'pt-br', nativeLabel: 'Português (Brasil)', dir: 'ltr' },
  { code: 'ru', chromeLocale: 'ru', antdLocale: 'ru_RU', websitePath: 'ru', nativeLabel: 'Русский', dir: 'ltr' },
  { code: 'it', chromeLocale: 'it', antdLocale: 'it_IT', websitePath: 'it', nativeLabel: 'Italiano', dir: 'ltr' },
  { code: 'ar', chromeLocale: 'ar', antdLocale: 'ar_EG', websitePath: 'ar', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'vi', chromeLocale: 'vi', antdLocale: 'vi_VN', websitePath: 'vi', nativeLabel: 'Tiếng Việt', dir: 'ltr' },
  { code: 'th', chromeLocale: 'th', antdLocale: 'th_TH', websitePath: 'th', nativeLabel: 'ไทย', dir: 'ltr' },
  { code: 'id', chromeLocale: 'id', antdLocale: 'id_ID', websitePath: 'id', nativeLabel: 'Bahasa Indonesia', dir: 'ltr' },
  { code: 'tr', chromeLocale: 'tr', antdLocale: 'tr_TR', websitePath: 'tr', nativeLabel: 'Türkçe', dir: 'ltr' },
  { code: 'pl', chromeLocale: 'pl', antdLocale: 'pl_PL', websitePath: 'pl', nativeLabel: 'Polski', dir: 'ltr' },
  { code: 'nl', chromeLocale: 'nl', antdLocale: 'nl_NL', websitePath: 'nl', nativeLabel: 'Nederlands', dir: 'ltr' },
  { code: 'uk', chromeLocale: 'uk', antdLocale: 'uk_UA', websitePath: 'uk', nativeLabel: 'Українська', dir: 'ltr' },
  { code: 'hi', chromeLocale: 'hi', antdLocale: 'hi_IN', websitePath: 'hi', nativeLabel: 'हिन्दी', dir: 'ltr' },
];

const LOCALE_BY_LOWER = new Map<string, UiLocaleMeta>();
for (const meta of UI_LOCALES) {
  LOCALE_BY_LOWER.set(meta.code.toLowerCase(), meta);
}

const UI_LOCALE_ALIASES: Record<string, UiLocaleCode> = {
  zh: 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-sg': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hans-cn': 'zh-CN',
  'zh-hans-sg': 'zh-CN',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  'zh-hant': 'zh-TW',
  'zh-hant-tw': 'zh-TW',
  'zh-hant-hk': 'zh-TW',
  'zh-hant-mo': 'zh-TW',
  pt: 'pt-BR',
  'pt-pt': 'pt-BR',
  'pt-br': 'pt-BR',
  in: 'id',
};

export function resolveUiLocale(raw?: string): UiLocaleCode {
  if (!raw) {
    return DEFAULT_UI_LOCALE;
  }

  const normalized = raw.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) {
    return DEFAULT_UI_LOCALE;
  }

  const exact = LOCALE_BY_LOWER.get(normalized);
  if (exact) {
    return exact.code;
  }

  const alias = UI_LOCALE_ALIASES[normalized];
  if (alias) {
    return alias;
  }

  const base = normalized.split('-')[0];
  const baseAlias = UI_LOCALE_ALIASES[base];
  if (baseAlias) {
    return baseAlias;
  }

  return LOCALE_BY_LOWER.get(base)?.code ?? DEFAULT_UI_LOCALE;
}

export function detectBrowserUiLocale(): UiLocaleCode {
  if (typeof navigator === 'undefined') {
    return DEFAULT_UI_LOCALE;
  }

  const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    const normalized = candidate.trim().replace(/_/g, '-').toLowerCase();
    const base = normalized.split('-')[0];
    if (
      LOCALE_BY_LOWER.has(normalized) ||
      UI_LOCALE_ALIASES[normalized] ||
      LOCALE_BY_LOWER.has(base) ||
      UI_LOCALE_ALIASES[base]
    ) {
      return resolveUiLocale(candidate);
    }
  }

  return DEFAULT_UI_LOCALE;
}

export function getUiLocaleMeta(locale?: string): UiLocaleMeta {
  const code = resolveUiLocale(locale);
  return LOCALE_BY_LOWER.get(code.toLowerCase())!;
}

export function isRtlLocale(locale?: string): boolean {
  return getUiLocaleMeta(locale).dir === 'rtl';
}

export function getWebsiteLocalePath(locale?: string): string {
  return getUiLocaleMeta(locale).websitePath;
}
