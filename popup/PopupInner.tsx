import React, { useEffect, useMemo, useState } from 'react';
import { App, Button, Divider, Dropdown, Select, Space, Switch, Tooltip, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { changeUiLanguage } from '~i18n';
import { getUiLocaleMeta, resolveUiLocale, UI_LOCALES } from '~i18n/locales';
import EngineOptionLabel from '~lib/components/EngineOptionLabel';
import Icon from '~lib/components/Icon';
import ProviderBrandIcon from '~lib/components/ProviderBrandIcon';
import { getProviderOption } from '~lib/constants/customEngines';
import { TRANSLATE_ENGINES } from '~lib/constants/engines';
import {
  buildLanguageSelectOptions,
  filterLanguageSelectOption,
  getLocalizedLangLabel,
} from '~lib/constants/languages';
import type { DomainSetting, TranslateEngineType } from '~lib/constants/types';
import { buildPdfViewerUrl, isPdfTabUrl } from '~lib/pdf/url';
import {
  useCacheSettings,
  useDomainSettingsData,
  useEngineSettings,
  useInputTranslateSettings,
  useLanguageSettings,
  usePageTranslateSettings,
  usePdfTranslateSettings,
  useSpeechSettings,
  useTextTranslateSettings,
  useThemeSettings
} from '~lib/settings/settings';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from '~options/styles/design';

const { Text, Title } = Typography;

const themeIconMap = {
  auto: <Icon name="brightness-auto" size={16} />,
  light: <Icon name="sun" size={16} />,
  dark: <Icon name="moon" size={16} />
};

const themeOrder = ['auto', 'light', 'dark'] as const;

const getActiveTab = () =>
  new Promise<chrome.tabs.Tab | undefined>((resolve) => {
    if (!chrome.tabs) {
      resolve(undefined);
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs[0]);
    });
  });

const withActiveTab = async (
  callback: (tabId: number) => void | Promise<void>
) => {
  const tab = await getActiveTab();
  if (!tab?.id) {
    return;
  }

  await callback(tab.id);
};

const sendMessageToActiveTab = async (messageBody: Record<string, unknown>) => {
  const tab = await getActiveTab();
  if (!tab?.id) {
    return undefined;
  }

  return new Promise<unknown>((resolve) => {
    chrome.tabs.sendMessage(tab.id!, messageBody, (response) => {
      resolve(response);
    });
  });
};

const matchesDomainPattern = (pattern: string, domain: string) => {
  if (pattern === domain) {
    return true;
  }

  if (pattern.includes('*')) {
    return new RegExp(`^${pattern.replace(/\*/g, '.*')}$`).test(domain);
  }

  return domain.startsWith(pattern);
};

const isAlwaysTranslatedSite = (domainSettings: DomainSetting[], siteKey: string) =>
  !!siteKey &&
  domainSettings.some(
    (setting) => setting.enabled && matchesDomainPattern(setting.domain, siteKey)
  );

