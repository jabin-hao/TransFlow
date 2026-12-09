import React, { useMemo, useState } from 'react';
import {
  App,
  Button,
  Checkbox,
  Input,
  List,
  Modal,
  Segmented,
  Switch,
  Tooltip
} from 'antd';
import { useTranslation } from 'react-i18next';

import Icon from '~lib/components/Icon';
import type { CustomDictionaryEntry } from '~lib/constants/types';
import {
  useCustomDictionaryData,
  useDomainSettingsData,
  usePageTranslateSettings
} from '~lib/settings/settings';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

type BatchSiteModalProps = {
  open: boolean;
  title: string;
  sites: string[];
  selected: string[];
  setSelected: (sites: string[]) => void;
  onClose: () => void;
  onBatchRemove: (hosts: string[]) => Promise<void>;
};

const BatchSiteModal: React.FC<BatchSiteModalProps> = ({
  open,
  title,
  sites,
  selected,
  setSelected,
  onClose,
  onBatchRemove
}) => {
  const { t } = useTranslation();

  return (
    <Modal
      open={open}
      title={title}
      onCancel={() => {
        onClose();
        setSelected([]);
      }}
      footer={[
        <Button
          key="selectAll"
          onClick={() => setSelected(selected.length === sites.length ? [] : sites)}
        >
          {selected.length === sites.length ? t('pageTranslate.clearSelection') : t('pageTranslate.selectAll')}
        </Button>,
        <Button
          key="remove"
          danger
          disabled={selected.length === 0}
          onClick={async () => {
            await onBatchRemove(selected);
            setSelected([]);
            onClose();
          }}
        >
          {t('pageTranslate.removeSelected')}
        </Button>
      ]}
    >
      <Checkbox.Group
        style={{ width: '100%' }}
        value={selected}
        onChange={(values) => setSelected(values as string[])}
      >
        <List
          size="small"
          dataSource={sites}
          style={{ maxHeight: 400, overflow: 'auto' }}
          renderItem={(host) => (
            <List.Item>
              <Checkbox value={host}>{host}</Checkbox>
            </List.Item>
          )}
        />
      </Checkbox.Group>
    </Modal>
  );
};

