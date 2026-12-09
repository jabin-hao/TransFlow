import React, { useCallback, useMemo, useState } from 'react';
import { App, Button, Modal, Select, Segmented, Typography, Upload } from 'antd';
import { useTranslation } from 'react-i18next';

import { changeUiLanguage } from '~i18n';
import { resolveUiLocale, UI_LOCALES } from '~i18n/locales';
import Icon from '~lib/components/Icon';
import { filterLanguageSelectOption, getLocalizedLangLabel } from '~/lib/constants/languages';
import { GLOBAL_SETTINGS_KEY, useGlobalSettings, useThemeSettings } from '~lib/settings/settings';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

interface GeneralSettingsProps {
  themeMode: 'light' | 'dark' | 'auto';
  setThemeMode: (val: 'light' | 'dark' | 'auto') => void;
}

const GeneralSettings: React.FC<GeneralSettingsProps> = ({ themeMode, setThemeMode }) => {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { settings, updateSettings, resetSettings } = useGlobalSettings();
  const { themeSettings, setThemeMode: saveThemeMode, setUiLanguage } = useThemeSettings();
  const [clearConfigModalVisible, setClearConfigModalVisible] = useState(false);
  const uiLang = themeSettings.uiLanguage;
  const resolvedUiLang = uiLang ? resolveUiLocale(uiLang) : resolveUiLocale(i18n.language);
  const uiLanguageOptions = useMemo(
    () =>
      UI_LOCALES.map((locale) => {
        const localized = getLocalizedLangLabel(locale.code, i18n.language);
        const label =
          localized && localized !== locale.nativeLabel
            ? `${locale.nativeLabel} · ${localized}`
            : locale.nativeLabel;
        return {
          value: locale.code,
          label,
          searchText: `${locale.code} ${locale.nativeLabel} ${localized}`.toLowerCase(),
        };
      }),
    [i18n.language]
  );
  const themeOptions = [
    { label: t('common.light'), value: 'light' as const },
    { label: t('common.dark'), value: 'dark' as const },
    { label: t('common.auto'), value: 'auto' as const }
  ];

  const saveUiLang = async (value: string) => {
    const resolved = await changeUiLanguage(value);
    await setUiLanguage(resolved);
    message.success(i18n.t('nav.interfaceLanguageSaved'));
  };

  const handleThemeChange = async (value: 'light' | 'dark' | 'auto') => {
    setThemeMode(value);
    await saveThemeMode(value);
  };

  const handleExportConfig = useCallback(async () => {
    const data = { [GLOBAL_SETTINGS_KEY]: settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'transflow-config.json';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    message.success(t('general.settingsExported'));
  }, [message, settings, t]);

  const handleImportConfig = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const json = JSON.parse(text);

        if (!json[GLOBAL_SETTINGS_KEY]) {
          message.error(t('general.invalidConfigFile'));
          return false;
        }

        await updateSettings(json[GLOBAL_SETTINGS_KEY]);
        message.success(t('general.settingsImportedPageWillRefresh'));
        setTimeout(() => window.location.reload(), 1000);
      } catch (error) {
        console.error('Failed to import config:', error);
        message.error(t('general.invalidConfigFile'));
      }
      return false;
    },
    [message, t, updateSettings]
  );

  const handleClearConfig = useCallback(async () => {
    try {
      await resetSettings();
      message.success(t('general.settingsResetPageWillRefresh'));
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      console.error('Failed to reset settings:', error);
      message.error(t('general.failedToResetSettings'));
    }
  }, [message, resetSettings, t]);

  return (
    <SettingsPageContainer
      title={t('nav.generalSettings')}
      description={t('general.configureTheExtensionAppearanceAndBasic')}
    >
      <SettingsGroup title={t('general.interfaceSettings')} first>
        <SettingsItem
          label={t('nav.interfaceLanguage')}
          description={t('general.controlsTheLanguageUsedByThe')}
        >
          <Select
            key={i18n.language}
            value={resolvedUiLang}
            options={uiLanguageOptions}
            onChange={saveUiLang}
            style={{ width: 280, maxWidth: '100%' }}
            size="middle"
            showSearch
            filterOption={filterLanguageSelectOption}
          />
        </SettingsItem>

        <SettingsItem
          label={t('general.theme')}
          description={t('general.controlsTheAppearanceOfTheSettings')}
        >
          <Segmented
            value={themeMode}
            onChange={(value) => {
              void handleThemeChange(value as 'light' | 'dark' | 'auto');
            }}
            options={themeOptions}
          />
        </SettingsItem>
      </SettingsGroup>

      <SettingsGroup title={t('general.dataManagement')}>
        <SettingsItem
          label={t('general.exportSettings')}
          description={t('general.exportAllSettingsToAFile')}
        >
          <Button icon={<Icon name="download" size={16} />} onClick={handleExportConfig}>
            {t('general.exportSettingsFile')}
          </Button>
        </SettingsItem>

        <SettingsItem
          label={t('general.importSettings')}
          description={t('general.restoreSettingsFromAConfigFile')}
        >
          <Upload accept=".json" showUploadList={false} beforeUpload={handleImportConfig}>
            <Button icon={<Icon name="upload" size={16} />}>{t('general.chooseConfigFile')}</Button>
          </Upload>
        </SettingsItem>

        <SettingsItem
          label={t('general.resetSettings')}
          description={t('general.clearAllSettingsAndRestoreDefaults')}
        >
          <Button danger onClick={() => setClearConfigModalVisible(true)}>
            {t('general.resetAllSettings')}
          </Button>
        </SettingsItem>
      </SettingsGroup>

      <Modal
        title={t('general.confirmReset')}
        open={clearConfigModalVisible}
        onOk={handleClearConfig}
        onCancel={() => setClearConfigModalVisible(false)}
        okText={t('general.resetSettings')}
        cancelText={t('common.cancel')}
        okButtonProps={{ danger: true }}
      >
        <div>
          <p>{t('general.thisWillRemoveAllSavedSettings')}</p>
          <ul style={{ paddingLeft: 20 }}>
            <li>{t('general.translationEngineSettings')}</li>
            <li>{t('nav.shortcutSettings')}</li>
            <li>{t('common.languagePreferences')}</li>
            <li>{t('general.siteAutoTranslateRules')}</li>
            <li>{t('general.themeSettings')}</li>
            <li>{t('general.allOtherSavedConfiguration')}</li>
          </ul>
          <Typography.Text type="danger" strong style={{ display: 'block', marginTop: 8 }}>
            {t('general.thisActionCannotBeUndone')}
          </Typography.Text>
        </div>
      </Modal>
    </SettingsPageContainer>
  );
};

export default GeneralSettings;
