import React, { useMemo, useRef, useState } from 'react';
import {
  App,
  Button,
  Card,
  Empty,
  Input,
  List,
  Popconfirm,
  Space,
  Switch,
  Tooltip
} from 'antd';
import { useTranslation } from 'react-i18next';

import Icon from '~lib/components/Icon';
import type { FavoriteWord } from '~lib/constants/types';
import { useFavoritesData, useFavoritesSettings } from '~lib/settings/settings';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from '../../styles/design';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

const { Search } = Input;
const FAVORITE_CSV_HEADERS = ['originalText', 'translatedText', 'timestamp'];

const escapeCsvValue = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

const serializeFavoritesCsv = (favorites: FavoriteWord[]) => {
  const rows = [
    FAVORITE_CSV_HEADERS,
    ...favorites.map((favorite) => [
      favorite.originalText,
      favorite.translatedText,
      favorite.timestamp,
    ]),
  ];

  return `\uFEFF${rows.map((row) => row.map(escapeCsvValue).join(',')).join('\r\n')}`;
};

const parseCsvRows = (content: string) => {
  const text = content.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let insideQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (insideQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        insideQuotes = false;
      } else {
        value += character;
      }
      continue;
    }

    if (character === '"' && value.length === 0) {
      insideQuotes = true;
    } else if (character === ',') {
      row.push(value);
      value = '';
    } else if (character === '\r' || character === '\n') {
      row.push(value);
      if (row.some((cell) => cell.trim())) {
        rows.push(row);
      }
      row = [];
      value = '';
      if (character === '\r' && text[index + 1] === '\n') {
        index += 1;
      }
    } else {
      value += character;
    }
  }

  if (insideQuotes) {
    throw new Error('Unclosed CSV quote');
  }

  row.push(value);
  if (row.some((cell) => cell.trim())) {
    rows.push(row);
  }

  return rows;
};

const parseFavoritesCsv = (content: string): FavoriteWord[] => {
  const rows = parseCsvRows(content);
  if (rows.length < 2) {
    throw new Error('CSV has no favorite rows');
  }

  const headers = rows[0].map((header) => header.trim().toLowerCase().replace(/[\s_-]/g, ''));
  const originalIndex = headers.findIndex((header) =>
    ['originaltext', 'original', 'word', 'source', 'sourcetext', '原文', '原词', '原文内容', '单词'].includes(header)
  );
  const translatedIndex = headers.findIndex((header) =>
    ['translatedtext', 'translation', 'translated', 'meaning', 'targettext', '译文', '翻译', '释义'].includes(header)
  );
  const timestampIndex = headers.findIndex((header) =>
    ['timestamp', 'createdat', 'date', '收藏时间', '时间'].includes(header)
  );

  if (originalIndex < 0 || translatedIndex < 0) {
    throw new Error('CSV is missing favorite text columns');
  }

  return rows.slice(1).flatMap((row, index) => {
    const originalText = row[originalIndex]?.trim() || '';
    const translatedText = row[translatedIndex]?.trim() || '';
    if (!originalText || !translatedText) {
      return [];
    }

    const timestampValue = timestampIndex >= 0 ? row[timestampIndex]?.trim() : '';
    const numericTimestamp = timestampValue ? Number(timestampValue) : Number.NaN;
    const parsedTimestamp = timestampValue ? Date.parse(timestampValue) : Number.NaN;

    return [{
      id: `fav_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 9)}`,
      originalText,
      translatedText,
      timestamp: Number.isFinite(numericTimestamp)
        ? numericTimestamp
        : Number.isFinite(parsedTimestamp)
          ? parsedTimestamp
          : Date.now(),
    }];
  });
};