const PageTranslateSettings: React.FC = () => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { pageTranslateSettings, toggleAutoTranslate, updatePageTranslateSettings } =
    usePageTranslateSettings();
  const { domainSettings, setDomainSetting, deleteDomainSetting } = useDomainSettingsData();
  const {
    addDictionaryEntry,
    updateDictionaryEntry,
    deleteDictionaryEntry,
    getDictionaryByDomain
  } = useCustomDictionaryData();

  const [hostInput, setHostInput] = useState('');
  const [showAllSitesModal, setShowAllSitesModal] = useState(false);
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [dictModalOpen, setDictModalOpen] = useState(false);
  const [dictHost, setDictHost] = useState('');
  const [dictEntries, setDictEntries] = useState<CustomDictionaryEntry[]>([]);
  const [dictOriginal, setDictOriginal] = useState('');
  const [dictTranslation, setDictTranslation] = useState('');

  const whitelist = useMemo(
    () => domainSettings.filter((setting) => setting.enabled).map((setting) => setting.domain),
    [domainSettings]
  );

  const visibleSites = whitelist.slice(0, 5);

  const refreshDictionary = async (host: string) => {
    const entries = await getDictionaryByDomain(host);
    setDictEntries(entries);
  };

  const closeDictionaryModal = () => {
    setDictModalOpen(false);
    setDictHost('');
    setDictEntries([]);
    setDictOriginal('');
    setDictTranslation('');
  };

  const handlePageTranslateModeChange = async (value: string) => {
    try {
      await updatePageTranslateSettings({ mode: value as 'translated' | 'compare' });
      message.success(t('pageTranslate.pageTranslationModeUpdated'));
    } catch (error) {
      console.error('Failed to update page translation mode:', error);
      message.error(t('pageTranslate.failedToSaveSettings'));
    }
  };

  const handleAddHost = async () => {
    const domain = hostInput.trim();
    if (!domain) {
      message.error(t('pageTranslate.pleaseEnterAValidDomain'));
      return;
    }

    try {
      await setDomainSetting({
        domain,
        enabled: true,
        type: 'whitelist'
      });
      setHostInput('');
      message.success(t('pageTranslate.siteAddedToWhitelist'));
    } catch (error) {
      console.error('Failed to add domain:', error);
      message.error(t('pageTranslate.failedToAddSite'));
    }
  };

  const handleRemoveSite = async (host: string) => {
    try {
      await deleteDomainSetting(host);
      message.success(t('pageTranslate.siteRemovedFromWhitelist'));
    } catch (error) {
      console.error('Failed to remove domain:', error);
      message.error(t('pageTranslate.failedToRemoveSite'));
    }
  };

  const handleOpenDictionary = async (host: string) => {
    setDictHost(host);
    setDictModalOpen(true);

    try {
      await refreshDictionary(host);
    } catch (error) {
      console.error('Failed to load dictionary:', error);
      setDictEntries([]);
    }
  };

  const handleAddDictionaryEntry = async () => {
    const original = dictOriginal.trim();
    const translation = dictTranslation.trim();

    if (!original || !translation) {
      message.error(t('pageTranslate.pleaseEnterBothOriginalTextAnd'));
      return;
    }

    try {
      await addDictionaryEntry({
        domain: dictHost,
        original,
        translation,
        isActive: true
      });
      await refreshDictionary(dictHost);
      setDictOriginal('');
      setDictTranslation('');
      message.success(t('pageTranslate.dictionaryEntryAdded'));
    } catch (error) {
      console.error('Failed to add dictionary entry:', error);
      message.error(t('pageTranslate.failedToAddDictionaryEntry'));
    }
  };

  const handleUpdateDictionaryEntry = async (
    entry: CustomDictionaryEntry,
    translation: string
  ) => {
    try {
      await updateDictionaryEntry({
        ...entry,
        translation
      });
      await refreshDictionary(dictHost);
    } catch (error) {
      console.error('Failed to update dictionary entry:', error);
      message.error(t('pageTranslate.failedToUpdateDictionaryEntry'));
    }
  };

  const handleDeleteDictionaryEntry = async (entryId: string) => {
    try {
      await deleteDictionaryEntry(entryId);
      await refreshDictionary(dictHost);
      message.success(t('pageTranslate.dictionaryEntryRemoved'));
    } catch (error) {
      console.error('Failed to remove dictionary entry:', error);
      message.error(t('pageTranslate.failedToRemoveDictionaryEntry'));
    }
  };

  return (
    <SettingsPageContainer
      title={t('nav.pageTranslation')}
      description={t('pageTranslate.configureAutomaticPageTranslationAndSite')}
    >
      <SettingsGroup title={t('common.basicSettings')} first>
        <SettingsItem
          label={t('pageTranslate.automaticSiteTranslation')}
          description={t('pageTranslate.translateMatchedSitesAutomatically')}
        >
          <Switch checked={pageTranslateSettings.autoTranslate} onChange={toggleAutoTranslate} />
        </SettingsItem>

        {pageTranslateSettings.autoTranslate && (
          <>
            <SettingsItem
              label={t('pageTranslate.pageTranslationMode')}
              description={t('pageTranslate.chooseHowTranslatedPagesAreDisplayed')}
            >
              <Segmented
                value={pageTranslateSettings.mode}
                onChange={handlePageTranslateModeChange}
                options={[
                  { label: t('pageTranslate.translatedOnly'), value: 'translated' },
                  { label: t('pageTranslate.compareWithOriginal'), value: 'compare' }
                ]}
              />
            </SettingsItem>

            <SettingsItem label={t('pageTranslate.addSite')}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <Input
                  value={hostInput}
                  onChange={(event) => setHostInput(event.target.value)}
                  placeholder={t('pageTranslate.enterADomainForExampleGithub')}
                  style={{ width: 240, maxWidth: '100%' }}
                />
                <Button type="primary" onClick={handleAddHost}>{t('pageTranslate.addToWhitelist')}</Button>
              </div>
            </SettingsItem>

            <SettingsItem
              label={t('pageTranslate.whitelistedSites')}
              description={t('pageTranslate.sitesInThisListWillTranslate')}
            >
              <div>
                <List
                  size="small"
                  bordered
                  dataSource={visibleSites}
                  renderItem={(host) => (
                    <List.Item
                      actions={[
                        <Button key="dict" size="small" type="link" onClick={() => void handleOpenDictionary(host)}>
                          {t('pageTranslate.customDictionary')}
                        </Button>,
                        <Button
                          key="remove"
                          size="small"
                          type="link"
                          danger
                          onClick={() => void handleRemoveSite(host)}
                        >
                          {t('common.remove')}
                        </Button>
                      ]}
                      style={{ alignItems: 'center' }}
                    >
                      <Tooltip title={host} placement="topLeft">
                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {host}
                        </div>
                      </Tooltip>
                    </List.Item>
                  )}
                  style={{ maxHeight: 200, overflow: 'auto' }}
                />
                {whitelist.length > 5 && (
                  <div style={{ textAlign: 'center', marginTop: 8 }}>
                    <Button size="small" type="link" onClick={() => setShowAllSitesModal(true)}>
                      {t('pageTranslate.viewAll')} ({whitelist.length})
                    </Button>
                  </div>
                )}
              </div>
            </SettingsItem>
          </>
        )}
      </SettingsGroup>

      <BatchSiteModal
        open={showAllSitesModal}
        title={t('pageTranslate.allWhitelistedSites')}
        sites={whitelist}
        selected={selectedSites}
        setSelected={setSelectedSites}
        onClose={() => setShowAllSitesModal(false)}
        onBatchRemove={async (hosts) => {
          for (const host of hosts) {
            await handleRemoveSite(host);
          }
        }}
      />

      <Modal
        open={dictModalOpen}
        onCancel={closeDictionaryModal}
        onOk={closeDictionaryModal}
        title={dictHost ? `${t('pageTranslate.customDictionary')} - ${dictHost}` : t('pageTranslate.customDictionary')}
        width={480}
        styles={{ body: { display: 'block' } }}
        cancelText={t('common.cancel')}
        okText={t('common.done')}
      >
        <List
          size="small"
          dataSource={dictEntries}
          locale={{ emptyText: t('pageTranslate.noDictionaryEntriesYet') }}
          style={{ maxHeight: 320, minHeight: 40, overflowY: 'auto', marginBottom: 12 }}
          renderItem={(entry) => (
            <List.Item
              style={{ padding: '4px 0', alignItems: 'center' }}
              actions={[
                <Tooltip key="delete" title={t('common.delete')}>
                  <Button
                    size="small"
                    type="text"
                    icon={<Icon name="delete" size={16} />}
                    danger
                    onClick={() => void handleDeleteDictionaryEntry(entry.id)}
                  />
                </Tooltip>
              ]}
            >
              <Input value={entry.original} disabled style={{ width: 120, marginRight: 8 }} />
              <Input
                value={entry.translation}
                onChange={(event) => void handleUpdateDictionaryEntry(entry, event.target.value)}
                style={{ flex: 1 }}
                placeholder={t('pageTranslate.customTranslation')}
              />
            </List.Item>
          )}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Input
            placeholder={t('pageTranslate.originalText')}
            style={{ width: 120 }}
            value={dictOriginal}
            onChange={(event) => setDictOriginal(event.target.value)}
            onPressEnter={() => void handleAddDictionaryEntry()}
          />
          <Input
            placeholder={t('pageTranslate.customTranslation')}
            style={{ flex: 1, minWidth: 160 }}
            value={dictTranslation}
            onChange={(event) => setDictTranslation(event.target.value)}
            onPressEnter={() => void handleAddDictionaryEntry()}
          />
          <Button type="primary" onClick={() => void handleAddDictionaryEntry()}>{t('common.add')}</Button>
        </div>
      </Modal>
    </SettingsPageContainer>
  );
};

export default PageTranslateSettings;
