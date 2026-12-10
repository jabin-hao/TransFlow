import React from 'react';
import { App, Button, Radio, Slider, Space, Switch } from 'antd';
import { useTranslation } from 'react-i18next';

import Icon from '~lib/components/Icon';
import type { PdfSideBySideLayout, PdfTranslateMode } from '~lib/constants/types';
import { buildPdfViewerUrl } from '~lib/pdf/url';
import { usePdfTranslateSettings } from '~lib/settings/settings';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

const PdfTranslateSettings: React.FC = () => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { pdfTranslateSettings, updatePdfTranslateSettings } = usePdfTranslateSettings();
  const isSideBySide = pdfTranslateSettings.translateMode === 'side-by-side';

  const handleOpenPdfReader = () => {
    window.open(buildPdfViewerUrl(), '_blank', 'noopener,noreferrer');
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
          <Switch
            checked={pdfTranslateSettings.enabled}
            onChange={async (checked) => {
              await updatePdfTranslateSettings({ enabled: checked });
              message.success(t('common.saved'));
            }}
          />
        </SettingsItem>

        <SettingsItem
          label={t('pdfTranslate.openPdfReader')}
          description={t('pdfTranslate.openPdfReaderDesc')}
        >
          <Button
            type="primary"
            icon={<Icon name="book" size={16} />}
            onClick={handleOpenPdfReader}
            disabled={!pdfTranslateSettings.enabled}
          >
            {t('pdfTranslate.openPdfReader')}
          </Button>
        </SettingsItem>
      </SettingsGroup>

      {pdfTranslateSettings.enabled && (
        <>
          <SettingsGroup title={t('nav.translationSettings')}>
            <SettingsItem
              label={t('pdfTranslate.translateMode')}
              description={t('pdfTranslate.chooseHowTranslatedPdfTextShould')}
            >
              <Radio.Group
                value={pdfTranslateSettings.translateMode}
                onChange={async (event) => {
                  await updatePdfTranslateSettings({
                    translateMode: event.target.value as PdfTranslateMode,
                  });
                  message.success(t('common.saved'));
                }}
              >
                <Radio value="selection">{t('pdfTranslate.selectionOnly')}</Radio>
                <Radio value="side-by-side">{t('pdfTranslate.sideBySide')}</Radio>
              </Radio.Group>
            </SettingsItem>

            {isSideBySide && (
              <>
                <SettingsItem
                  label={t('pdfTranslate.sideBySideStyle')}
                  description={t('pdfTranslate.sideBySideStyleDesc')}
                >
                  <Radio.Group
                    value={pdfTranslateSettings.sideBySideLayout}
                    onChange={async (event) => {
                      await updatePdfTranslateSettings({
                        sideBySideLayout: event.target.value as PdfSideBySideLayout,
                      });
                      message.success(t('common.saved'));
                    }}
                  >
                    <Radio value="paragraphs">{t('pdfTranslate.paragraphView')}</Radio>
                    <Radio value="page-compare">{t('pdfTranslate.fullPageCompare')}</Radio>
                  </Radio.Group>
                </SettingsItem>

                <SettingsItem
                  label={t('pdfTranslate.showOriginal')}
                  description={t('pdfTranslate.keepOriginalTextVisibleWithThe')}
                >
                  <Switch
                    checked={pdfTranslateSettings.showOriginal}
                    onChange={async (checked) => {
                      await updatePdfTranslateSettings({ showOriginal: checked });
                      message.success(t('common.saved'));
                    }}
                  />
                </SettingsItem>

                <SettingsItem
                  label={t('pdfTranslate.autoTranslate')}
                  description={t('pdfTranslate.translateTheDocumentAutomaticallyWhenIt')}
                >
                  <Switch
                    checked={pdfTranslateSettings.autoTranslate}
                    onChange={async (checked) => {
                      await updatePdfTranslateSettings({ autoTranslate: checked });
                      message.success(t('common.saved'));
                    }}
                  />
                </SettingsItem>
              </>
            )}
          </SettingsGroup>

          {isSideBySide && (
            <SettingsGroup title={t('pdfTranslate.displaySettings')}>
              <SettingsItem
                label={t('pdfTranslate.fontSize')}
                description={t('pdfTranslate.controlTranslatedTextSize')}
              >
                <Space align="center">
                  <Slider
                    min={12}
                    max={22}
                    value={pdfTranslateSettings.fontSize}
                    onChange={(value) => void updatePdfTranslateSettings({ fontSize: value })}
                    style={{ width: 200 }}
                  />
                  <span>{pdfTranslateSettings.fontSize}px</span>
                </Space>
              </SettingsItem>

              <SettingsItem
                label={t('pdfTranslate.scrollSync')}
                description={t('pdfTranslate.keepTranslatedOverlaysAlignedWhileScrolling')}
              >
                <Switch
                  checked={pdfTranslateSettings.scrollSync}
                  onChange={async (checked) => {
                    await updatePdfTranslateSettings({ scrollSync: checked });
                    message.success(t('common.saved'));
                  }}
                />
              </SettingsItem>
            </SettingsGroup>
          )}
        </>
      )}
    </SettingsPageContainer>
  );
};

export default PdfTranslateSettings;
