import type { Locale } from 'antd/es/locale';
import enUS from 'antd/locale/en_US';

import { resolveUiLocale, type UiLocaleCode } from '~i18n/locales';

const antdLocaleCache = new Map<UiLocaleCode, Locale>([['en', enUS]]);

async function importAntdLocale(locale: UiLocaleCode): Promise<Locale> {
  switch (locale) {
    case 'zh-CN':
      return (await import('antd/locale/zh_CN')).default;
    case 'zh-TW':
      return (await import('antd/locale/zh_TW')).default;
    case 'ja':
      return (await import('antd/locale/ja_JP')).default;
    case 'ko':
      return (await import('antd/locale/ko_KR')).default;
    case 'fr':
      return (await import('antd/locale/fr_FR')).default;
    case 'de':
      return (await import('antd/locale/de_DE')).default;
    case 'es':
      return (await import('antd/locale/es_ES')).default;
    case 'pt-BR':
      return (await import('antd/locale/pt_BR')).default;
    case 'ru':
      return (await import('antd/locale/ru_RU')).default;
    case 'it':
      return (await import('antd/locale/it_IT')).default;
    case 'ar':
      return (await import('antd/locale/ar_EG')).default;
    case 'vi':
      return (await import('antd/locale/vi_VN')).default;
    case 'th':
      return (await import('antd/locale/th_TH')).default;
    case 'id':
      return (await import('antd/locale/id_ID')).default;
    case 'tr':
      return (await import('antd/locale/tr_TR')).default;
    case 'pl':
      return (await import('antd/locale/pl_PL')).default;
    case 'nl':
      return (await import('antd/locale/nl_NL')).default;
    case 'uk':
      return (await import('antd/locale/uk_UA')).default;
    case 'hi':
      return (await import('antd/locale/hi_IN')).default;
    case 'en':
    default:
      return enUS;
  }
}

export async function loadAntdLocale(rawLocale?: string): Promise<Locale> {
  const locale = resolveUiLocale(rawLocale);
  const cached = antdLocaleCache.get(locale);
  if (cached) {
    return cached;
  }

  try {
    const resolved = await importAntdLocale(locale);
    antdLocaleCache.set(locale, resolved);
    return resolved;
  } catch (error) {
    console.warn(`Failed to load Ant Design locale for "${locale}", falling back to en_US:`, error);
    return enUS;
  }
}
