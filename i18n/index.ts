import { sendToBackground } from '@plasmohq/messaging';
import { Storage } from '@plasmohq/storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { GlobalSettings } from '~lib/constants/types';
import { GLOBAL_SETTINGS_KEY } from '~lib/settings/constants';
import { hasExtensionContextBeenInvalidated } from '~lib/utils/extensionContext';
import en from './locales/en.json';
import {
  DEFAULT_UI_LOCALE,
  detectBrowserUiLocale,
  isRtlLocale,
  resolveUiLocale,
  type UiLocaleCode,
} from './locales';

const storage = new Storage();
const inFlightLocaleLoads = new Map<UiLocaleCode, Promise<boolean>>();
let languageChangeSeq = 0;
let isStorageSyncBound = false;

const isExtensionDocument = () =>
  typeof window !== 'undefined' &&
  (window.location.protocol === 'chrome-extension:' ||
    window.location.protocol === 'moz-extension:');

const applyDocumentLocaleAttributes = (locale: UiLocaleCode) => {
  if (typeof document === 'undefined' || !isExtensionDocument()) {
    return;
  }

  document.documentElement.lang = locale;
  document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
};

async function fetchLocaleBundle(locale: UiLocaleCode): Promise<Record<string, unknown>> {
  if (isExtensionDocument() && typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
    const response = await fetch(chrome.runtime.getURL(`i18n/${locale}.json`));
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading i18n/${locale}.json`);
    }
    return (await response.json()) as Record<string, unknown>;
  }

  const response = (await sendToBackground({
    name: 'handle' as never,
    body: {
      service: 'i18n',
      action: 'getLocale',
      options: { locale },
    },
  })) as { success?: boolean; data?: Record<string, unknown>; error?: string } | undefined;

  if (!response?.success || !response.data) {
    throw new Error(response?.error || `Failed to load locale "${locale}" from background`);
  }

  return response.data;
}

export async function loadLocaleResources(rawLocale?: string): Promise<UiLocaleCode> {
  const locale = resolveUiLocale(rawLocale);
  if (locale === DEFAULT_UI_LOCALE || i18n.hasResourceBundle(locale, 'translation')) {
    return locale;
  }

  let pending = inFlightLocaleLoads.get(locale);
  if (!pending) {
    pending = fetchLocaleBundle(locale)
      .then((bundle) => {
        i18n.addResourceBundle(locale, 'translation', bundle, true, true);
        return true;
      })
      .catch((error) => {
        console.warn(`Failed to load UI locale "${locale}", falling back to "${DEFAULT_UI_LOCALE}":`, error);
        return false;
      })
      .finally(() => {
        inFlightLocaleLoads.delete(locale);
      });

    inFlightLocaleLoads.set(locale, pending);
  }

  const loaded = await pending;
  return loaded ? locale : DEFAULT_UI_LOCALE;
}

export async function changeUiLanguage(rawLocale?: string): Promise<UiLocaleCode> {
  const seq = ++languageChangeSeq;
  const targetLocale = rawLocale ? resolveUiLocale(rawLocale) : detectBrowserUiLocale();
  const loadedLocale = await loadLocaleResources(targetLocale);

  if (seq !== languageChangeSeq) {
    return resolveUiLocale(i18n.language);
  }

  if (i18n.isInitialized && i18n.language !== loadedLocale) {
    await i18n.changeLanguage(loadedLocale);
  }

  applyDocumentLocaleAttributes(loadedLocale);
  return loadedLocale;
}

function bindStorageLanguageSync() {
  if (isStorageSyncBound || hasExtensionContextBeenInvalidated()) {
    return;
  }

  isStorageSyncBound = true;
  try {
    storage.watch({
      [GLOBAL_SETTINGS_KEY]: (change) => {
        if (hasExtensionContextBeenInvalidated()) {
          return;
        }

        const nextSettings =
          change && typeof change === 'object' && 'newValue' in change
            ? (change.newValue as GlobalSettings | undefined)
            : (change as GlobalSettings | undefined);

        void changeUiLanguage(nextSettings?.theme?.uiLanguage);
      },
    });
  } catch (error) {
    isStorageSyncBound = false;
    console.warn('Failed to watch storage for UI language sync:', error);
  }
}

export async function initI18n(): Promise<UiLocaleCode> {
  const globalSettings = await storage.get<GlobalSettings>(GLOBAL_SETTINGS_KEY);
  const configuredLocale = globalSettings?.theme?.uiLanguage;
  const targetLocale = configuredLocale
    ? resolveUiLocale(configuredLocale)
    : detectBrowserUiLocale();

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources: {
        en: { translation: en },
      },
      lng: DEFAULT_UI_LOCALE,
      fallbackLng: DEFAULT_UI_LOCALE,
      keySeparator: '.',
      interpolation: {
        escapeValue: false,
      },
      returnEmptyString: false,
    });
  }

  bindStorageLanguageSync();
  return changeUiLanguage(targetLocale);
}

export default i18n;
