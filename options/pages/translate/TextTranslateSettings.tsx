import React from 'react';
import { Switch, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { useShortcutSettings, useTextTranslateSettings } from '~lib/settings/settings';
import { settingsDesign } from '../../styles/design';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

type ToggleSettingKey = 'selectTranslate' | 'pressKeyTranslate' | 'quickTranslate';

const TextTranslateSettings: React.FC = () => {
  const { t } = useTranslation();
  const { textTranslateSettings, setTriggerMode, toggleEnabled } = useTextTranslateSettings();
  const { shortcutSettings } = useShortcutSettings();

  const handleSwitchChange = async (key: ToggleSettingKey, checked: boolean) => {
    await setTriggerMode(key, checked);
  };

  return (
    <SettingsPageContainer
      title={t('textTranslate.textTranslationSettings')}
      description={t('textTranslate.configureTranslationBehaviorForSelectedText')}
    >
      <SettingsGroup title={t('common.basicSettings')} first>
        <SettingsItem
          label={t('popup.enableTextTranslation')}
          description={t('textTranslate.translateSelectedTextOnThePage')}
        >
          <Switch checked={textTranslateSettings.enabled} onChange={toggleEnabled} />
        </SettingsItem>
      </SettingsGroup>

      {textTranslateSettings.enabled && (
        <SettingsGroup title={t('common.triggerSettings')}>
          <SettingsItem
            label={t('textTranslate.autoTranslateSelectedText')}
            description={t('textTranslate.translateImmediatelyAfterSelectingText')}
          >
            <Switch
              checked={textTranslateSettings.selectTranslate}
              onChange={(checked) => void handleSwitchChange('selectTranslate', checked)}
            />
          </SettingsItem>

          <SettingsItem
            label={t('textTranslate.translateWithHotkey')}
            description={t('textTranslate.translateSelectedTextOnlyAfterPressing')}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
              <Switch
                checked={textTranslateSettings.pressKeyTranslate}
                onChange={(checked) => void handleSwitchChange('pressKeyTranslate', checked)}
                disabled={!shortcutSettings.enabled && !textTranslateSettings.pressKeyTranslate}
              />
              {!shortcutSettings.enabled && (
                <Typography.Text
                  type="warning"
                  style={{
                    fontSize: settingsDesign.font.hint,
                    lineHeight: settingsDesign.lineHeight.hint,
                  }}
                >
                  {t('common.enableShortcutsHint')}
                </Typography.Text>
              )}
            </div>
          </SettingsItem>

          <SettingsItem
            label={t('textTranslate.quickTranslate')}
            description={t('textTranslate.showTranslationQuicklyAfterHoverOr')}
          >
            <Switch
              checked={textTranslateSettings.quickTranslate}
              onChange={(checked) => void handleSwitchChange('quickTranslate', checked)}
            />
          </SettingsItem>
        </SettingsGroup>
      )}
    </SettingsPageContainer>
  );
};

export default TextTranslateSettings;