const FavoritesSettings: React.FC = () => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { isDark } = useTheme();
  const colors = settingsColors(isDark);
  const { favoritesSettings, toggleEnabled } = useFavoritesSettings();
  const { favorites, deleteFavorite, clearFavorites, replaceFavorites } = useFavoritesData();
  const importFileRef = useRef<HTMLInputElement>(null);

  const [searchText, setSearchText] = useState('');

  const filteredFavorites = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();

    return [...favorites]
      .filter((item) => {
        if (!keyword) {
          return true;
        }

        return (
          item.originalText.toLowerCase().includes(keyword) ||
          item.translatedText.toLowerCase().includes(keyword)
        );
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [favorites, searchText]);

  const handleDelete = async (id: string) => {
    try {
      const success = await deleteFavorite(id);
      message[success ? 'success' : 'error'](
        success ? t('content.favoriteRemoved') : t('content.failedRemoveFavorite')
      );
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      message.error(t('content.failedRemoveFavorite'));
    }
  };

  const handleBatchDelete = async () => {
    try {
      const success = await clearFavorites();
      message[success ? 'success' : 'error'](
        success ? t('favorites.allFavoritesCleared') : t('favorites.failedToClearFavorites')
      );
    } catch (error) {
      console.error('Failed to clear favorites:', error);
      message.error(t('favorites.failedToClearFavorites'));
    }
  };

  const handleExport = () => {
    const data = serializeFavoritesCsv(favorites);
    const blob = new Blob([data], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `favorites_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.success(t('favorites.favoritesExported'));
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    let importedData: FavoriteWord[];
    try {
      importedData = parseFavoritesCsv(await file.text());
    } catch (error) {
      console.error('Invalid favorites CSV:', error);
      message.error(t('favorites.invalidCsvFormat'));
      return;
    }

    if (importedData.length === 0) {
      message.error(t('favorites.invalidCsvFormat'));
      return;
    }

    try {
      const success = await replaceFavorites([...favorites, ...importedData]);
      if (!success) {
        message.error(t('favorites.failedToImportFavorites'));
        return;
      }

      message.success(t('favorites.importedFavorites', { count: importedData.length }));
    } catch (error) {
      console.error('Failed to import favorites:', error);
      message.error(t('favorites.failedToImportFavorites'));
    }
  };

  const formatTimestamp = (timestamp: number) => new Date(timestamp).toLocaleString();

  return (
    <SettingsPageContainer
      title={t('nav.favorites')}
      description={t('favorites.manageSearchAndExportYourSaved')}
    >
      <SettingsGroup title={t('common.basicSettings')} first>
        <SettingsItem
          label={t('favorites.enableFavorites')}
          description={t('favorites.allowSavingWordsAndPhrasesFrom')}
        >
          <Switch checked={favoritesSettings.enabled} onChange={toggleEnabled} />
        </SettingsItem>
      </SettingsGroup>

      {favoritesSettings.enabled && (
        <SettingsGroup title={t('favorites.myFavorites')}>
          <SettingsItem label={t('favorites.searchAndManage')}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Search
                placeholder={t('favorites.searchOriginalOrTranslatedText')}
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                style={{ width: 320, maxWidth: '100%' }}
                allowClear
              />

              <Space wrap>
                <input
                  ref={importFileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(event) => void handleImportFile(event)}
                  style={{ display: 'none' }}
                />
                <Button
                  icon={<Icon name="export" size={16} />}
                  onClick={handleExport}
                  disabled={favorites.length === 0}
                >
                  {t('favorites.exportFavorites')}
                </Button>
                <Button
                  icon={<Icon name="import" size={16} />}
                  onClick={() => importFileRef.current?.click()}
                >
                  {t('favorites.importFavorites')}
                </Button>
                <Popconfirm
                  title={t('favorites.clearAllFavorites')}
                  onConfirm={handleBatchDelete}
                  okText={t('common.confirm')}
                  cancelText={t('common.cancel')}
                >
                  <Button danger disabled={favorites.length === 0}>
                    {t('favorites.clearFavorites')}
                  </Button>
                </Popconfirm>
              </Space>
            </Space>
          </SettingsItem>

          <SettingsItem
            label={t('favorites.favoriteList')}
            description={t('favorites.totalShowing', {
              total: favorites.length,
              shown: filteredFavorites.length
            })}
          >
            {filteredFavorites.length === 0 ? (
              <Empty
                description={
                  favorites.length === 0 ? t('favorites.noFavoritesYet') : t('favorites.noMatchingFavorites')
                }
                style={{ margin: '40px 0' }}
              />
            ) : (
              <List
                grid={{ gutter: 16, xs: 1, sm: 1, md: 2, lg: 2, xl: 3 }}
                dataSource={filteredFavorites}
                renderItem={(item) => (
                  <List.Item>
                    <Card
                      size="small"
                      hoverable
                      actions={[
                        <Tooltip key="delete" title={t('common.delete')}>
                          <Popconfirm
                            title={t('favorites.deleteThisFavorite')}
                            onConfirm={() => handleDelete(item.id)}
                            okText={t('common.confirm')}
                            cancelText={t('common.cancel')}
                          >
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<Icon name="delete" size={16} />}
                            />
                          </Popconfirm>
                        </Tooltip>
                      ]}
                      style={{
                        background: colors.subtle,
                        border: `1px solid ${colors.border}`,
                        borderRadius: settingsDesign.radius.panel,
                      }}
                    >
                      <div style={{ marginBottom: 8 }}>
                        <div
                          style={{
                            fontSize: settingsDesign.font.label,
                            lineHeight: settingsDesign.lineHeight.label,
                            fontWeight: 600,
                            color: colors.text,
                            marginBottom: 4,
                            wordBreak: 'break-word',
                          }}
                        >
                          {item.originalText}
                        </div>
                        <div
                          style={{
                            color: colors.secondary,
                            fontSize: settingsDesign.font.description,
                            lineHeight: settingsDesign.lineHeight.description,
                            marginBottom: 8,
                            wordBreak: 'break-word',
                          }}
                        >
                          {item.translatedText}
                        </div>
                      </div>

                      <div
                        style={{
                          fontSize: settingsDesign.font.hint,
                          lineHeight: settingsDesign.lineHeight.hint,
                          color: colors.secondary,
                        }}
                      >
                        {formatTimestamp(item.timestamp)}
                      </div>
                    </Card>
                  </List.Item>
                )}
              />
            )}
          </SettingsItem>

        </SettingsGroup>
      )}
    </SettingsPageContainer>
  );
};

export default FavoritesSettings;