const PopupInner: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { themeSettings, setUiLanguage } = useThemeSettings();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const colors = settingsColors(isDark);
  const currentUiLang = themeSettings.uiLanguage
    ? resolveUiLocale(themeSettings.uiLanguage)
    : resolveUiLocale(i18n.language);
  const currentLocaleMeta = getUiLocaleMeta(currentUiLang);
  const themeTextMap = {
    auto: t('common.auto'),
    light: t('common.light'),
    dark: t('common.dark')
  };
  const { engineSettings, setDefaultEngine } = useEngineSettings();
  const { languageSettings, updateLanguages } = useLanguageSettings();
  const { cacheSettings, updateCache } = useCacheSettings();
  const { pageTranslateSettings, updatePageTranslateSettings } = usePageTranslateSettings();
  const { domainSettings, setDomainSetting, deleteDomainSetting } = useDomainSettingsData();
  const { textTranslateSettings, toggleEnabled: toggleTextTranslate } = useTextTranslateSettings();
  const { inputTranslateSettings, updateInputTranslate } = useInputTranslateSettings();
  const { speechSettings, toggleEnabled: toggleSpeech } = useSpeechSettings();
  const { pdfTranslateSettings } = usePdfTranslateSettings();

  const [isPageTranslated, setIsPageTranslated] = useState(false);
  const [isPageTranslating, setIsPageTranslating] = useState(false);
  const [siteKey, setSiteKey] = useState('');
  const [activeTabUrl, setActiveTabUrl] = useState('');
  const [activeTabTitle, setActiveTabTitle] = useState('');
  const [fileAccessAllowed, setFileAccessAllowed] = useState(false);

  const engine = engineSettings.default;
  const cacheEnabled = cacheSettings.enabled;
  const pageTargetLang = languageSettings.pageTarget;
  const textTargetLang = languageSettings.textTarget;
  const inputTargetLang = languageSettings.inputTarget;

  const isDirectPdfTab = isPdfTabUrl(activeTabUrl);
  const isLocalPdfByTitle = !activeTabUrl && /\.pdf$/i.test(activeTabTitle.trim());
  const canDirectLoadLocalFile = !activeTabUrl.startsWith('file://') || fileAccessAllowed;
  const showOpenPdfReaderButton =
    pdfTranslateSettings.enabled && (isDirectPdfTab || isLocalPdfByTitle);

  const alwaysTranslateCurrentSite = useMemo(
    () => isAlwaysTranslatedSite(domainSettings, siteKey),
    [domainSettings, siteKey]
  );
  const translateEngineOptions = useMemo(
    () => [
      ...TRANSLATE_ENGINES,
      ...engineSettings.customEngines
        .filter((customEngine) => customEngine.enabled)
        .map((customEngine) => ({
          value: customEngine.id,
          label: customEngine.name,
          provider:
            customEngine.provider ||
            (customEngine.type === 'llm' ? 'openai' : 'custom-api')
        }))
    ],
    [engineSettings.customEngines]
  );

  useEffect(() => {
    getActiveTab().then((tab) => {
      setActiveTabTitle(tab?.title || '');
      const url = tab?.url;
      if (!url) {
        return;
      }

      setActiveTabUrl(url);
      try {
        setSiteKey(new URL(url).hostname);
      } catch (error) {
        console.error('[Popup] URL parse failed:', error);
      }
    });

    chrome.extension?.isAllowedFileSchemeAccess?.((allowed) => {
      setFileAccessAllowed(Boolean(allowed));
    });
  }, []);

  useEffect(() => {
    const checkPageTranslationStatus = async () => {
      await withActiveTab((tabId) => {
        chrome.tabs.sendMessage(tabId, { type: 'CHECK_PAGE_TRANSLATED' }, (response) => {
          setIsPageTranslated(response?.translated === true);
        });
      });
    };

    // Poll instead of deriving from popup-local state so reopening the popup
    // reflects translation state that may have changed while the popup was closed.
    void checkPageTranslationStatus();
    const interval = setInterval(() => {
      void checkPageTranslationStatus();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!chrome?.runtime?.onMessage) {
      return;
    }

    const handler = (msg: { type?: string }) => {
      if (msg.type === 'FULL_PAGE_TRANSLATE_DONE') {
        setIsPageTranslating(false);
        setIsPageTranslated(true);
      }

      if (msg.type === 'RESTORE_ORIGINAL_PAGE_DONE') {
        setIsPageTranslating(false);
        setIsPageTranslated(false);
      }
    };

    chrome.runtime.onMessage.addListener(handler);
    return () => chrome.runtime.onMessage.removeListener(handler);
  }, []);

  const handleEngineChange = async (value: string) => {
    await setDefaultEngine(value as TranslateEngineType);
    message.success(t('popup.engineSaved'));
  };

  const handleSpeechToggle = async (checked: boolean) => {
    await toggleSpeech();
    message.success(checked ? t('popup.speechEnabled') : t('popup.speechDisabled'));
  };

  const handleTextTranslateToggle = async (checked: boolean) => {
    await toggleTextTranslate();
    message.success(checked ? t('popup.textTranslationEnabled') : t('popup.textTranslationDisabled'));
  };

  const handleInputTranslateToggle = async (checked: boolean) => {
    await updateInputTranslate({ enabled: checked });
    message.success(checked ? t('popup.inputTranslationEnabled') : t('popup.inputTranslationDisabled'));
  };

  const handleCacheToggle = async (checked: boolean) => {
    await updateCache({ enabled: checked });
    message.success(checked ? t('popup.cacheEnabled') : t('popup.cacheDisabled'));
  };

  const handlePageLangChange = async (value: string) => {
    await updateLanguages({ pageTarget: value });
    message.success(t('popup.pageTargetSaved'));
  };

  const handleTextLangChange = async (value: string) => {
    await updateLanguages({ textTarget: value });
    message.success(t('popup.textTargetSaved'));
  };

  const handleInputLangChange = async (value: string) => {
    await updateLanguages({ inputTarget: value });
    message.success(t('popup.inputTargetSaved'));
  };

  const handleThemeSwitch = () => {
    const idx = themeOrder.indexOf(themeMode);
    const next = themeOrder[(idx + 1) % themeOrder.length];
    setThemeMode(next);
  };

  const handleLanguageSelect = async (nextUiLang: string) => {
    const resolved = await changeUiLanguage(nextUiLang);
    await setUiLanguage(resolved);
    message.success(i18n.t('nav.interfaceLanguageSaved'));
  };

  const languageMenuItems = useMemo(
    () =>
      UI_LOCALES.map((locale) => {
        const localized = getLocalizedLangLabel(locale.code, i18n.language);
        return {
          key: locale.code,
          label:
            localized && localized !== locale.nativeLabel ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                <span>{locale.nativeLabel}</span>
                <span style={{ color: colors.secondary, fontSize: 12 }}>· {localized}</span>
              </span>
            ) : (
              locale.nativeLabel
            ),
        };
      }),
    [colors.secondary, i18n.language]
  );

  const handleSiteAutoTranslateChange = async (checked: boolean) => {
    await updatePageTranslateSettings({ autoTranslate: checked });
    message.success(checked ? t('popup.siteAutoTranslateEnabled') : t('popup.siteAutoTranslateDisabled'));
  };

  const handleAlways = async () => {
    if (!siteKey) {
      return;
    }

    try {
      if (alwaysTranslateCurrentSite) {
        await deleteDomainSetting(siteKey);
        message.success(t('popup.removedAlwaysSite'));
        return;
      }

      await setDomainSetting({
        domain: siteKey,
        enabled: true,
        type: 'whitelist'
      });
      message.success(t('popup.addedAlwaysSite'));
    } catch (error) {
      console.error('[Popup] whitelist update failed:', error);
      message.error(
        alwaysTranslateCurrentSite
          ? t('popup.failedRemoveSite')
          : t('popup.failedAddSite')
      );
    }
  };

  const handleFullPageTranslate = async () => {
    setIsPageTranslating(true);
    const response = (await sendMessageToActiveTab({
      type: 'FULL_PAGE_TRANSLATE',
      lang: pageTargetLang,
      engine
    })) as { success?: boolean; error?: string } | undefined;

    if (response?.success === false) {
      setIsPageTranslating(false);
      message.warning(
        response.error === 'Page language is excluded from translation'
          ? t('popup.pageLangExcluded')
          : response.error === 'Page is already in the target language'
            ? t('popup.pageAlreadyTarget')
          : response.error || t('popup.failedTranslatePage')
      );
    }
  };

  const handleRestorePage = () => {
    void sendMessageToActiveTab({ type: 'RESTORE_ORIGINAL_PAGE' });
  };

  const langOptions = useMemo(
    () =>
      buildLanguageSelectOptions(i18n.language, {
        favorites: languageSettings.favorites,
        favoritesGroupLabel: t('common.favoriteLanguages'),
        otherGroupLabel: t('common.otherLanguages')
      }),
    [i18n.language, languageSettings.favorites, t]
  );

  return (
    <div
      style={{
        width: '100%',
        height: 'auto',
        maxHeight: '600px',
        maxWidth: '400px',
        minWidth: 380,
        minHeight: 'auto',
        boxSizing: 'border-box',
        background: colors.surface,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <div
        style={{
          padding: '8px 16px 4px',
          borderBottom: 'none',
          background: colors.surface,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <Title level={5} style={{ margin: 0, fontWeight: 600, color: colors.text }}>
          {t('popup.quickSettings')}
        </Title>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {pdfTranslateSettings.enabled && (
            <Tooltip
              title={t('popup.openPdfReader')}
              placement="bottom"
              getPopupContainer={(triggerNode) => triggerNode.parentElement || document.body}
            >
              <Button
                type="text"
                shape="circle"
                icon={<Icon name="book" size={16} />}
                onClick={() => {
                  void chrome.tabs.create({ url: buildPdfViewerUrl() });
                }}
                style={{ border: 'none' }}
              />
            </Tooltip>
          )}
          <Tooltip
            title={t('popup.openSettingsPage')}
            placement="bottom"
            getPopupContainer={(triggerNode) => triggerNode.parentElement || document.body}
          >
            <Button
              type="text"
              shape="circle"
              icon={<Icon name="settings" size={16} />}
              onClick={() => {
                chrome.runtime.openOptionsPage();
              }}
              style={{ border: 'none' }}
            />
          </Tooltip>
          <Dropdown
            menu={{
              items: languageMenuItems,
              selectedKeys: [currentUiLang],
              style: {
                maxHeight: 300,
                minWidth: 220,
                maxWidth: 340,
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                paddingInlineEnd: 6,
              },
              onClick: ({ key }) => void handleLanguageSelect(key),
            }}
            trigger={['click']}
            placement="bottomRight"
            getPopupContainer={(triggerNode) => triggerNode.parentElement || document.body}
          >
            <Tooltip
              title={`${t('nav.interfaceLanguage')}: ${currentLocaleMeta.nativeLabel}`}
              placement="bottom"
              getPopupContainer={(triggerNode) => triggerNode.parentElement || document.body}
            >
              <Button
                type="text"
                shape="circle"
                icon={<Icon name="language" size={16} />}
                style={{ border: 'none' }}
              />
            </Tooltip>
          </Dropdown>
          <Tooltip
            title={`${t('nav.currentTheme')}: ${themeTextMap[themeMode]}`}
            placement="bottom"
            getPopupContainer={(triggerNode) => triggerNode.parentElement || document.body}
          >
            <Button
              type="text"
              shape="circle"
              icon={themeIconMap[themeMode]}
              onClick={handleThemeSwitch}
              style={{ border: 'none' }}
            />
          </Tooltip>
        </div>
      </div>

      <div
        style={{
          padding: '0 16px 8px',
          background: colors.surface,
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          flex: 1
        }}
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              {t('common.translationEngine')}
            </Text>
            <Select
              value={engine}
              onChange={handleEngineChange}
              style={{ width: '100%' }}
              placeholder={t('popup.selectEngine')}
            >
              {translateEngineOptions.map((entry) => (
                <Select.Option
                  key={entry.value}
                  value={entry.value}
                  disabled={'disabled' in entry ? entry.disabled : undefined}
                >
                  {'provider' in entry ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <ProviderBrandIcon provider={entry.provider} size={16} />
                      <span>{entry.label}</span>
                      <span style={{ color: colors.secondary, fontSize: settingsDesign.font.hint }}>
                        {getProviderOption(entry.provider).label}
                      </span>
                    </span>
                  ) : (
                    <EngineOptionLabel
                      value={entry.value}
                      label={entry.label}
                      icon={entry.icon}
                    />
                  )}
                </Select.Option>
              ))}
            </Select>
          </div>

          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              {t('common.targetLanguages')}
            </Text>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text type="secondary" style={{ fontSize: settingsDesign.font.hint, marginBottom: 4, display: 'block', color: colors.secondary }}>
                  {t('nav.pageTranslation')}
                </Text>
                <Select
                  value={pageTargetLang}
                  options={langOptions}
                  onChange={handlePageLangChange}
                  style={{ width: '100%' }}
                  placeholder={t('popup.selectPageTarget')}
                  showSearch
                  filterOption={filterLanguageSelectOption}
                />
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: settingsDesign.font.hint, marginBottom: 4, display: 'block', color: colors.secondary }}>
                  {t('nav.textTranslation')}
                </Text>
                <Select
                  value={textTargetLang}
                  options={langOptions}
                  onChange={handleTextLangChange}
                  style={{ width: '100%' }}
                  placeholder={t('popup.selectTextTarget')}
                  showSearch
                  filterOption={filterLanguageSelectOption}
                />
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: settingsDesign.font.hint, marginBottom: 4, display: 'block', color: colors.secondary }}>
                  {t('nav.inputTranslation')}
                </Text>
                <Select
                  value={inputTargetLang}
                  options={langOptions}
                  onChange={handleInputLangChange}
                  style={{ width: '100%' }}
                  placeholder={t('popup.selectInputTarget')}
                  showSearch
                  filterOption={filterLanguageSelectOption}
                />
              </div>
            </Space>
          </div>

          <Divider style={{ margin: 0 }} />

          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              {t('popup.features')}
            </Text>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text>{t('popup.enableTextTranslation')}</Text>
                <Switch checked={textTranslateSettings.enabled} onChange={handleTextTranslateToggle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text>{t('popup.enableInputTranslation')}</Text>
                <Switch checked={inputTranslateSettings.enabled} onChange={handleInputTranslateToggle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text>{t('popup.enableSiteAutoTranslate')}</Text>
                <Switch checked={pageTranslateSettings.autoTranslate} onChange={handleSiteAutoTranslateChange} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text>{t('popup.enableSpeech')}</Text>
                <Switch checked={speechSettings.enabled} onChange={handleSpeechToggle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text>{t('popup.enableTranslationCache')}</Text>
                <Switch checked={cacheEnabled} onChange={handleCacheToggle} />
              </div>
            </Space>
          </div>

          {pageTranslateSettings.autoTranslate && (
            <>
              <Divider style={{ margin: 0 }} />
              <div>
                <Text strong style={{ display: 'block', marginBottom: 6 }}>
                  {t('popup.siteRules')}
                </Text>
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  <Button
                    type={alwaysTranslateCurrentSite ? 'primary' : 'default'}
                    block
                    onClick={handleAlways}
                    style={{ borderRadius: 8 }}
                  >
                    {alwaysTranslateCurrentSite
                      ? t('popup.alwaysTranslateEnabled')
                      : t('popup.alwaysTranslateSite')}
                  </Button>
                </Space>
              </div>
            </>
          )}

          <div style={{ paddingTop: 4 }}>
            {showOpenPdfReaderButton ? (
              <Button
                type="primary"
                icon={<Icon name="book" size={16} />}
                onClick={() => {
                  const targetUrl =
                    isDirectPdfTab && canDirectLoadLocalFile
                      ? buildPdfViewerUrl(activeTabUrl)
                      : buildPdfViewerUrl();
                  void chrome.tabs.create({ url: targetUrl });
                }}
                block
                style={{ borderRadius: 8, height: 32, fontWeight: 500 }}
              >
                {t('popup.openInPdfReader')}
              </Button>
            ) : (
              <Button
                type={isPageTranslated ? 'default' : 'primary'}
                icon={isPageTranslated ? <Icon name="reload" size={16} /> : <Icon name="translate" size={16} />}
                loading={isPageTranslating}
                onClick={isPageTranslated ? handleRestorePage : handleFullPageTranslate}
                block
                style={{ borderRadius: 8, height: 32, fontWeight: 500 }}
              >
                {isPageTranslated ? t('popup.showOriginalPage') : t('popup.translateCurrentPage')}
              </Button>
            )}
          </div>
        </Space>
      </div>
    </div>
  );
};

export default PopupInner;
