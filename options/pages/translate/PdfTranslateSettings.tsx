import React, { useState } from 'react';
import { Button, Radio, Select, Slider, Space, Switch } from 'antd';
import { useTranslation } from 'react-i18next';

import Icon from '~lib/components/Icon';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

type PdfTranslateMode = 'overlay' | 'replace' | 'side-by-side';
type PdfTranslationPosition = 'below' | 'above' | 'right';
type PdfTriggerMethod = 'hover' | 'click' | 'selection';

type PdfFontSettings = {
  fontSize: number;
  fontFamily: string;
  color: string;
  backgroundColor: string;
};

type PdfSettingsState = {
  enabled: boolean;
  autoDetectLanguage: boolean;
  translateMode: PdfTranslateMode;
  showOriginal: boolean;
  translationPosition: PdfTranslationPosition;
  fontSettings: PdfFontSettings;
  triggerMethod: PdfTriggerMethod;
  autoTranslate: boolean;
  preserveFormatting: boolean;
  scrollSync: boolean;
};

const PdfTranslateSettings: React.FC = () => {
  const { t } = useTranslation();
  const [pdfSettings, setPdfSettings] = useState<PdfSettingsState>({
    enabled: true,
    autoDetectLanguage: true,
    translateMode: 'overlay',
    showOriginal: true,
    translationPosition: 'below',
    fontSettings: {
      fontSize: 14,
      fontFamily: 'Arial',
      color: '#000000',
      backgroundColor: 'rgba(255,255,255,0.9)',
    },
    triggerMethod: 'hover',
    autoTranslate: false,
    preserveFormatting: true,
    scrollSync: true,
  });

  const updateSetting = <K extends keyof PdfSettingsState>(key: K, value: PdfSettingsState[K]) => {
    setPdfSettings((current) => ({ ...current, [key]: value }));
  };

  const updateFontSetting = <K extends keyof PdfFontSettings>(
    key: K,
    value: PdfFontSettings[K]
  ) => {
    setPdfSettings((current) => ({
      ...current,
      fontSettings: {
        ...current.fontSettings,
        [key]: value,
      },
    }));
  };

  return (
    <SettingsPageContainer
      title={t('nav.pdfTranslation')}
      description={t('pdfTranslate.configureTranslationBehaviorForPdfDocuments')}
    >
      <SettingsGroup title={t('common.basicSettings')} first>
        <SettingsItem
          label={t('pdfTranslate.enablePdfTranslation')}
          description={t('pdfTranslate.allowTranslatingPdfDocumentsOpenedIn')}
        >
          <Switch checked={pdfSettings.enabled} onChange={(checked) => updateSetting('enabled', checked)} />
        </SettingsItem>
      </SettingsGroup>

      {pdfSettings.enabled && (
        <>
          <SettingsGroup title={t('nav.translationSettings')}>
            <SettingsItem
              label={t('pdfTranslate.autoDetectLanguage')}
              description={t('pdfTranslate.detectTheSourceLanguageAutomatically')}
            >
              <Switch
                checked={pdfSettings.autoDetectLanguage}
                onChange={(checked) => updateSetting('autoDetectLanguage', checked)}
              />
            </SettingsItem>

            <SettingsItem
              label={t('pdfTranslate.translateMode')}
              description={t('pdfTranslate.chooseHowTranslatedPdfTextShould')}
            >
              <Radio.Group
                value={pdfSettings.translateMode}
                onChange={(event) => updateSetting('translateMode', event.target.value as PdfTranslateMode)}
              >
                <Radio value="overlay">{t('pdfTranslate.overlay')}</Radio>
                <Radio value="replace">{t('pdfTranslate.replaceOriginal')}</Radio>
                <Radio value="side-by-side">{t('pdfTranslate.sideBySide')}</Radio>
              </Radio.Group>
            </SettingsItem>

            <SettingsItem
              label={t('pdfTranslate.showOriginal')}
              description={t('pdfTranslate.keepOriginalTextVisibleWithThe')}
            >
              <Switch checked={pdfSettings.showOriginal} onChange={(checked) => updateSetting('showOriginal', checked)} />
            </SettingsItem>

            <SettingsItem
              label={t('pdfTranslate.translationPosition')}
              description={t('pdfTranslate.chooseWhereTranslatedTextAppearsRelative')}
            >
              <Select
                value={pdfSettings.translationPosition}
                onChange={(value) => updateSetting('translationPosition', value)}
                style={{ width: 140 }}
                disabled={pdfSettings.translateMode === 'replace'}
              >
                <Select.Option value="below">{t('pdfTranslate.below')}</Select.Option>
                <Select.Option value="above">{t('pdfTranslate.above')}</Select.Option>
                <Select.Option value="right">{t('pdfTranslate.right')}</Select.Option>
              </Select>
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('common.triggerSettings')}>
            <SettingsItem
              label={t('pdfTranslate.triggerMethod')}
              description={t('pdfTranslate.chooseHowPdfTranslationIsTriggered')}
            >
              <Radio.Group
                value={pdfSettings.triggerMethod}
                onChange={(event) => updateSetting('triggerMethod', event.target.value as PdfTriggerMethod)}
              >
                <Radio value="hover">{t('pdfTranslate.hover')}</Radio>
                <Radio value="click">{t('pdfTranslate.click')}</Radio>
                <Radio value="selection">{t('pdfTranslate.selection')}</Radio>
              </Radio.Group>
            </SettingsItem>

            <SettingsItem
              label={t('pdfTranslate.autoTranslate')}
              description={t('pdfTranslate.translateTheDocumentAutomaticallyWhenIt')}
            >
              <Switch checked={pdfSettings.autoTranslate} onChange={(checked) => updateSetting('autoTranslate', checked)} />
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('pdfTranslate.displaySettings')}>
            <SettingsItem
              label={t('pdfTranslate.fontSize')}
              description={t('pdfTranslate.controlTranslatedTextSize')}
            >
              <Slider
                min={10}
                max={24}
                value={pdfSettings.fontSettings.fontSize}
                onChange={(value) => updateFontSetting('fontSize', value)}
                style={{ width: 200 }}
              />
            </SettingsItem>

            <SettingsItem
              label={t('pdfTranslate.fontFamily')}
              description={t('pdfTranslate.chooseTheFontUsedForTranslated')}
            >
              <Select
                value={pdfSettings.fontSettings.fontFamily}
                onChange={(value) => updateFontSetting('fontFamily', value)}
                style={{ width: 160 }}
              >
                <Select.Option value="Arial">Arial</Select.Option>
                <Select.Option value="SimSun">{t('pdfTranslate.simsun')}</Select.Option>
                <Select.Option value="SimHei">{t('pdfTranslate.simhei')}</Select.Option>
                <Select.Option value="Microsoft YaHei">{t('pdfTranslate.microsoftYahei')}</Select.Option>
              </Select>
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('common.advancedSettings')}>
            <SettingsItem
              label={t('pdfTranslate.preserveFormatting')}
              description={t('pdfTranslate.keepTheOriginalLayoutAndFormatting')}
            >
              <Switch
                checked={pdfSettings.preserveFormatting}
                onChange={(checked) => updateSetting('preserveFormatting', checked)}
              />
            </SettingsItem>

            <SettingsItem
              label={t('pdfTranslate.scrollSync')}
              description={t('pdfTranslate.keepTranslatedOverlaysAlignedWhileScrolling')}
            >
              <Switch checked={pdfSettings.scrollSync} onChange={(checked) => updateSetting('scrollSync', checked)} />
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('pdfTranslate.quickActions')}>
            <SettingsItem
              label={t('pdfTranslate.commonActions')}
              description={t('pdfTranslate.previewAndMaintenanceActionsForPdf')}
            >
              <Space wrap>
                <Button icon={<Icon name="book" size={16} />} disabled={!pdfSettings.enabled}>
                  {t('pdfTranslate.previewTranslation')}
                </Button>
                <Button icon={<Icon name="reload" size={16} />} disabled={!pdfSettings.enabled}>
                  {t('pdfTranslate.retranslatePage')}
                </Button>
                <Button icon={<Icon name="export" size={16} />} disabled={!pdfSettings.enabled}>
                  {t('pdfTranslate.exportTranslatedText')}
                </Button>
                <Button type="link" disabled={!pdfSettings.enabled}>
                  {t('pdfTranslate.viewTranslationHistory')}
                </Button>
              </Space>
            </SettingsItem>
          </SettingsGroup>
        </>
      )}
    </SettingsPageContainer>
  );
};

export default PdfTranslateSettings;
